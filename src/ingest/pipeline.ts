/**
 * The ingestion orchestrator (`pnpm ingest`).
 *
 *   corpus → extract (LLM, cached) → resolve entities → reconcile (time + conflict)
 *          → emit OKF bundle + compiled ontology.json
 *
 * Every stage is pure and re-runnable. Extraction is memoized by content hash, so a
 * re-run after editing one file re-extracts only that file and rebuilds the ontology
 * from the full cache — the "moving target" requirement, made concrete.
 */
import pLimit from "./concurrency.js";
import { loadCorpus } from "./documents.js";
import { extractDocument } from "./extract.js";
import { resolveEntities } from "./resolve.js";
import { reconcile } from "./reconcile.js";
import { emitOkf } from "./emit-okf.js";
import { saveOntology } from "../ontology/io.js";
import { MissingExtractionError, hasApiKey } from "../llm/client.js";
import type { ExtractionResult } from "../ontology/schema.js";
import type { Ontology } from "../ontology/types.js";
import { ONTOLOGY_VERSION } from "../config.js";

const CONCURRENCY = 4;

export async function runIngestion(): Promise<Ontology> {
  const started = Date.now();
  const docs = await loadCorpus();
  console.error(`· loaded ${docs.length} documents`);

  const limit = pLimit(CONCURRENCY);
  const extractions = new Map<string, ExtractionResult>();
  const skipped: string[] = [];
  let done = 0;

  await Promise.all(
    docs.map((doc) =>
      limit(async () => {
        try {
          const result = await extractDocument(doc);
          extractions.set(doc.meta.id, result);
          done++;
          const counts =
            `${result.mentions.length}m/${result.claims.length}c/` +
            `${result.relations.length}r/${result.metrics.length}k`;
          console.error(`· [${done}/${docs.length}] ${doc.meta.path} (${counts})`);
        } catch (err) {
          // Offline (no key) + cache miss: skip this doc rather than failing the whole
          // build. The bundle reflects whatever is cached; a key fills in the rest.
          if (err instanceof MissingExtractionError && !hasApiKey()) {
            skipped.push(doc.meta.path);
            return;
          }
          throw err;
        }
      }),
    ),
  );

  if (skipped.length) {
    console.error(
      `· skipped ${skipped.length} uncached document(s) (no ANTHROPIC_API_KEY):\n` +
        skipped.map((p) => `    - ${p}`).join("\n"),
    );
  }

  const metas = docs.map((d) => d.meta);
  const { entities, mentionIndex } = resolveEntities(metas, extractions);
  console.error(`· resolved ${entities.length} entities`);

  const { claims, edges, metrics, dropped } = reconcile(metas, extractions, mentionIndex);
  console.error(
    `· reconciled ${claims.length} claims, ${edges.length} edges, ${metrics.length} metrics ` +
      `(dropped ${dropped.claims + dropped.relations + dropped.metrics} unresolved refs)`,
  );

  const superseded = claims.filter((c) => c.supersededBy).length;
  const contested = claims.filter((c) => c.contradicts?.length).length;
  console.error(`· ${superseded} superseded, ${contested} contested claims`);

  const ontology: Ontology = {
    version: ONTOLOGY_VERSION,
    builtAt: new Date().toISOString(),
    documents: metas,
    entities,
    claims,
    edges,
    metrics,
  };

  await saveOntology(ontology);
  await emitOkf(ontology);
  console.error(`· wrote compiled ontology + OKF bundle in ${Date.now() - started}ms`);
  return ontology;
}

// Run when invoked directly.
if (import.meta.url === `file://${process.argv[1]}`) {
  runIngestion().catch((err) => {
    console.error("\nIngestion failed:\n", err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
