/**
 * Operator hints for entity resolution — the small amount of curated domain
 * knowledge the algorithm can't infer safely on its own.
 *
 * Kept deliberately separate from {@link ./resolve.ts} so the resolution *algorithm*
 * stays generic and the *judgement calls* about this specific company are visible,
 * auditable, and easy to extend as the corpus grows. In a live system this file is
 * what a knowledge-manager edits; the code doesn't change.
 */
import { slugify } from "../lib/ids.js";

/**
 * Surface forms that denote the SAME entity. The resolver treats every string in a
 * group as an alias of the group, so a document that only says "HPB" still links to
 * HelixPay Brasil even if no single document spelled out the alias.
 */
export const aliasGroups: string[][] = [
  ["HelixPay Brasil", "HPB", "Helix Brasil", "Brasil subsidiary"],
  ["HelixPay POS Self-Service", "POS Self-Service", "POS SS", "Self-Serve", "Self-Service kiosk"],
  ["HelixPay POS", "POS"],
  ["HelixPay Core", "Core"],
  ["HelixPay Tap", "Tap"],
  ["HelixPay Loyalty", "Loyalty"],
  ["Project Confluence", "Confluence"],
];

/**
 * Pairs the resolver must NEVER merge, despite name similarity. The corpus names
 * these traps explicitly ("we've been told twice not to confuse them"). Also emitted
 * as `distinctFrom` on the entities so agents can see the disambiguation.
 */
export const distinctPairs: [string, string][] = [
  ["Maria Santos", "Maria Silva"],
  ["Daniel Tan", "Tan Wei Ming"],
  ["HelixPay POS", "HelixPay POS Self-Service"],
  ["Carlos Rodrigues", "Carlos Mendes"],
  ["Priya Raman", "Priya Sharma"],
  ["Priya Raman", "Priya Devi"],
];

/** Normalized (slug) view of the alias groups. */
export function aliasGroupSlugs(): string[][] {
  return aliasGroups.map((g) => g.map(slugify));
}

/** Normalized (slug) view of the do-not-merge pairs. */
export function distinctPairSlugs(): [string, string][] {
  return distinctPairs.map(([a, b]) => [slugify(a), slugify(b)] as [string, string]);
}
