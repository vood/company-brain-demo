import { createHash } from "node:crypto";

/** SHA-256 hex of a string or buffer. Used for content-addressed ingestion. */
export function sha256(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

/** Short, stable hash for ids and cache keys. */
export function shortHash(input: string, len = 10): string {
  return sha256(input).slice(0, len);
}
