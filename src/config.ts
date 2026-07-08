/** Filesystem layout and a couple of knobs. Everything path-related resolves here. */
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));

/** Repo root (this file lives at <root>/src/config.ts). */
export const ROOT = resolve(here, "..");

export const paths = {
  /** The raw corpus. Read-only input. */
  data: resolve(ROOT, "data"),
  /** The compiled OKF knowledge bundle (a checked-in build artifact). */
  knowledge: resolve(ROOT, "knowledge"),
  /** The single compiled ontology the query layer loads. */
  compiled: resolve(ROOT, "knowledge", "compiled", "ontology.json"),
  /** Cached LLM extraction results, keyed by document+content+prompt version. */
  cache: resolve(ROOT, "knowledge", "cache"),
} as const;

/**
 * Bumping this invalidates every cached extraction (forces re-extraction against
 * the current prompt/schema). Part of the cache key.
 */
export const PROMPT_VERSION = "2026-07-08.1";

/** Model used for the ingestion extraction step. */
export const EXTRACTION_MODEL = "claude-opus-4-8";

/** Model used for optional query-time answer synthesis. */
export const SYNTHESIS_MODEL = "claude-fable-5";

export const ONTOLOGY_VERSION = "0.1.0";
