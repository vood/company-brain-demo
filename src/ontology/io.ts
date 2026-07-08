/** Load/save the compiled ontology — the single artifact the query layer reads. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname } from "node:path";
import { paths } from "../config.js";
import type { Ontology } from "./types.js";

export async function saveOntology(ont: Ontology): Promise<void> {
  await mkdir(dirname(paths.compiled), { recursive: true });
  await writeFile(paths.compiled, JSON.stringify(ont, null, 2), "utf8");
}

export async function loadOntology(): Promise<Ontology> {
  if (!existsSync(paths.compiled)) {
    throw new Error(
      `No compiled ontology at ${paths.compiled}. Run \`pnpm ingest\` to build it.`,
    );
  }
  return JSON.parse(await readFile(paths.compiled, "utf8")) as Ontology;
}
