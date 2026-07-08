/**
 * Emit the resolved ontology as an Open Knowledge Format (OKF v0.1) bundle.
 *
 * OKF is Google Cloud's June-2026 spec for handing curated knowledge to agents: a
 * directory of markdown files with YAML frontmatter, `index.md` for navigation,
 * `log.md` for history, cross-links between concepts, and a `# Citations` convention.
 * See https://github.com/GoogleCloudPlatform/knowledge-catalog/tree/main/okf.
 *
 * We use it as the *compiled artifact*: everything the pipeline resolved (entities,
 * claims with provenance, the graph, metrics) lands here as plain markdown that any
 * agent can read directly, while the query API serves structured lookups on top.
 * OKF only requires `type`; the extra frontmatter keys (okf_id, aliases, superseded
 * flags) are producer extensions, which the spec explicitly allows.
 */
import { mkdir, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import { paths } from "../config.js";
import {
  type Ontology,
  type Entity,
  type Claim,
  type Metric,
  type EntityKind,
  AuthorityTier,
} from "../ontology/types.js";

const KIND_DIR: Record<EntityKind, string> = {
  person: "people",
  team: "teams",
  product: "products",
  customer: "customers",
  project: "projects",
  metric_def: "concepts",
};

const KIND_OKF_TYPE: Record<EntityKind, string> = {
  person: "Person",
  team: "Team",
  product: "Product",
  customer: "Customer",
  project: "Project",
  metric_def: "Concept",
};

/** Bundle-root-absolute path for an entity's concept file (OKF-recommended link form). */
function entityHref(e: Entity): string {
  return `/${KIND_DIR[e.kind]}/${e.id.split(":")[1]}.md`;
}

function citation(path: string, locator: string): string {
  return `${path}:${locator}`;
}

/** A concise description for previews/search: role, or the first strong claim. */
function describe(e: Entity, claims: Claim[]): string {
  if (e.attributes.role) {
    return e.attributes.location
      ? `${e.attributes.role} (${e.attributes.location})`
      : e.attributes.role;
  }
  const first = claims.find((c) => !c.supersededBy);
  return first ? `${first.predicate.replace(/_/g, " ")}: ${first.value}` : e.canonicalName;
}

function tagsFor(e: Entity): string[] {
  const tags = new Set<string>([e.kind]);
  for (const key of ["team", "department", "location", "product_line", "segment", "region"]) {
    const v = e.attributes[key];
    if (v) tags.add(v.toLowerCase());
  }
  return [...tags];
}

/** Latest observedAt among an entity's claims — the concept's `timestamp`. */
function latestTimestamp(claims: Claim[]): string {
  const dates = claims.map((c) => c.observedAt).filter((d): d is string => Boolean(d));
  return dates.sort().at(-1) ?? new Date(0).toISOString().slice(0, 10);
}

function renderClaim(c: Claim, entityById: Map<string, Entity>): string {
  let value = c.value;
  if (c.valueType === "entity_ref") {
    const target = entityById.get(c.value);
    value = target ? `[${target.canonicalName}](${entityHref(target)})` : c.value;
  }
  const flags: string[] = [];
  if (c.supersededBy) flags.push("⚠️ superseded");
  else if (c.contradicts?.length) flags.push("⚠️ contested");
  const when = c.observedAt ? ` _(as of ${c.observedAt})_` : "";
  const tier = AuthorityTier[c.authorityTier];
  const src = citation(c.provenance.path, c.provenance.locator);
  const flagStr = flags.length ? ` **[${flags.join(", ")}]**` : "";
  return `- **${c.predicate.replace(/_/g, " ")}**: ${value}${when} — _${tier}_, \`${src}\`${flagStr}`;
}

function renderMetric(m: Metric): string {
  const money = m.currency ? `${m.currency} ` : "";
  const plan = m.plan !== undefined ? ` (plan ${money}${m.plan})` : "";
  const src = citation(m.provenance.path, m.provenance.locator);
  return `- **${m.name.replace(/_/g, " ")}** — ${m.period}: ${money}${m.value} ${m.unit}${plan} — \`${src}\``;
}

function renderEntityFile(
  e: Entity,
  claims: Claim[],
  metrics: Metric[],
  entityById: Map<string, Entity>,
): string {
  const own = claims.filter((c) => c.subjectId === e.id);
  const ownMetrics = metrics.filter((m) => m.subjectId === e.id);
  const current = own.filter((c) => !c.supersededBy);
  const historical = own.filter((c) => c.supersededBy);

  const body: string[] = [`# ${e.canonicalName}`, ""];
  if (e.summary) body.push(e.summary, "");

  if (e.distinctFrom?.length) {
    const links = e.distinctFrom
      .map((id) => entityById.get(id))
      .filter((x): x is Entity => Boolean(x))
      .map((x) => `[${x.canonicalName}](${entityHref(x)})`);
    if (links.length) body.push(`> **Not to be confused with:** ${links.join(", ")}.`, "");
  }

  if (current.length) {
    body.push("# Current", ...current.map((c) => renderClaim(c, entityById)), "");
  }
  if (ownMetrics.length) {
    body.push("# Metrics", ...ownMetrics.map(renderMetric), "");
  }
  if (historical.length) {
    body.push(
      "# History (superseded)",
      ...historical.map((c) => renderClaim(c, entityById)),
      "",
    );
  }

  // A de-duplicated citation list (OKF `# Citations` convention).
  const sources = new Set<string>();
  for (const c of own) sources.add(citation(c.provenance.path, c.provenance.locator));
  for (const m of ownMetrics) sources.add(citation(m.provenance.path, m.provenance.locator));
  for (const p of e.provenance) sources.add(citation(p.path, p.locator));
  if (sources.size) {
    body.push("# Citations", ...[...sources].sort().map((s, i) => `${i + 1}. \`${s}\``), "");
  }

  const frontmatter = {
    type: KIND_OKF_TYPE[e.kind],
    title: e.canonicalName,
    okf_id: e.id,
    description: describe(e, own),
    aliases: e.aliases,
    tags: tagsFor(e),
    timestamp: `${latestTimestamp(own)}T00:00:00Z`,
    ...(e.distinctFrom?.length ? { distinct_from: e.distinctFrom } : {}),
  };
  return matter.stringify(`\n${body.join("\n")}`, frontmatter);
}

/** Company-scoped metric concept file (grouped by metric name across periods). */
function renderMetricConcept(name: string, rows: Metric[]): string {
  const sorted = [...rows].sort((a, b) => a.period.localeCompare(b.period));
  const body: string[] = [
    `# ${name.replace(/_/g, " ")}`,
    "",
    "| Period | Value | Unit | Plan | Source |",
    "|---|---|---|---|---|",
    ...sorted.map((m) => {
      const money = m.currency ? `${m.currency} ` : "";
      const plan = m.plan !== undefined ? `${money}${m.plan}` : "—";
      return `| ${m.period} | ${money}${m.value} | ${m.unit} | ${plan} | \`${citation(m.provenance.path, m.provenance.locator)}\` |`;
    }),
    "",
  ];
  const frontmatter = {
    type: "Metric",
    title: name.replace(/_/g, " "),
    okf_id: `metric:${name}`,
    description: `${name.replace(/_/g, " ")} over time (company scope).`,
    tags: ["metric", name],
    timestamp: `${(sorted.at(-1)?.observedAt ?? "2026-01-01")}T00:00:00Z`,
  };
  return matter.stringify(`\n${body.join("\n")}`, frontmatter);
}

function renderRootIndex(ont: Ontology, kindCounts: Record<string, number>): string {
  const lines = [
    "# HelixPay — Company Brain",
    "",
    "An Open Knowledge Format bundle compiled from the HelixPay data snapshot.",
    "Each concept links to its sources; contested and superseded facts are flagged inline.",
    "",
    "## Contents",
    "",
    `- [People](/people/index.md) — ${kindCounts.person ?? 0}`,
    `- [Teams](/teams/index.md) — ${kindCounts.team ?? 0}`,
    `- [Products](/products/index.md) — ${kindCounts.product ?? 0}`,
    `- [Customers](/customers/index.md) — ${kindCounts.customer ?? 0}`,
    `- [Projects](/projects/index.md) — ${kindCounts.project ?? 0}`,
    `- [Metrics](/concepts/index.md)`,
    "",
    "## Provenance",
    "",
    `Compiled ${ont.builtAt} from ${ont.documents.length} source documents · ` +
      `${ont.entities.length} entities · ${ont.claims.length} claims · ` +
      `${ont.edges.length} relationships · ${ont.metrics.length} metrics.`,
    "",
  ];
  // okf_version is only permitted in the root index frontmatter.
  return matter.stringify(`\n${lines.join("\n")}`, {
    type: "Index",
    title: "HelixPay Company Brain",
    okf_version: "0.1",
    timestamp: `${ont.builtAt.slice(0, 10)}T00:00:00Z`,
  });
}

function renderKindIndex(kind: EntityKind, entities: Entity[], claims: Claim[]): string {
  const list = entities
    .filter((e) => e.kind === kind)
    .sort((a, b) => a.canonicalName.localeCompare(b.canonicalName));
  const lines = [
    `# ${KIND_OKF_TYPE[kind]} directory`,
    "",
    ...list.map((e) => {
      const own = claims.filter((c) => c.subjectId === e.id);
      return `- [${e.canonicalName}](${entityHref(e)}) — ${describe(e, own)}`;
    }),
    "",
  ];
  return lines.join("\n"); // index.md files carry no frontmatter per OKF.
}

function renderLog(ont: Ontology): string {
  const superseded = ont.claims.filter((c) => c.supersededBy);
  const byId = new Map(ont.claims.map((c) => [c.id, c]));
  const lines = [
    "# Change log",
    "",
    `## ${ont.builtAt.slice(0, 10)}`,
    "",
    `- Compiled bundle from ${ont.documents.length} documents.`,
    ...(superseded.length
      ? [
          "",
          "### Superseded facts (kept for history)",
          ...superseded.slice(0, 50).map((c) => {
            const w = c.supersededBy ? byId.get(c.supersededBy) : undefined;
            return `- ${c.subjectId} \`${c.predicate}\`: "${c.value}" → "${w?.value ?? "?"}" ` +
              `(${c.provenance.path})`;
          }),
        ]
      : []),
    "",
  ];
  return lines.join("\n");
}

/** Write the full OKF bundle to `knowledge/`, replacing any previous build. */
export async function emitOkf(ont: Ontology): Promise<void> {
  const entityById = new Map(ont.entities.map((e) => [e.id, e]));
  const kindCounts: Record<string, number> = {};
  for (const e of ont.entities) kindCounts[e.kind] = (kindCounts[e.kind] ?? 0) + 1;

  // Clean only the generated concept dirs (keep compiled/ and cache/ intact).
  for (const dir of Object.values(KIND_DIR)) {
    await rm(join(paths.knowledge, dir), { recursive: true, force: true });
  }

  await mkdir(paths.knowledge, { recursive: true });
  await writeFile(join(paths.knowledge, "index.md"), renderRootIndex(ont, kindCounts));
  await writeFile(join(paths.knowledge, "log.md"), renderLog(ont));

  // Entity concept files + per-kind index.
  const kinds = [...new Set(ont.entities.map((e) => e.kind))];
  for (const kind of kinds) {
    const dir = join(paths.knowledge, KIND_DIR[kind]);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "index.md"), renderKindIndex(kind, ont.entities, ont.claims));
    for (const e of ont.entities.filter((x) => x.kind === kind)) {
      const file = `${e.id.split(":")[1]}.md`;
      await writeFile(join(dir, file), renderEntityFile(e, ont.claims, ont.metrics, entityById));
    }
  }

  // Company-scoped metrics as their own concept docs.
  const companyMetrics = ont.metrics.filter((m) => !m.subjectId);
  if (companyMetrics.length) {
    const dir = join(paths.knowledge, "concepts");
    await mkdir(dir, { recursive: true });
    const byName = new Map<string, Metric[]>();
    for (const m of companyMetrics) (byName.get(m.name) ?? byName.set(m.name, []).get(m.name)!).push(m);
    const indexLines = ["# Metrics", ""];
    for (const [name, rows] of [...byName].sort()) {
      await writeFile(join(dir, `${name}.md`), renderMetricConcept(name, rows));
      indexLines.push(`- [${name.replace(/_/g, " ")}](/concepts/${name}.md)`);
    }
    await writeFile(join(dir, "index.md"), `${indexLines.join("\n")}\n`);
  }
}
