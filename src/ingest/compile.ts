/**
 * Re-emit the OKF bundle from the already-compiled ontology.json, without re-running
 * extraction (`pnpm compile`). Useful when iterating on bundle formatting rather than
 * on the knowledge itself. For a full rebuild from source, use `pnpm ingest`.
 */
import { loadOntology } from "../ontology/io.js";
import { emitOkf } from "./emit-okf.js";

async function main(): Promise<void> {
  const ont = await loadOntology();
  await emitOkf(ont);
  console.error(`· re-emitted OKF bundle for ${ont.entities.length} entities`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
