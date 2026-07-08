/**
 * Adapter for PDFs (Q1 results, board deck). We extract text per page with `unpdf`
 * (pure-JS, serverless-safe) and prefix each page so the model cites `p{n}`.
 */
import { extractText, getDocumentProxy } from "unpdf";
import type { LoadedContent } from "./types.js";
import { guessLanguage } from "./language.js";
import { findDate } from "../../lib/dates.js";

export async function loadPdf(bytes: Uint8Array): Promise<LoadedContent> {
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: false });
  const pages = Array.isArray(text) ? text : [text];

  const body = pages
    .map((page, i) => `p${i + 1}:\n${page.trim()}`)
    .join("\n\n");

  const firstPage = pages[0] ?? "";
  const titleLine = firstPage.split("\n").map((l) => l.trim()).find(Boolean);

  return {
    text: body,
    hints: {
      language: guessLanguage(body),
      title: titleLine,
      asOf: findDate(body),
    },
  };
}
