/**
 * The ontology model.
 *
 * This is the shape the messy corpus is compiled *into*. Three ideas drive it:
 *
 *  1. Nothing is a bare fact. Every assertion is a {@link Claim} that carries where
 *     it came from ({@link Provenance}), when it was observed and when it is valid,
 *     and how much the source is trusted ({@link AuthorityTier}). Contradictions are
 *     modelled, not silently resolved.
 *  2. Entities are canonical. The same person/product/customer is one {@link Entity}
 *     with an id and an alias set, regardless of how many ways the corpus spells it.
 *  3. Structure that prose can't hold lives in typed {@link Edge}s (the org/ownership
 *     graph) and {@link Metric}s (numbers with unit, currency and period).
 */

/** Kinds of thing the brain knows about. Extend as the corpus grows. */
export type EntityKind =
  | "person"
  | "team"
  | "product"
  | "customer"
  | "project"
  | "metric_def";

/**
 * How much a source is trusted, high number = more authoritative. Used to rank
 * competing claims. The dataset is deliberately full of sources that disagree, so
 * this is the axis along which we prefer one over another (later date breaks ties).
 */
export enum AuthorityTier {
  /** Slack / informal chat. Signal exists here but it is the least authoritative. */
  Informal = 1,
  /** A single person's account: interviews, individual customer emails. */
  IndividualAccount = 2,
  /** Leadership speaking on the record: all-hands, exec-huddle decisions. */
  LeadershipStatement = 3,
  /** Maintained internal records: org chart, weekly business review, dashboards. */
  OfficialRecord = 4,
  /** Board-facing material: board deck, board update email. */
  BoardMaterial = 5,
  /** Reviewed / audited financials. The top of the trust stack. */
  AuditedFinancials = 6,
}

/** A pointer back into the corpus. Every claim has at least one. */
export interface Provenance {
  /** Stable id of the source document. */
  documentId: string;
  /** Repo-relative path, for humans and for citation rendering. */
  path: string;
  /**
   * Where inside the document. Format depends on the adapter:
   *  - markdown/chat: `L{start}-L{end}` line range
   *  - pdf: `p{page}`
   *  - html: a CSS-ish selector or table/row reference
   *  - image: `region:{description}` (vision-extracted)
   */
  locator: string;
  /** Verbatim snippet backing the claim, when short enough to quote. */
  quote?: string;
}

/** A source document, classified at ingestion time. */
export interface DocumentMeta {
  id: string;
  path: string;
  format: "markdown" | "pdf" | "html" | "image" | "chat";
  title: string;
  /** The as-of date of the document itself (publication / export date). ISO 8601. */
  asOf: string | null;
  authorityTier: AuthorityTier;
  /** BCP-47-ish primary language, e.g. "en", "pt". "mixed" when genuinely bilingual. */
  language: string;
  /** 0 = pure signal, 1 = pure noise. Downweights chatter without dropping it. */
  noiseLevel: number;
  /** SHA-256 of the raw bytes. Drives idempotent, incremental re-ingestion. */
  contentHash: string;
  /** Access label carried through from the source, e.g. "board-confidential". */
  sensitivity?: string;
}

/** A canonical thing. Aliases are the antidote to the corpus's naming chaos. */
export interface Entity {
  id: string;
  kind: EntityKind;
  canonicalName: string;
  /** Every other string the corpus uses for this entity (nicknames, initials, spellings). */
  aliases: string[];
  /** Stable, low-cardinality attributes (role, team, location, product line…). */
  attributes: Record<string, string>;
  /** One-line synthesized description with the strongest supporting source. */
  summary?: string;
  provenance: Provenance[];
  /**
   * Ids this entity is explicitly NOT the same as, despite name similarity.
   * The corpus names three such traps (the two Marias, the two Tans, POS vs POS SS).
   */
  distinctFrom?: string[];
}

export type ClaimValueType = "string" | "number" | "boolean" | "date" | "entity_ref";

/**
 * A single assertion about an entity. This is the atom of the brain. Claims are
 * never overwritten; a newer or more authoritative claim *supersedes* an older one
 * and the chain is kept so "as of when?" and "who said otherwise?" stay answerable.
 */
export interface Claim {
  id: string;
  subjectId: string;
  /** Snake-case predicate, e.g. `reports_to`, `owns_product`, `q1_revenue`. */
  predicate: string;
  value: string;
  valueType: ClaimValueType;
  /** When the source that asserts this claim was created. ISO 8601. */
  observedAt: string | null;
  /** When the claim is true *about the world*, if different from observedAt. */
  validAsOf?: string | null;
  authorityTier: AuthorityTier;
  provenance: Provenance;
  /** Extractor confidence, 0..1. */
  confidence: number;
  /** Id of the claim that replaces this one (same subject+predicate, newer/stronger). */
  supersededBy?: string;
  /** Ids of claims that assert a conflicting value for the same subject+predicate. */
  contradicts?: string[];
}

/** A directed relationship type in the graph. */
export type EdgeType =
  | "reports_to"
  | "dotted_line_to"
  | "member_of"
  | "leads"
  | "owns_product"
  | "works_on"
  | "uses_product"
  | "churned_from"
  | "at_risk"
  | "blocked_by";

/** A typed, time-bounded edge in the org/ownership graph. */
export interface Edge {
  id: string;
  fromId: string;
  type: EdgeType;
  toId: string;
  /** Validity window; open-ended when unknown. ISO 8601. */
  validFrom?: string | null;
  validTo?: string | null;
  authorityTier: AuthorityTier;
  provenance: Provenance[];
  supersededBy?: string;
}

/** A number with the context that makes it mean something. */
export interface Metric {
  id: string;
  /** Canonical metric name, e.g. "revenue", "nps", "net_new_merchants". */
  name: string;
  /** Entity the metric is about (a segment, product, region…), when applicable. */
  subjectId?: string;
  /** Free-text scope when there's no entity, e.g. "Brasil SMB", "company". */
  scope?: string;
  value: number;
  unit: string;
  currency?: string;
  /** The period the number covers, e.g. "Q1-2026", "2026-04". */
  period: string;
  /** Plan/target for the same period, when the source gives one. */
  plan?: number;
  observedAt: string | null;
  authorityTier: AuthorityTier;
  provenance: Provenance;
}

/** The compiled brain: the artifact the query layer loads. */
export interface Ontology {
  version: string;
  /** When the compile ran. ISO 8601. */
  builtAt: string;
  documents: DocumentMeta[];
  entities: Entity[];
  claims: Claim[];
  edges: Edge[];
  metrics: Metric[];
}
