/**
 * The extraction step: one document in, one validated {@link ExtractionResult} out.
 *
 * This is the only LLM call in the ingestion path, so the prompt does a lot of work.
 * The rules it enforces are the ones that keep the downstream ontology honest:
 * provenance on everything, document-local identity (never cross-document merges),
 * conservative handling of look-alike entities, and dates/units captured verbatim.
 */
import type { LoadedDocument } from "./documents.js";
import { AuthorityTier } from "../ontology/types.js";
import {
  extractionResultSchema,
  extractionJsonSchema,
  type ExtractionResult,
} from "../ontology/schema.js";
import { structuredCall } from "../llm/client.js";
import { EXTRACTION_MODEL, PROMPT_VERSION } from "../config.js";

const SYSTEM_PROMPT = `You extract structured knowledge from one company document for a "company brain" that AI agents will query. You are the ingestion layer of an ontology, not a summarizer.

Return a single tool call with mentions, claims, relations, metrics, and notes.

Rules that matter most:

1. GROUND EVERYTHING. Every claim, relation, and metric must carry a "locator" pointing to where in THIS document it is supported, using the document's locator scheme (given in the user message). Include a short verbatim "quote" whenever practical. Never assert anything the text does not support.

2. IDENTITY IS DOCUMENT-LOCAL. Coin a lowercase snake_case "key" for each entity and reuse the SAME key for every mention of that entity within this document. Do NOT try to reconcile entities across documents — a later resolver does that. Your job is to be precise about who/what is referred to HERE.

3. DISTINGUISH LOOK-ALIKES. Different entities with similar names are DIFFERENT entities and get different keys (e.g. a product line and its sub-product; two people who share a surname). If the text explicitly says two things are not the same, capture that in notes. Never collapse them.

4. CAPTURE TIME. When a fact is tied to a date or is explicitly current-as-of/changing (planned, slipped, "as of", "was X now Y"), set validAsOf and note the change. Staleness is a first-class signal.

5. METRICS ARE TYPED. For any number, capture unit, currency (if monetary), the period it covers, and the plan/target if the text gives one. Keep actual and plan as separate fields, never merged.

6. FLAG TENSIONS. If the document contradicts itself, hedges, or reveals a gap between public and internal messaging, record it in notes with the locator. These are exactly what agents need to reason well.

Be thorough but precise. Prefer many small, well-grounded claims over few vague ones. Use confidence < 0.6 when the text is ambiguous.`;

/** Per-format reminder of the locator scheme the model must cite against. */
function locatorScheme(format: LoadedDocument["meta"]["format"]): string {
  switch (format) {
    case "pdf":
      return 'Locator scheme: cite the page as "p{n}" (pages are prefixed in the text).';
    case "html":
      return 'Locator scheme: cite tables/rows as "table#{i}/row{j}" or headings by text (as prefixed).';
    case "image":
      return 'Locator scheme: cite as "region:<short description of where on the chart/screenshot>".';
    default:
      return 'Locator scheme: cite line ranges as "L{start}-L{end}" (lines are prefixed "L{n}: ").';
  }
}

function buildUserPrompt(doc: LoadedDocument): string {
  const { meta } = doc;
  return [
    `Document path: ${meta.path}`,
    `Title: ${meta.title}`,
    `Format: ${meta.format}`,
    `Document date (as-of): ${meta.asOf ?? "unknown"}`,
    `Authority tier: ${AuthorityTier[meta.authorityTier]} (${meta.authorityTier}/6)`,
    `Primary language: ${meta.language}${meta.language !== "en" ? " — translate values to English but quote the original" : ""}`,
    locatorScheme(meta.format),
    "",
    "=== DOCUMENT CONTENT ===",
    doc.content.text,
  ].join("\n");
}

/** Extract one document, memoized by (documentId, contentHash, promptVersion). */
export async function extractDocument(doc: LoadedDocument): Promise<ExtractionResult> {
  return structuredCall<ExtractionResult>({
    model: EXTRACTION_MODEL,
    system: SYSTEM_PROMPT,
    user: buildUserPrompt(doc),
    images: doc.content.images,
    toolName: "record_knowledge",
    toolDescription:
      "Record the entities, claims, relations, and metrics extracted from this document.",
    inputSchema: extractionJsonSchema as Record<string, unknown>,
    validator: extractionResultSchema,
    cacheKey: {
      documentId: doc.meta.id,
      contentHash: doc.meta.contentHash,
      promptVersion: PROMPT_VERSION,
    },
    maxTokens: 8192,
  });
}
