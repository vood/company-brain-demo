import { shortHash } from "./hash.js";

/** URL/filename-safe slug. Handles accented Latin (São → sao) and collapses noise. */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip combining diacritics
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

/** Stable entity id, e.g. `person:maria-santos`. Kind-prefixed to avoid collisions. */
export function entityId(kind: string, canonicalName: string): string {
  return `${kind}:${slugify(canonicalName)}`;
}

/** Deterministic document id from its repo-relative path, e.g. `doc:email-…-a1b2c3`. */
export function documentId(relPath: string): string {
  return `doc:${slugify(relPath.replace(/\.[^.]+$/, ""))}`.slice(0, 80);
}

/**
 * Deterministic id for a claim/edge/metric derived from its identifying content.
 * Same content → same id, so re-ingestion is idempotent and diffs are meaningful.
 */
export function derivedId(prefix: string, ...parts: (string | number | undefined)[]): string {
  return `${prefix}:${shortHash(parts.map((p) => p ?? "").join("|"), 12)}`;
}
