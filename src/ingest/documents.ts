/**
 * Enumerate the corpus and classify each file into a {@link DocumentMeta}.
 *
 * Classification is deterministic and rule-based — it decides *format* (which
 * adapter runs) and *authority tier* (how much a claim from here is trusted). The
 * tier heuristics encode the reading of the corpus: audited financials outrank the
 * board deck, which outranks maintained records, which outrank leadership talk,
 * which outranks one person's account, which outranks Slack. See {@link AuthorityTier}.
 */
import { readdir, readFile } from "node:fs/promises";
import { join, relative, extname, basename } from "node:path";
import { paths } from "../config.js";
import { AuthorityTier, type DocumentMeta } from "../ontology/types.js";
import { documentId } from "../lib/ids.js";
import { sha256 } from "../lib/hash.js";
import type { LoadedContent } from "./adapters/types.js";
import { loadText } from "./adapters/text.js";
import { loadHtml } from "./adapters/html.js";
import { loadPdf } from "./adapters/pdf.js";
import { loadImage } from "./adapters/image.js";

export interface LoadedDocument {
  meta: DocumentMeta;
  content: LoadedContent;
}

const IMAGE_EXT = new Set([".jpeg", ".jpg", ".png"]);

function formatFor(path: string): DocumentMeta["format"] {
  const ext = extname(path).toLowerCase();
  if (ext === ".pdf") return "pdf";
  if (ext === ".html" || ext === ".htm") return "html";
  if (IMAGE_EXT.has(ext)) return "image";
  if (path.includes("/chat/")) return "chat";
  return "markdown";
}

/**
 * Authority tier from path + filename conventions. Deliberately explicit rather than
 * clever: the ranking is a judgement call about this corpus and should read as one.
 */
function authorityFor(relPath: string): AuthorityTier {
  const p = relPath.toLowerCase();
  if (p.includes("q1-2026-results")) return AuthorityTier.AuditedFinancials;
  if (p.includes("board-deck") || p.includes("board-update")) return AuthorityTier.BoardMaterial;
  if (
    p.includes("org-chart") ||
    p.includes("weekly-review") ||
    p.startsWith("dashboards/") ||
    p.includes("/dashboards/")
  ) {
    return AuthorityTier.OfficialRecord;
  }
  if (p.includes("all-hands") || p.includes("exec-huddle") || p.includes("overview")) {
    return AuthorityTier.LeadershipStatement;
  }
  if (p.startsWith("interviews/") || p.includes("/interviews/") || p.includes("/email/")) {
    return AuthorityTier.IndividualAccount;
  }
  if (p.includes("/chat/")) return AuthorityTier.Informal;
  // Charts inherit the authority of whatever produced them; treat as official records.
  if (p.includes("/images/")) return AuthorityTier.OfficialRecord;
  return AuthorityTier.IndividualAccount;
}

/** Rough noise level; only the general chat channels are mostly chatter. */
function noiseFor(relPath: string): number {
  const p = relPath.toLowerCase();
  if (p.includes("eng-random") || p.includes("sales-floor")) return 0.6;
  if (p.includes("/chat/")) return 0.35;
  return 0.05;
}

/** Sensitivity label lifted from content, e.g. board-only distribution notes. */
function sensitivityFor(relPath: string, text: string): string | undefined {
  if (/do not forward externally|internal-only/i.test(text)) return "internal-confidential";
  // Match the `board` path segment, not substrings like "dashboard".
  if (/(^|\/)board[-/]/.test(relPath)) return "board-confidential";
  return undefined;
}

/** Recursively list files under `data/`, skipping dotfiles. */
async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (e) => {
      if (e.name.startsWith(".")) return [];
      const full = join(dir, e.name);
      return e.isDirectory() ? walk(full) : [full];
    }),
  );
  return files.flat();
}

async function loadOne(absPath: string): Promise<LoadedDocument> {
  const relPath = relative(paths.data, absPath);
  const format = formatFor(absPath);
  const bytes = await readFile(absPath);
  const contentHash = sha256(bytes);

  let content: LoadedContent;
  let text = "";
  if (format === "pdf") {
    content = await loadPdf(new Uint8Array(bytes));
    text = content.text;
  } else if (format === "html") {
    text = bytes.toString("utf8");
    content = loadHtml(text);
  } else if (format === "image") {
    const mediaType = extname(absPath).toLowerCase() === ".png" ? "image/png" : "image/jpeg";
    content = loadImage(bytes, mediaType);
  } else {
    text = bytes.toString("utf8");
    content = loadText(text);
  }

  const meta: DocumentMeta = {
    id: documentId(relPath),
    path: `data/${relPath}`,
    format,
    title: content.hints.title || basename(relPath),
    asOf: content.hints.asOf ?? null,
    authorityTier: authorityFor(relPath),
    language: content.hints.language,
    noiseLevel: noiseFor(relPath),
    contentHash,
    sensitivity: sensitivityFor(relPath, text),
  };

  return { meta, content };
}

/** Load and classify every document in the corpus. */
export async function loadCorpus(): Promise<LoadedDocument[]> {
  const files = (await walk(paths.data)).sort();
  const docs = await Promise.all(files.map(loadOne));
  return docs;
}

/** Convenience: just the metadata (used to detect what changed since last ingest). */
export async function loadCorpusMeta(): Promise<DocumentMeta[]> {
  return (await loadCorpus()).map((d) => d.meta);
}
