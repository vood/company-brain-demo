/** Load and memoize a single {@link Brain} per process (the ontology is immutable). */
import { Brain } from "./engine.js";
import { loadOntology } from "../ontology/io.js";

let cached: Brain | null = null;

export async function getBrain(): Promise<Brain> {
  if (!cached) cached = new Brain(await loadOntology());
  return cached;
}
