/**
 * A content-addressed cache for LLM extraction results.
 *
 * Why this exists (it is load-bearing, not an optimization):
 *
 *  - **Reproducibility offline.** The cache is checked in populated, so a fresh
 *    clone runs `pnpm ingest` and rebuilds the exact same bundle with no API key.
 *  - **Incremental re-ingestion (the "moving target" requirement).** The key is
 *    `(documentId, contentHash, promptVersion)`. Edit one source file and only that
 *    file's key changes, so only that document is re-extracted; everything else is a
 *    cache hit. This is the whole "adding live ingestion is a small change" story.
 *  - **Cost.** Extraction is the only paid step; caching makes iteration free.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { paths } from "../config.js";
import { shortHash } from "../lib/hash.js";

export interface CacheKey {
  documentId: string;
  contentHash: string;
  promptVersion: string;
}

function keyToFile(key: CacheKey): string {
  const digest = shortHash(`${key.documentId}|${key.contentHash}|${key.promptVersion}`, 16);
  const safeDoc = key.documentId.replace(/[^a-zA-Z0-9_-]+/g, "_");
  return join(paths.cache, `${safeDoc}.${digest}.json`);
}

/** Return the cached raw extraction payload, or null on a miss. */
export async function readCache(key: CacheKey): Promise<unknown | null> {
  const file = keyToFile(key);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return null;
  }
}

/** Persist a raw extraction payload under its content-addressed key. */
export async function writeCache(key: CacheKey, payload: unknown): Promise<void> {
  await mkdir(paths.cache, { recursive: true });
  await writeFile(keyToFile(key), JSON.stringify(payload, null, 2), "utf8");
}
