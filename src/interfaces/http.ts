/**
 * HTTP interface — the "live in production" surface. A single Hono app, mounted both
 * by the local dev server ({@link ../../scripts/serve.ts}) and by the Vercel function
 * ({@link ../../api/index.ts}), so local and deployed behaviour are identical.
 *
 * Every route is a thin wrapper over {@link Brain}; the engine holds all the logic.
 * Responses are JSON with provenance intact — this is an agent API, not a web page.
 */
import { Hono, type Context } from "hono";
import type { EdgeType } from "../ontology/types.js";
import { getBrain } from "../query/brain.js";
import { answer } from "../query/answer.js";

export const app = new Hono();

app.get("/", (c) =>
  c.json({
    service: "HelixPay company brain",
    endpoints: [
      "GET /stats",
      "GET /entity/:name",
      "GET /find?q=&kind=",
      "GET /claims/:subject?predicate=",
      "GET /contradictions",
      "GET /org/:person",
      "GET /neighbors/:entity?type=&dir=",
      "GET /metric/:name?scope=",
      "GET /search?q=",
      "GET|POST /ask?q=",
    ],
  }),
);

app.get("/stats", async (c) => c.json((await getBrain()).stats));

app.get("/entity/:name", async (c) => {
  const brain = await getBrain();
  const view = brain.getEntity(c.req.param("name"));
  return view ? c.json(view) : c.json({ error: "not found" }, 404);
});

app.get("/find", async (c) => {
  const brain = await getBrain();
  const q = c.req.query("q") ?? "";
  return c.json(brain.findEntities(q, c.req.query("kind")));
});

app.get("/claims/:subject", async (c) => {
  const brain = await getBrain();
  return c.json(brain.getClaims(c.req.param("subject"), c.req.query("predicate")));
});

app.get("/contradictions", async (c) => c.json((await getBrain()).contradictions()));

app.get("/org/:person", async (c) => {
  const brain = await getBrain();
  return c.json(brain.orgChain(c.req.param("person")));
});

app.get("/neighbors/:entity", async (c) => {
  const brain = await getBrain();
  return c.json(
    brain.neighbors(c.req.param("entity"), {
      type: c.req.query("type") as EdgeType | undefined,
      direction: c.req.query("dir") as "out" | "in" | undefined,
    }),
  );
});

app.get("/metric/:name", async (c) => {
  const brain = await getBrain();
  return c.json(brain.getMetric(c.req.param("name"), { scope: c.req.query("scope") }));
});

app.get("/search", async (c) => {
  const brain = await getBrain();
  return c.json(brain.search(c.req.query("q") ?? ""));
});

async function handleAsk(c: Context, question: string) {
  if (!question) return c.json({ error: "missing question" }, 400);
  const brain = await getBrain();
  return c.json(await answer(brain, question));
}

app.get("/ask", (c) => handleAsk(c, c.req.query("q") ?? ""));
app.post("/ask", async (c) => {
  const body = await c.req
    .json<{ question?: string; q?: string }>()
    .catch(() => ({}) as { question?: string; q?: string });
  return handleAsk(c, body.question ?? body.q ?? "");
});
