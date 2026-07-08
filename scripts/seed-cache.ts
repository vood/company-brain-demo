/**
 * Seed the extraction cache from staged extraction files.
 *
 * The extraction step is an LLM call; to ship a bundle that rebuilds with no API key,
 * we pre-compute those extractions and check them in. This script reads staged
 * extraction JSON (one file per document, named by the safe document id) from a source
 * directory, validates each against the extraction schema, and writes it into the cache
 * under the correct `(documentId, contentHash, promptVersion)` key derived from the
 * live corpus. `pnpm ingest` then runs fully offline against the cache.
 *
 * Usage: tsx scripts/seed-cache.ts <staging-dir>
 */
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { loadCorpus } from "../src/ingest/documents.js";
import { extractionResultSchema } from "../src/ontology/schema.js";
import { writeCache } from "../src/llm/cache.js";
import { PROMPT_VERSION } from "../src/config.js";

function safeDoc(documentId: string): string {
  return documentId.replace(/[^a-zA-Z0-9_-]+/g, "_");
}

async function main(): Promise<void> {
  const stagingDir = process.argv[2];
  if (!stagingDir) {
    console.error("Usage: tsx scripts/seed-cache.ts <staging-dir>");
    process.exit(1);
  }

  const docs = await loadCorpus();
  let seeded = 0;
  const missing: string[] = [];

  for (const doc of docs) {
    const file = join(stagingDir, `${safeDoc(doc.meta.id)}.json`);
    if (!existsSync(file)) {
      missing.push(doc.meta.path);
      continue;
    }
    const raw = JSON.parse(await readFile(file, "utf8"));
    const parsed = extractionResultSchema.safeParse(raw);
    if (!parsed.success) {
      console.error(`✗ ${doc.meta.path}: invalid extraction`);
      console.error(JSON.stringify(parsed.error.issues.slice(0, 5), null, 2));
      process.exit(1);
    }
    await writeCache(
      { documentId: doc.meta.id, contentHash: doc.meta.contentHash, promptVersion: PROMPT_VERSION },
      parsed.data,
    );
    seeded++;
    console.error(`✓ ${doc.meta.path}`);
  }

  console.error(`\nseeded ${seeded}/${docs.length} documents`);
  if (missing.length) {
    console.error(`no staged extraction for ${missing.length} document(s):`);
    for (const p of missing) console.error(`    - ${p}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
