#!/usr/bin/env -S npx tsx
/**
 * Human/agent CLI over the brain. Every command takes `--json` for machine-readable
 * output; the default is a compact, source-annotated text rendering.
 *
 *   pnpm brain entity "Maria Santos"
 *   pnpm brain org "Camila Souza"
 *   pnpm brain contradictions
 *   pnpm brain ask "why did Brazil miss plan in Q1?"
 */
import { Command } from "commander";
import { getBrain } from "../query/brain.js";
import { answer } from "../query/answer.js";
import type { EntityView } from "../query/engine.js";

const program = new Command();
program.name("brain").description("Query the HelixPay company brain").option("--json", "output JSON");

const asJson = () => program.opts().json === true;
function emit(value: unknown, text: () => void): void {
  if (asJson()) console.log(JSON.stringify(value, null, 2));
  else text();
}

function printEntity(e: EntityView): void {
  console.log(`\n${e.name}  [${e.kind}]  ${e.id}`);
  if (e.aliases.length) console.log(`  aliases: ${e.aliases.join(", ")}`);
  if (e.distinctFrom.length) console.log(`  ⚠ not: ${e.distinctFrom.map((d) => d.name).join(", ")}`);
  if (e.current.length) {
    console.log("  current:");
    for (const c of e.current) {
      const flag = c.contested ? " ⚠contested" : "";
      console.log(`    · ${c.predicate}: ${c.valueLabel}${c.observedAt ? ` (as of ${c.observedAt})` : ""} — ${c.authority}${flag}  [${c.source}]`);
      for (const alt of c.conflicts ?? []) console.log(`        vs ${alt.value} — ${alt.authority} [${alt.source}]`);
    }
  }
  if (e.relationships.length) {
    console.log("  relationships:");
    for (const r of e.relationships.filter((x) => !x.superseded)) {
      const arrow = r.direction === "out" ? "→" : "←";
      console.log(`    · ${r.type} ${arrow} ${r.entityName}  [${r.source}]`);
    }
  }
  if (e.metrics.length) {
    console.log("  metrics:");
    for (const m of e.metrics) console.log(`    · ${m.name} ${m.period}: ${m.currency ?? ""}${m.value} ${m.unit}${m.plan !== undefined ? ` (plan ${m.plan})` : ""}  [${m.source}]`);
  }
  if (e.history.length) console.log(`  history: ${e.history.length} superseded claim(s)`);
}

program
  .command("stats")
  .description("ontology size and build time")
  .action(async () => {
    const brain = await getBrain();
    emit(brain.stats, () => console.log(brain.stats));
  });

program
  .command("entity <name>")
  .description("full view of one entity (alias-aware)")
  .action(async (name: string) => {
    const brain = await getBrain();
    const e = brain.getEntity(name);
    if (!e) return console.error(`No entity matched "${name}".`);
    emit(e, () => printEntity(e));
  });

program
  .command("find <query>")
  .description("search entities by name/alias/attribute")
  .option("--kind <kind>", "person|team|product|customer|project")
  .action(async (query: string, opts: { kind?: string }) => {
    const brain = await getBrain();
    const results = brain.findEntities(query, opts.kind);
    emit(results, () => {
      if (!results.length) return console.log("(no matches)");
      for (const e of results) console.log(`· ${e.name} [${e.kind}] — ${e.description}`);
    });
  });

program
  .command("claims <subject> [predicate]")
  .description("claims about an entity, with sources and flags")
  .action(async (subject: string, predicate?: string) => {
    const brain = await getBrain();
    const claims = brain.getClaims(subject, predicate);
    emit(claims, () => {
      for (const c of claims) {
        const flags = [c.superseded && "superseded", c.contested && "contested"].filter(Boolean).join(",");
        console.log(`· ${c.predicate}: ${c.valueLabel}${c.observedAt ? ` (${c.observedAt})` : ""} — ${c.authority}${flags ? ` [${flags}]` : ""}  [${c.source}]`);
      }
    });
  });

program
  .command("contradictions")
  .description("every claim where sources disagree")
  .action(async () => {
    const brain = await getBrain();
    const rows = brain.contradictions();
    emit(rows, () => {
      for (const r of rows) {
        console.log(`\n${r.subject} — ${r.predicate}:`);
        for (const p of r.positions) console.log(`  · ${p.value} — ${p.authority}${p.observedAt ? ` (${p.observedAt})` : ""}  [${p.source}]`);
      }
    });
  });

program
  .command("org <person>")
  .description("reporting chain up to the top")
  .action(async (person: string) => {
    const brain = await getBrain();
    const chain = brain.orgChain(person);
    emit(chain, () => console.log(chain.map((c) => c.name).join("  →  ")));
  });

program
  .command("neighbors <entity>")
  .description("graph neighbors")
  .option("--type <type>", "edge type filter")
  .option("--dir <dir>", "out|in")
  .action(async (entity: string, opts: { type?: string; dir?: "out" | "in" }) => {
    const brain = await getBrain();
    const rows = brain.neighbors(entity, { type: opts.type as never, direction: opts.dir });
    emit(rows, () => {
      for (const r of rows) console.log(`· ${r.type} ${r.direction === "out" ? "→" : "←"} ${r.entityName}  [${r.source}]`);
    });
  });

program
  .command("metric <name>")
  .description("metric values over periods")
  .option("--scope <scope>", 'e.g. "Brasil SMB", company')
  .action(async (name: string, opts: { scope?: string }) => {
    const brain = await getBrain();
    const rows = brain.getMetric(name, { scope: opts.scope });
    emit(rows, () => {
      for (const m of rows) console.log(`· ${m.scope} ${m.period}: ${m.currency ?? ""}${m.value} ${m.unit}${m.plan !== undefined ? ` (plan ${m.plan})` : ""}  [${m.source}]`);
    });
  });

program
  .command("search <query>")
  .description("lexical retrieval over the ontology")
  .action(async (query: string) => {
    const brain = await getBrain();
    const hits = brain.search(query);
    emit(hits, () => {
      for (const h of hits) console.log(`· (${h.kind}) ${h.text}  [${h.path}:${h.locator}]`);
    });
  });

program
  .command("ask <question...>")
  .description("evidence bundle for a deep question (+ synthesis if ANTHROPIC_API_KEY set)")
  .action(async (parts: string[]) => {
    const brain = await getBrain();
    const bundle = await answer(brain, parts.join(" "));
    emit(bundle, () => {
      if (bundle.answer) console.log(`\n${bundle.answer}\n`);
      console.log("Evidence:");
      for (const e of bundle.entities) console.log(`  · ${e.name} [${e.kind}]`);
      for (const h of bundle.hits.slice(0, 6)) console.log(`  · ${h.text}  [${h.path}:${h.locator}]`);
      console.log(`\nCitations: ${bundle.citations.length}`);
      if (!bundle.answer) console.log("(set ANTHROPIC_API_KEY for a synthesized answer)");
    });
  });

program.parseAsync().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
