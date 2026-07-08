/**
 * The contract between the model and the pipeline.
 *
 * The extraction step is the one place we hand work to an LLM, so it is the one
 * place we are strictest. The model does not emit ontology objects directly — it
 * emits an {@link ExtractionResult}, a document-local intermediate that is:
 *
 *   - validated by Zod before anything downstream trusts it (bad output is rejected
 *     and retried, never silently ingested),
 *   - expressed in *document-local* mention keys, not global ids — cross-document
 *     identity is the resolver's job, not the model's, so a single call can never
 *     invent a false merge across documents,
 *   - required to attach a locator (and, where possible, a verbatim quote) to every
 *     claim, so provenance is a precondition of extraction rather than an afterthought.
 *
 * The JSON Schema handed to the Anthropic tool API is generated from these Zod
 * schemas ({@link extractionJsonSchema}), so the prompt contract and the runtime
 * validator can never drift apart.
 */
import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

const entityKind = z.enum([
  "person",
  "team",
  "product",
  "customer",
  "project",
  "metric_def",
]);

const claimValueType = z.enum([
  "string",
  "number",
  "boolean",
  "date",
  "entity_ref",
]);

const edgeType = z.enum([
  "reports_to",
  "dotted_line_to",
  "member_of",
  "leads",
  "owns_product",
  "works_on",
  "uses_product",
  "churned_from",
  "at_risk",
  "blocked_by",
]);

/** ISO date or null; the model is told to pass through only what the text supports. */
const isoDate = z
  .string()
  .describe("ISO 8601 date or datetime, exactly as supported by the text")
  .nullable();

/**
 * A within-document handle for an entity. The model coins these keys freely
 * (e.g. "maria_santos", "pos_self_service"); the resolver maps keys to global ids.
 */
const mentionKey = z
  .string()
  .min(1)
  .regex(/^[a-z0-9_]+$/, "lowercase snake_case handle, document-local")
  .describe("document-local handle for an entity, referenced by claims/relations");

export const entityMentionSchema = z.object({
  key: mentionKey,
  kind: entityKind,
  /** The clearest name for this entity as it appears in *this* document. */
  name: z.string().min(1),
  /** Every other surface form used for the same entity in this document. */
  aliases: z.array(z.string()).default([]),
  /** Stable attributes stated in the document (role, team, location, …). */
  attributes: z.record(z.string()).default({}),
  locator: z.string().describe("where in the document this entity is introduced"),
});

export const claimExtractionSchema = z.object({
  subject: mentionKey,
  predicate: z
    .string()
    .regex(/^[a-z0-9_]+$/, "snake_case predicate")
    .describe("e.g. reports_to, role, q1_revenue, launch_quarter"),
  value: z.string().describe("stringified value; typed by valueType"),
  valueType: claimValueType,
  /** Set only when the claim is valid about a different date than the doc's own date. */
  validAsOf: isoDate.optional(),
  quote: z.string().optional().describe("verbatim supporting snippet if short"),
  locator: z.string(),
  confidence: z.number().min(0).max(1),
});

export const relationExtractionSchema = z.object({
  from: mentionKey,
  type: edgeType,
  to: mentionKey,
  validFrom: isoDate.optional(),
  validTo: isoDate.optional(),
  quote: z.string().optional(),
  locator: z.string(),
  confidence: z.number().min(0).max(1),
});

export const metricExtractionSchema = z.object({
  name: z
    .string()
    .regex(/^[a-z0-9_]+$/, "snake_case metric name")
    .describe("e.g. revenue, nps, net_new_merchants, churn_rate"),
  /** Mention key of the subject, when the metric is about a specific entity. */
  subject: mentionKey.optional(),
  /** Free-text scope when there's no entity, e.g. "Brasil SMB", "company". */
  scope: z.string().optional(),
  value: z.number(),
  unit: z.string().describe("e.g. SGD_millions, BRL_millions, points, percent, count"),
  currency: z.string().optional().describe("ISO 4217 e.g. SGD, BRL"),
  period: z.string().describe("e.g. Q1-2026, 2026-04, FY2026"),
  plan: z.number().optional().describe("target for the same period if stated"),
  quote: z.string().optional(),
  locator: z.string(),
  confidence: z.number().min(0).max(1),
});

/** What the model must return for one document. */
export const extractionResultSchema = z.object({
  mentions: z.array(entityMentionSchema),
  claims: z.array(claimExtractionSchema),
  relations: z.array(relationExtractionSchema),
  metrics: z.array(metricExtractionSchema),
  /** Free-form flags worth a human's attention (contradictions, staleness, ambiguity). */
  notes: z.array(z.string()).default([]),
});

export type EntityMention = z.infer<typeof entityMentionSchema>;
export type ClaimExtraction = z.infer<typeof claimExtractionSchema>;
export type RelationExtraction = z.infer<typeof relationExtractionSchema>;
export type MetricExtraction = z.infer<typeof metricExtractionSchema>;
export type ExtractionResult = z.infer<typeof extractionResultSchema>;

/**
 * JSON Schema for the Anthropic tool `input_schema`. Generated from the Zod schema
 * above so the model's contract and our validator are the same source of truth.
 */
export const extractionJsonSchema = zodToJsonSchema(extractionResultSchema, {
  target: "openApi3",
  $refStrategy: "none",
});
