/**
 * Adapter for line-oriented text: markdown documents and chat exports.
 * Both cite by line, so the model gets `L{n}: ` prefixes and returns `L12-L14`.
 */
import type { LoadedContent } from "./types.js";
import { guessLanguage } from "./language.js";
import { findDate } from "../../lib/dates.js";

/** Prefix each line with its 1-based number so the model can cite line ranges. */
function withLineNumbers(text: string): string {
  return text
    .split("\n")
    .map((line, i) => `L${i + 1}: ${line}`)
    .join("\n");
}

/** First markdown H1 (`# …`) as a title, if present. */
function firstHeading(text: string): string | undefined {
  const m = /^#\s+(.+)$/m.exec(text);
  return m?.[1]?.trim();
}

export function loadText(raw: string): LoadedContent {
  return {
    text: withLineNumbers(raw),
    hints: {
      language: guessLanguage(raw),
      title: firstHeading(raw),
      asOf: findDate(raw),
    },
  };
}
