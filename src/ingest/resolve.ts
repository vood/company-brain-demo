/**
 * Entity resolution: turn per-document mentions into canonical entities, then rewrite
 * every claim/relation/metric to reference global entity ids.
 *
 * Algorithm (surface-form union-find):
 *   - Each mention contributes a set of normalized surface forms (its name + aliases,
 *     plus any curated alias group they belong to).
 *   - Two mentions of the same kind are merged iff they share a surface form.
 *   - A merge is BLOCKED if it would join two forms the operator marked do-not-merge
 *     ({@link distinctPairSlugs}). This is what keeps the two Marias — and POS vs POS
 *     Self-Service — apart even though a sloppy match would collapse them.
 *
 * The design choice that matters: identity is decided HERE, deterministically, from
 * accumulated evidence — never by the extraction model on a single document. That's
 * what makes a false merge hard to introduce and easy to audit.
 */
import type { DocumentMeta, Entity, EntityKind } from "../ontology/types.js";
import type { ExtractionResult, EntityMention } from "../ontology/schema.js";
import { entityId, slugify } from "../lib/ids.js";
import { aliasGroupSlugs, distinctPairSlugs } from "./seeds.js";

/** A mention lifted out of one document, tagged with where it came from. */
interface RawMention {
  globalKey: string; // `${docId}::${key}` — unique per document
  docId: string;
  path: string;
  mention: EntityMention;
  surfaces: Set<string>; // normalized surface forms
}

/** The map from a document-local mention to its resolved global entity id. */
export type MentionIndex = Map<string, string>; // globalKey -> entityId

export interface ResolveResult {
  entities: Entity[];
  /** Look up the entity id for a `${docId}::${mentionKey}` handle. */
  mentionIndex: MentionIndex;
}

/** Minimal union-find over string ids. */
class UnionFind {
  private parent = new Map<string, string>();
  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x);
    let root = x;
    while (this.parent.get(root) !== root) root = this.parent.get(root)!;
    // Path compression.
    let cur = x;
    while (this.parent.get(cur) !== root) {
      const next = this.parent.get(cur)!;
      this.parent.set(cur, root);
      cur = next;
    }
    return root;
  }
  union(a: string, b: string): void {
    this.parent.set(this.find(a), this.find(b));
  }
}

/** Alias-group lookup: surface slug -> the canonical set of slugs it belongs to. */
function buildAliasExpansion(): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const group of aliasGroupSlugs()) {
    const set = new Set(group);
    for (const slug of group) map.set(slug, set);
  }
  return map;
}

function surfaceForms(m: EntityMention, expansion: Map<string, Set<string>>): Set<string> {
  const forms = new Set<string>();
  for (const name of [m.name, ...m.aliases]) {
    const slug = slugify(name);
    if (!slug) continue;
    forms.add(slug);
    const group = expansion.get(slug);
    if (group) for (const g of group) forms.add(g);
  }
  return forms;
}

/** Would merging these two surface sets violate a do-not-merge pair? */
function isBlocked(a: Set<string>, b: Set<string>, blocked: [string, string][]): boolean {
  for (const [x, y] of blocked) {
    if ((a.has(x) && b.has(y)) || (a.has(y) && b.has(x))) return true;
  }
  return false;
}

/** Pick the best canonical name for a cluster: the longest, most-specific full form. */
function chooseCanonicalName(mentions: RawMention[]): string {
  const names = mentions.map((m) => m.mention.name);
  // Prefer the longest name (usually the fully-qualified one), tie-break by frequency.
  const freq = new Map<string, number>();
  for (const n of names) freq.set(n, (freq.get(n) ?? 0) + 1);
  return [...names].sort((a, b) => {
    if (b.length !== a.length) return b.length - a.length;
    return (freq.get(b) ?? 0) - (freq.get(a) ?? 0);
  })[0]!;
}

/** Majority kind for a cluster (mentions can disagree; the mode wins). */
function chooseKind(mentions: RawMention[]): EntityKind {
  const freq = new Map<EntityKind, number>();
  for (const m of mentions) freq.set(m.mention.kind, (freq.get(m.mention.kind) ?? 0) + 1);
  return [...freq.entries()].sort((a, b) => b[1] - a[1])[0]![0];
}

export function resolveEntities(
  docs: DocumentMeta[],
  extractions: Map<string, ExtractionResult>,
): ResolveResult {
  const docById = new Map(docs.map((d) => [d.id, d]));
  const expansion = buildAliasExpansion();
  const blocked = distinctPairSlugs();

  // 1. Collect every mention as a raw node.
  const raws: RawMention[] = [];
  for (const [docId, extraction] of extractions) {
    const doc = docById.get(docId);
    if (!doc) continue;
    for (const mention of extraction.mentions) {
      raws.push({
        globalKey: `${docId}::${mention.key}`,
        docId,
        path: doc.path,
        mention,
        surfaces: surfaceForms(mention, expansion),
      });
    }
  }

  // 2. Union mentions of the same kind that share a surface form, unless blocked.
  const uf = new UnionFind();
  for (const r of raws) uf.find(r.globalKey); // ensure every node exists
  for (let i = 0; i < raws.length; i++) {
    for (let j = i + 1; j < raws.length; j++) {
      const a = raws[i]!;
      const b = raws[j]!;
      if (a.mention.kind !== b.mention.kind) continue;
      if (isBlocked(a.surfaces, b.surfaces, blocked)) continue;
      const shares = [...a.surfaces].some((s) => b.surfaces.has(s));
      if (shares) uf.union(a.globalKey, b.globalKey);
    }
  }

  // 3. Group by cluster root.
  const clusters = new Map<string, RawMention[]>();
  for (const r of raws) {
    const root = uf.find(r.globalKey);
    (clusters.get(root) ?? clusters.set(root, []).get(root)!).push(r);
  }

  // 4. Materialize entities and the mention -> entityId index.
  const entities: Entity[] = [];
  const mentionIndex: MentionIndex = new Map();
  const byCanonical = new Map<string, Entity>();

  for (const members of clusters.values()) {
    const kind = chooseKind(members);
    const canonicalName = chooseCanonicalName(members);
    const id = entityId(kind, canonicalName);

    // Two clusters can resolve to the same id (same canonical name+kind); merge them.
    let entity = byCanonical.get(id);
    if (!entity) {
      entity = {
        id,
        kind,
        canonicalName,
        aliases: [],
        attributes: {},
        provenance: [],
      };
      entities.push(entity);
      byCanonical.set(id, entity);
    }

    const aliasSet = new Set(entity.aliases);
    for (const m of members) {
      mentionIndex.set(m.globalKey, id);
      for (const name of [m.mention.name, ...m.mention.aliases]) {
        if (slugify(name) !== slugify(canonicalName)) aliasSet.add(name);
      }
      // Attribute merge: last write wins per key (ingest order ≈ path order; deterministic).
      for (const [k, v] of Object.entries(m.mention.attributes)) entity.attributes[k] = v;
      entity.provenance.push({
        documentId: m.docId,
        path: m.path,
        locator: m.mention.locator,
      });
    }
    entity.aliases = [...aliasSet].sort();
  }

  // 5. Annotate the curated do-not-merge relationships that actually resolved.
  const idByCanonicalSlug = new Map<string, string>();
  for (const e of entities) idByCanonicalSlug.set(slugify(e.canonicalName), e.id);
  for (const [x, y] of blocked) {
    const ex = idByCanonicalSlug.get(x);
    const ey = idByCanonicalSlug.get(y);
    if (ex && ey && ex !== ey) {
      const a = entities.find((e) => e.id === ex)!;
      const b = entities.find((e) => e.id === ey)!;
      a.distinctFrom = [...new Set([...(a.distinctFrom ?? []), ey])];
      b.distinctFrom = [...new Set([...(b.distinctFrom ?? []), ex])];
    }
  }

  return { entities, mentionIndex };
}
