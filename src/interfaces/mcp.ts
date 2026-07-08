/**
 * MCP server — the brain as tools an agent can call directly (`pnpm mcp`, stdio).
 *
 * This is the interface the task most centres on: an agent, not a person, calling
 * typed tools and getting back resolved, cited evidence. Each tool is a thin shell
 * over {@link Brain}; results are returned as JSON text blocks.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getBrain } from "../query/brain.js";
import { answer } from "../query/answer.js";

const server = new McpServer({ name: "company-brain", version: "0.1.0" });

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

server.registerTool(
  "get_entity",
  {
    title: "Get entity",
    description:
      "Full, source-attributed view of one entity (person, team, product, customer, project). " +
      "Accepts an id, canonical name, or any alias. Returns current + superseded claims, " +
      "relationships, metrics, and citations.",
    inputSchema: { name: z.string().describe("id, canonical name, or alias") },
  },
  async ({ name }) => {
    const view = (await getBrain()).getEntity(name);
    return json(view ?? { error: `no entity matched "${name}"` });
  },
);

server.registerTool(
  "find_entities",
  {
    title: "Find entities",
    description: "Search entities by name, alias, or attribute. Optionally filter by kind.",
    inputSchema: {
      query: z.string(),
      kind: z.enum(["person", "team", "product", "customer", "project", "metric_def"]).optional(),
    },
  },
  async ({ query, kind }) => json((await getBrain()).findEntities(query, kind)),
);

server.registerTool(
  "get_claims",
  {
    title: "Get claims",
    description: "Claims about a subject, each with source, authority tier, date, and contested/superseded flags.",
    inputSchema: { subject: z.string(), predicate: z.string().optional() },
  },
  async ({ subject, predicate }) => json((await getBrain()).getClaims(subject, predicate)),
);

server.registerTool(
  "contradictions",
  {
    title: "List contradictions",
    description: "Every claim where sources disagree, with all positions and their sources/dates. The company's internal tensions.",
    inputSchema: {},
  },
  async () => json((await getBrain()).contradictions()),
);

server.registerTool(
  "org_chain",
  {
    title: "Org chain",
    description: "Reporting chain from a person up to the top of the org (superseded edges ignored).",
    inputSchema: { person: z.string() },
  },
  async ({ person }) => json((await getBrain()).orgChain(person)),
);

server.registerTool(
  "neighbors",
  {
    title: "Graph neighbors",
    description: "Graph neighbors of an entity, optionally filtered by edge type and direction.",
    inputSchema: {
      entity: z.string(),
      type: z.string().optional(),
      direction: z.enum(["out", "in"]).optional(),
    },
  },
  async ({ entity, type, direction }) =>
    json((await getBrain()).neighbors(entity, { type: type as never, direction })),
);

server.registerTool(
  "get_metric",
  {
    title: "Get metric",
    description: "Metric values across periods, with unit, currency, plan, and source. Optionally scope-filtered.",
    inputSchema: { name: z.string(), scope: z.string().optional() },
  },
  async ({ name, scope }) => json((await getBrain()).getMetric(name, { scope })),
);

server.registerTool(
  "search",
  {
    title: "Search",
    description: "Lexical retrieval over the ontology. Returns ranked passages with provenance.",
    inputSchema: { query: z.string(), limit: z.number().optional() },
  },
  async ({ query, limit }) => json((await getBrain()).search(query, limit)),
);

server.registerTool(
  "ask",
  {
    title: "Ask",
    description:
      "Answer a deep, cross-cutting question. Returns an evidence bundle (resolved entities, ranked " +
      "passages, citations) and, when ANTHROPIC_API_KEY is set, a synthesized cited answer.",
    inputSchema: { question: z.string() },
  },
  async ({ question }) => json(await answer(await getBrain(), question)),
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("company-brain MCP server ready (stdio)");
