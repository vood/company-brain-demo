/**
 * Question answering.
 *
 * The brain's primary job is to hand back an *evidence bundle* — the resolved
 * entities, claims, and metrics relevant to a question, each with its citation and
 * its contested/superseded flags. That bundle is what an external agent needs to
 * reason and cite; producing the final prose is the caller's job by design.
 *
 * When `ANTHROPIC_API_KEY` is set, {@link answer} additionally synthesizes a cited
 * natural-language answer from that same bundle — strictly additive, never the only
 * output, and constrained to the evidence provided.
 */
import type { Brain, SearchHit, EntityView } from "./engine.js";
import { textCall, hasApiKey } from "../llm/client.js";
import { SYNTHESIS_MODEL } from "../config.js";

export interface EvidenceBundle {
  question: string;
  /** Entities named or strongly implied by the question, fully expanded. */
  entities: EntityView[];
  /** Ranked supporting passages with provenance. */
  hits: SearchHit[];
  /** De-duplicated citation list backing the evidence. */
  citations: string[];
  /** Present only when synthesis ran. */
  answer?: string;
}

/** Pull entities that the search hits point at, plus any resolvable by name. */
function gatherEntities(brain: Brain, hits: SearchHit[]): EntityView[] {
  const ids = new Set<string>();
  for (const h of hits) if (h.entityId) ids.add(h.entityId);
  const views: EntityView[] = [];
  for (const id of ids) {
    const v = brain.getEntity(id);
    if (v) views.push(v);
    if (views.length >= 6) break;
  }
  return views;
}

function renderEvidenceForModel(bundle: EvidenceBundle): string {
  const lines: string[] = [];
  for (const e of bundle.entities) {
    lines.push(`## ${e.name} (${e.kind})`);
    if (e.aliases.length) lines.push(`aliases: ${e.aliases.join(", ")}`);
    for (const c of e.current) {
      const flag = c.contested ? " [CONTESTED]" : "";
      lines.push(`- ${c.predicate}: ${c.valueLabel} (as of ${c.observedAt ?? "?"}, ${c.authority})${flag} [${c.source}]`);
      for (const alt of c.conflicts ?? []) lines.push(`    · conflicting: ${alt.value} (${alt.authority}) [${alt.source}]`);
    }
    for (const m of e.metrics) {
      lines.push(`- metric ${m.name} ${m.period}: ${m.currency ?? ""}${m.value} ${m.unit}${m.plan !== undefined ? ` (plan ${m.plan})` : ""} [${m.source}]`);
    }
  }
  lines.push("", "## Other passages");
  for (const h of bundle.hits) lines.push(`- ${h.text} [${h.path}:${h.locator}]`);
  return lines.join("\n");
}

const SYNTHESIS_SYSTEM = `You answer questions about a company using ONLY the evidence bundle provided. Rules:
- Cite every factual sentence with the bracketed source(s) from the evidence, e.g. [data/org-chart.md:L52].
- When the evidence is contested, say so and give both positions with their sources and dates — do not silently pick one.
- Prefer the most authoritative and most recent source, but surface disagreement rather than hiding it.
- If the evidence does not support an answer, say what's missing. Never invent facts or citations.
Be concise and direct.`;

export async function answer(
  brain: Brain,
  question: string,
  opts: { synthesize?: boolean } = {},
): Promise<EvidenceBundle> {
  const hits = brain.search(question, 10);
  const entities = gatherEntities(brain, hits);

  const citations = new Set<string>();
  for (const h of hits) citations.add(`${h.path}:${h.locator}`);
  for (const e of entities) for (const c of e.citations) citations.add(c);

  const bundle: EvidenceBundle = {
    question,
    entities,
    hits,
    citations: [...citations].sort(),
  };

  const wantSynthesis = opts.synthesize ?? hasApiKey();
  if (wantSynthesis && hasApiKey()) {
    bundle.answer = await textCall({
      model: SYNTHESIS_MODEL,
      system: SYNTHESIS_SYSTEM,
      user: `Question: ${question}\n\n=== EVIDENCE ===\n${renderEvidenceForModel(bundle)}`,
      maxTokens: 1024,
    });
  }
  return bundle;
}
