/**
 * The query engine — the interface an agent actually calls.
 *
 * It loads the compiled ontology once and answers structured questions over it. The
 * design principle: hand the caller *pre-resolved, dated, attributed* evidence and let
 * the agent reason, rather than returning raw passages. Every view carries its
 * provenance; contested and superseded facts are labelled, never hidden.
 *
 * Retrieval (`search`) is lexical (MiniSearch) so it needs no embedding provider and
 * runs anywhere — deterministic, offline, deployable. Optional LLM synthesis lives in
 * `answer.ts` and is strictly additive.
 */
import MiniSearch from "minisearch";
import {
  type Ontology,
  type Entity,
  type Claim,
  type Edge,
  type Metric,
  type EdgeType,
  AuthorityTier,
} from "../ontology/types.js";
import { slugify } from "../lib/ids.js";
import { periodStart } from "../lib/dates.js";

export interface ClaimView {
  predicate: string;
  value: string;
  /** Human label for the value (resolved entity name when the value is a ref). */
  valueLabel: string;
  observedAt: string | null;
  authority: string;
  confidence: number;
  source: string;
  superseded: boolean;
  contested: boolean;
  /** Competing values from other sources, when this claim is contested. */
  conflicts?: { value: string; source: string; authority: string }[];
}

export interface RelationshipView {
  type: EdgeType;
  direction: "out" | "in";
  entityId: string;
  entityName: string;
  source: string;
  superseded: boolean;
}

export interface MetricView {
  name: string;
  scope: string;
  value: number;
  unit: string;
  currency?: string;
  period: string;
  plan?: number;
  source: string;
}

export interface EntityView {
  id: string;
  kind: string;
  name: string;
  aliases: string[];
  description: string;
  attributes: Record<string, string>;
  distinctFrom: { id: string; name: string }[];
  current: ClaimView[];
  history: ClaimView[];
  relationships: RelationshipView[];
  metrics: MetricView[];
  citations: string[];
}

export interface SearchHit {
  text: string;
  path: string;
  locator: string;
  score: number;
  kind: "claim" | "metric" | "entity";
  entityId?: string;
}

interface Passage {
  id: string;
  text: string;
  path: string;
  locator: string;
  kind: "claim" | "metric" | "entity";
  entityId?: string;
}

export class Brain {
  private byId = new Map<string, Entity>();
  private aliasIndex = new Map<string, string>(); // normalized surface -> entityId
  private claimsBySubject = new Map<string, Claim[]>();
  private edgesByFrom = new Map<string, Edge[]>();
  private edgesByTo = new Map<string, Edge[]>();
  private metricsBySubject = new Map<string, Metric[]>();
  private passages = new Map<string, Passage>();
  private search_: MiniSearch<Passage>;

  constructor(private ontology: Ontology) {
    for (const e of ontology.entities) {
      this.byId.set(e.id, e);
      this.aliasIndex.set(slugify(e.canonicalName), e.id);
      for (const a of e.aliases) this.aliasIndex.set(slugify(a), e.id);
    }
    for (const c of ontology.claims) {
      (this.claimsBySubject.get(c.subjectId) ?? this.claimsBySubject.set(c.subjectId, []).get(c.subjectId)!).push(c);
    }
    for (const e of ontology.edges) {
      (this.edgesByFrom.get(e.fromId) ?? this.edgesByFrom.set(e.fromId, []).get(e.fromId)!).push(e);
      (this.edgesByTo.get(e.toId) ?? this.edgesByTo.set(e.toId, []).get(e.toId)!).push(e);
    }
    for (const m of ontology.metrics) {
      if (!m.subjectId) continue;
      (this.metricsBySubject.get(m.subjectId) ?? this.metricsBySubject.set(m.subjectId, []).get(m.subjectId)!).push(m);
    }
    this.search_ = this.buildSearchIndex();
  }

  get stats() {
    return {
      documents: this.ontology.documents.length,
      entities: this.ontology.entities.length,
      claims: this.ontology.claims.length,
      edges: this.ontology.edges.length,
      metrics: this.ontology.metrics.length,
      builtAt: this.ontology.builtAt,
    };
  }

  // --- Resolution --------------------------------------------------------

  /** Resolve an id, canonical name, or alias (case/spacing-insensitive) to an entity. */
  resolve(nameOrId: string): Entity | undefined {
    if (this.byId.has(nameOrId)) return this.byId.get(nameOrId);
    const id = this.aliasIndex.get(slugify(nameOrId));
    return id ? this.byId.get(id) : undefined;
  }

  private name(id: string): string {
    return this.byId.get(id)?.canonicalName ?? id;
  }

  private cite(path: string, locator: string): string {
    return `${path}:${locator}`;
  }

  // --- Entities ----------------------------------------------------------

  getEntity(nameOrId: string): EntityView | undefined {
    const e = this.resolve(nameOrId);
    if (!e) return undefined;
    const claims = this.claimsBySubject.get(e.id) ?? [];
    const current: ClaimView[] = [];
    const history: ClaimView[] = [];
    for (const c of claims) {
      const view = this.claimView(c);
      (c.supersededBy ? history : current).push(view);
    }

    const relationships: RelationshipView[] = [];
    for (const edge of this.edgesByFrom.get(e.id) ?? []) {
      relationships.push({
        type: edge.type,
        direction: "out",
        entityId: edge.toId,
        entityName: this.name(edge.toId),
        source: this.cite(edge.provenance[0]!.path, edge.provenance[0]!.locator),
        superseded: Boolean(edge.supersededBy),
      });
    }
    for (const edge of this.edgesByTo.get(e.id) ?? []) {
      relationships.push({
        type: edge.type,
        direction: "in",
        entityId: edge.fromId,
        entityName: this.name(edge.fromId),
        source: this.cite(edge.provenance[0]!.path, edge.provenance[0]!.locator),
        superseded: Boolean(edge.supersededBy),
      });
    }

    const metrics = (this.metricsBySubject.get(e.id) ?? []).map((m) => this.metricView(m));

    const citations = new Set<string>();
    for (const c of claims) citations.add(this.cite(c.provenance.path, c.provenance.locator));
    for (const p of e.provenance) citations.add(this.cite(p.path, p.locator));

    return {
      id: e.id,
      kind: e.kind,
      name: e.canonicalName,
      aliases: e.aliases,
      description: current[0]?.valueLabel ?? e.summary ?? e.canonicalName,
      attributes: e.attributes,
      distinctFrom: (e.distinctFrom ?? []).map((id) => ({ id, name: this.name(id) })),
      current,
      history,
      relationships,
      metrics,
      citations: [...citations].sort(),
    };
  }

  private claimView(c: Claim): ClaimView {
    const valueLabel = c.valueType === "entity_ref" ? this.name(c.value) : c.value;
    const conflicts = (c.contradicts ?? [])
      .map((id) => this.ontology.claims.find((x) => x.id === id))
      .filter((x): x is Claim => Boolean(x))
      .map((x) => ({
        value: x.valueType === "entity_ref" ? this.name(x.value) : x.value,
        source: this.cite(x.provenance.path, x.provenance.locator),
        authority: AuthorityTier[x.authorityTier],
      }));
    return {
      predicate: c.predicate,
      value: c.value,
      valueLabel,
      observedAt: c.observedAt,
      authority: AuthorityTier[c.authorityTier],
      confidence: c.confidence,
      source: this.cite(c.provenance.path, c.provenance.locator),
      superseded: Boolean(c.supersededBy),
      contested: Boolean(c.contradicts?.length),
      ...(conflicts.length ? { conflicts } : {}),
    };
  }

  private metricView(m: Metric): MetricView {
    return {
      name: m.name,
      scope: m.scope ?? this.name(m.subjectId ?? "") ?? "company",
      value: m.value,
      unit: m.unit,
      currency: m.currency,
      period: m.period,
      plan: m.plan,
      source: this.cite(m.provenance.path, m.provenance.locator),
    };
  }

  // --- Search over entities ---------------------------------------------

  findEntities(query: string, kind?: string, limit = 10): EntityView[] {
    const q = slugify(query);
    const scored = this.ontology.entities
      .filter((e) => !kind || e.kind === kind)
      .map((e) => {
        const surfaces = [e.canonicalName, ...e.aliases].map(slugify);
        let score = 0;
        for (const s of surfaces) {
          if (s === q) score = Math.max(score, 3);
          else if (s.includes(q) || q.includes(s)) score = Math.max(score, 2);
        }
        for (const v of Object.values(e.attributes)) if (slugify(v).includes(q)) score = Math.max(score, 1);
        return { e, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
    return scored.map((x) => this.getEntity(x.e.id)!).filter(Boolean);
  }

  // --- Claims / contradictions ------------------------------------------

  getClaims(subject: string, predicate?: string): ClaimView[] {
    const e = this.resolve(subject);
    if (!e) return [];
    return (this.claimsBySubject.get(e.id) ?? [])
      .filter((c) => !predicate || c.predicate === predicate)
      .map((c) => this.claimView(c));
  }

  /** All claim groups where sources disagree — the tensions in the company's story. */
  contradictions(): {
    subject: string;
    predicate: string;
    positions: { value: string; authority: string; observedAt: string | null; source: string }[];
  }[] {
    const seen = new Set<string>();
    const out: ReturnType<Brain["contradictions"]> = [];
    for (const c of this.ontology.claims) {
      if (!c.contradicts?.length) continue;
      const key = `${c.subjectId} ${c.predicate}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const group = this.ontology.claims.filter((x) => x.subjectId === c.subjectId && x.predicate === c.predicate);
      out.push({
        subject: this.name(c.subjectId),
        predicate: c.predicate,
        positions: group.map((x) => ({
          value: x.valueType === "entity_ref" ? this.name(x.value) : x.value,
          authority: AuthorityTier[x.authorityTier],
          observedAt: x.observedAt,
          source: this.cite(x.provenance.path, x.provenance.locator),
        })),
      });
    }
    return out;
  }

  // --- Graph -------------------------------------------------------------

  /** Neighbors of an entity, optionally filtered by edge type and direction. */
  neighbors(subject: string, opts: { type?: EdgeType; direction?: "out" | "in" } = {}): RelationshipView[] {
    const view = this.getEntity(subject);
    if (!view) return [];
    return view.relationships.filter(
      (r) => (!opts.type || r.type === opts.type) && (!opts.direction || r.direction === opts.direction),
    );
  }

  /** Walk `reports_to` upward to the top of the org (ignoring superseded edges). */
  orgChain(subject: string): { id: string; name: string }[] {
    const start = this.resolve(subject);
    if (!start) return [];
    const chain: { id: string; name: string }[] = [{ id: start.id, name: start.canonicalName }];
    const seen = new Set([start.id]);
    let cursor = start.id;
    while (true) {
      const up = (this.edgesByFrom.get(cursor) ?? []).find(
        (e) => e.type === "reports_to" && !e.supersededBy,
      );
      if (!up || seen.has(up.toId)) break;
      seen.add(up.toId);
      chain.push({ id: up.toId, name: this.name(up.toId) });
      cursor = up.toId;
    }
    return chain;
  }

  // --- Metrics -----------------------------------------------------------

  getMetric(name: string, opts: { scope?: string } = {}): MetricView[] {
    const rows = this.ontology.metrics
      .filter((m) => m.name === name)
      .filter((m) => !opts.scope || (m.scope ?? this.name(m.subjectId ?? "")).toLowerCase() === opts.scope.toLowerCase())
      .sort((a, b) => periodStart(a.period).localeCompare(periodStart(b.period)));
    return rows.map((m) => this.metricView(m));
  }

  // --- Free-text retrieval ----------------------------------------------

  search(query: string, limit = 8): SearchHit[] {
    const results = this.search_.search(query, { prefix: true, fuzzy: 0.2, combineWith: "OR" });
    return results.slice(0, limit).map((r) => {
      const p = this.passages.get(r.id as string)!;
      return {
        text: p.text,
        path: p.path,
        locator: p.locator,
        score: r.score,
        kind: p.kind,
        entityId: p.entityId,
      };
    });
  }

  private buildSearchIndex(): MiniSearch<Passage> {
    const idx = new MiniSearch<Passage>({
      fields: ["text"],
      storeFields: [],
      searchOptions: { boost: { text: 1 } },
    });
    const docs: Passage[] = [];
    for (const e of this.ontology.entities) {
      const p: Passage = {
        id: `e:${e.id}`,
        text: `${e.canonicalName} ${e.aliases.join(" ")} ${Object.values(e.attributes).join(" ")}`,
        path: e.provenance[0]?.path ?? "",
        locator: e.provenance[0]?.locator ?? "",
        kind: "entity",
        entityId: e.id,
      };
      docs.push(p);
      this.passages.set(p.id, p);
    }
    for (const c of this.ontology.claims) {
      const subj = this.name(c.subjectId);
      const val = c.valueType === "entity_ref" ? this.name(c.value) : c.value;
      const p: Passage = {
        id: `c:${c.id}`,
        text: `${subj} ${c.predicate.replace(/_/g, " ")} ${val} ${c.provenance.quote ?? ""}`,
        path: c.provenance.path,
        locator: c.provenance.locator,
        kind: "claim",
        entityId: c.subjectId,
      };
      docs.push(p);
      this.passages.set(p.id, p);
    }
    for (const m of this.ontology.metrics) {
      const p: Passage = {
        id: `m:${m.id}`,
        text: `${m.name.replace(/_/g, " ")} ${m.scope ?? this.name(m.subjectId ?? "")} ${m.period} ${m.value} ${m.unit} ${m.provenance.quote ?? ""}`,
        path: m.provenance.path,
        locator: m.provenance.locator,
        kind: "metric",
        entityId: m.subjectId,
      };
      docs.push(p);
      this.passages.set(p.id, p);
    }
    idx.addAll(docs);
    return idx;
  }
}
