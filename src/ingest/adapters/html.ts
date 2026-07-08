/**
 * Adapter for the HTML dashboard exports. The interesting data lives in tables (and
 * sometimes in inline `<script>` data blobs), so we flatten tables into pipe-delimited
 * rows the model can read, and surface any embedded JSON. Locators are table/row refs.
 */
import * as cheerio from "cheerio";
import type { LoadedContent } from "./types.js";
import { guessLanguage } from "./language.js";

export function loadHtml(raw: string): LoadedContent {
  const $ = cheerio.load(raw);
  const title = ($("title").first().text() || $("h1").first().text() || "").trim();
  const parts: string[] = [];

  // Visible headings give the model orientation.
  $("h1, h2, h3").each((_, el) => {
    const t = $(el).text().trim();
    if (t) parts.push(`[heading] ${t}`);
  });

  // Tables → pipe rows with a stable locator per table and row.
  $("table").each((ti, table) => {
    parts.push(`\n[table#${ti}]`);
    $(table)
      .find("tr")
      .each((ri, tr) => {
        const cells = $(tr)
          .find("th, td")
          .map((_, c) => $(c).text().trim().replace(/\s+/g, " "))
          .get();
        if (cells.length) parts.push(`table#${ti}/row${ri}: ${cells.join(" | ")}`);
      });
  });

  // Inline data blobs (charts often embed their series as JSON).
  $("script").each((si, el) => {
    const body = $(el).contents().text().trim();
    if (/[[{].*[:,].*[\]}]/s.test(body) && body.length < 4000) {
      parts.push(`\n[script#${si} inline-data]\n${body}`);
    }
  });

  const text = parts.join("\n");
  return {
    text,
    hints: {
      language: guessLanguage($.root().text()),
      title: title || undefined,
      asOf: /(\d{4}-\d{2}-\d{2})/.exec(raw)?.[1] ?? null,
    },
  };
}
