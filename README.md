# Company Brain Demo

An agent-queryable company brain for a fictional B2B payments company, HelixPay.

The repo starts with a messy company data dump in `data/` and ships a checked-in
knowledge bundle in `knowledge/`. The demo is designed to answer company-context
questions with resolved entities, dated facts, contradictions, metrics, and source
citations.

## Quick Start

Use Node 20 or newer.

```bash
npm install
npm run brain -- stats
npm run brain -- contradictions
npm run brain -- entity "Maria Santos"
npm run brain -- metric nps
```

Start the HTTP API:

```bash
npm run serve
```

Then query it:

```bash
curl http://localhost:8787/stats
curl "http://localhost:8787/search?q=Confluence"
```

## What Works Offline

No API key is required for the demo. The checked-in structured brain lives at:

```text
knowledge/compiled/ontology.json
```

That file is loaded by the CLI, HTTP API, MCP server, and library layer. The rest of
`knowledge/` is the same curated content emitted as markdown concept files for agents
that prefer browsing a file bundle.

The offline brain currently contains:

- 44 source documents
- 27 resolved entities
- 31 sourced claims
- 15 graph relationships
- 10 scoped metrics

## Useful Commands

```bash
npm run typecheck
npm run brain -- stats
npm run brain -- find Maria
npm run brain -- entity "Project Confluence"
npm run brain -- claims "Project Confluence"
npm run brain -- contradictions
npm run brain -- org "Maria Santos"
npm run brain -- neighbors "HX-LOY-487"
npm run brain -- search "Brazil SMB NPS"
npm run brain -- ask "why did Confluence slip?"
```

`brain ask` returns an evidence bundle: resolved entities, ranked supporting facts,
and citations. If `ANTHROPIC_API_KEY` is set, it can also synthesize prose from that
same evidence. Without a key, it still returns the evidence.

## HTTP Endpoints

```text
GET /stats
GET /entity/:name
GET /find?q=&kind=
GET /claims/:subject?predicate=
GET /contradictions
GET /org/:person
GET /neighbors/:entity?type=&dir=
GET /metric/:name?scope=
GET /search?q=
GET /ask?q=
POST /ask
```

Example:

```bash
curl "http://localhost:8787/entity/Maria%20Santos"
```

## Demo Coverage

The checked-in brain is curated to exercise the difficult parts of messy company
context:

- Entity resolution: Maria Santos vs. Maria Silva, Daniel Tan vs. Tan Wei Ming, POS
  vs. POS Self-Service.
- Contradictions and staleness: public June Confluence messaging vs. the internal Q3
  board timeline; Q3 vs. Q4 company-brain platform value.
- Scoped metrics: Q1 revenue, Q2 pacing gap, NPS by segment, Brazil SMB ARR at risk.
- Customer and product causal chains: Tap + Loyalty reconciliation defect, Açaí
  Express risk, Cosmos Hotels churn, multi-property reporting blocker.
- Org graph: reporting chains and ownership relationships.

## Repository Layout

```text
data/                         raw company corpus
knowledge/compiled/           structured ontology loaded by code
knowledge/{people,...}/       markdown concept bundle with citations
src/query/                    query engine and evidence bundles
src/interfaces/               CLI, HTTP, and MCP surfaces
src/ingest/                   optional ingestion pipeline
api/                          Vercel serverless entrypoint
scripts/serve.ts              local HTTP server
```

## Raw Corpus

`data/` contains the original HelixPay snapshot:

```text
overview.md
org-chart.md
all-hands-2026-04-15.md
weekly-review-2026-04-21.md
board-update-2026-04-22.md
q1-2026-results.pdf
board-deck-q1-2026.pdf
interviews/
dashboards/
images/
chat/
email/
code/
```

It is intentionally messy: multiple formats, inconsistent naming, stale and fresh
sources side by side, Portuguese and English content, and source contradictions.

## Optional Ingestion

The demo does not require re-ingestion. `knowledge/` is checked in so it works from a
fresh clone.

The ingestion pipeline is still included for extension:

```bash
npm run ingest
```

That path uses cached or live structured extraction and is useful when adding more
documents. For the shipped demo, use the checked-in `knowledge/` bundle.
