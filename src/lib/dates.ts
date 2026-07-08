/**
 * Date handling for temporal reasoning. The corpus mixes absolute dates,
 * quarters, and month labels; the query layer needs them comparable.
 */

/** Normalize a loose date string to ISO `YYYY-MM-DD`, or null if unusable. */
export function toIsoDate(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  // Already ISO-ish.
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) return new Date(parsed).toISOString().slice(0, 10);
  return null;
}

/**
 * A comparable ordering key for a period label ("Q1-2026", "2026-04", "FY2026").
 * Returns the first day of the period as a sortable string. Best-effort.
 */
export function periodStart(period: string): string {
  const q = /^Q([1-4])[-\s]?(\d{4})$/i.exec(period.trim());
  if (q) {
    const month = (Number(q[1]) - 1) * 3 + 1;
    return `${q[2]}-${String(month).padStart(2, "0")}-01`;
  }
  const ym = /^(\d{4})-(\d{2})$/.exec(period.trim());
  if (ym) return `${ym[1]}-${ym[2]}-01`;
  const fy = /^FY[-\s]?(\d{4})$/i.exec(period.trim());
  if (fy) return `${fy[1]}-01-01`;
  return toIsoDate(period) ?? "9999-99-99";
}

/**
 * Compare two nullable ISO dates. Nulls sort *first* (least recent / least known),
 * so "latest wins" naturally prefers a dated claim over an undated one.
 */
export function compareDates(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return a < b ? -1 : 1;
}

/** Whole days between two ISO dates (b - a). Negative if b precedes a. */
export function daysBetween(a: string, b: string): number {
  const ms = Date.parse(b) - Date.parse(a);
  return Math.round(ms / 86_400_000);
}

/**
 * Find the first plausible document date in a header blob. Handles ISO
 * (`2026-04-15`), `12 May 2026`, and `May 12, 2026`. Returns ISO or null.
 * Only used as a document-level default; per-claim dates come from extraction.
 */
export function findDate(text: string): string | null {
  const head = text.slice(0, 800);
  const iso = /(\d{4}-\d{2}-\d{2})/.exec(head);
  if (iso) return iso[1] ?? null;
  const months =
    "(January|February|March|April|May|June|July|August|September|October|November|December)";
  const dmy = new RegExp(`\\b(\\d{1,2})\\s+${months}\\s+(\\d{4})\\b`, "i").exec(head);
  const mdy = new RegExp(`\\b${months}\\s+(\\d{1,2}),?\\s+(\\d{4})\\b`, "i").exec(head);
  const match = dmy?.[0] ?? mdy?.[0];
  if (match) {
    // Force UTC so a local-midnight parse can't shift the calendar day.
    const parsed = Date.parse(`${match} UTC`);
    if (!Number.isNaN(parsed)) return new Date(parsed).toISOString().slice(0, 10);
  }
  return null;
}
