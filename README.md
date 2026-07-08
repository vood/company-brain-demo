# Company Brain demo

A **company brain** turns a company's scattered context — docs, transcripts, dashboards, conversations — into something AI agents can reason over reliably. This repo is a demo of that idea, built on `data/`: a snapshot from a fictional B2B payments company called **HelixPay**.

## What it does

The repo includes a checked-in `knowledge/` bundle built from the raw dump and exposes a programmatic interface for answering deep questions about the company. The consumer is an AI agent, not a human at a search box.

Design goals:

- **Agent-friendly.** The interface is built for an AI agent to call — CLI, HTTP, MCP, or library.
- **Deep questions, good answers, reasonable time.** The interesting queries don't have single-passage answers. They cut across the dataset; they involve staleness, aliases, hierarchy, contradictions; they need source attribution.
- **Built for a moving target.** New files arrive, old ones get updated, things get re-imported. The architecture treats re-ingestion as a first-class operation, not a rewrite.
- **Live in production** — not a local-only toy.

## Quick start

```bash
pnpm install
pnpm brain stats
pnpm brain contradictions
pnpm brain entity "Maria Santos"
pnpm brain ask "why did Confluence slip and what does that do to company brain?"
```

The demo works without an API key. `knowledge/compiled/ontology.json` is the structured artifact loaded by the CLI, HTTP server, MCP server, and library API. The rest of `knowledge/` is the same curated content emitted as an Open Knowledge Format-style markdown bundle for agents that prefer files.

Optional LLM synthesis is additive: if `ANTHROPIC_API_KEY` is set, `brain ask` can synthesize prose from the same evidence bundle. Without it, the command still returns resolved entities, ranked evidence, and citations.

## Demo coverage

The checked-in brain includes enough curated facts to exercise the hard parts of the dataset:

- Entity resolution: Maria Santos vs. Maria Silva, Daniel Tan vs. Tan Wei Ming, POS vs. POS Self-Service.
- Contradictions and staleness: June Confluence messaging vs. the Q3 board/internal timeline; Q3 vs. Q4 company-brain platform value.
- Metrics with scope: Q1 revenue, Q2 pacing gap, NPS by segment, Brazil SMB ARR at risk.
- Customer/product causal chains: Tap + Loyalty reconciliation defect, Açaí Express risk, Cosmos Hotels churn, multi-property reporting blocker.
- Org graph: reporting chains and key ownership relationships.

## What's in `data/`

```
overview.md                     COO orientation note
org-chart.md                    Org chart, mid-April 2026
all-hands-2026-04-15.md         Company meeting transcript
weekly-review-2026-04-21.md     Weekly business review
board-update-2026-04-22.md      Board email
q1-2026-results.pdf             Q1 financials
board-deck-q1-2026.pdf          Board deck
interviews/                     24 employee Q&A interviews
dashboards/                     HTML dashboard exports
images/                         Charts and screenshots (JPEG)
chat/                           Slack channel exports
email/                          Customer and exec email threads
code/                           GitHub contributor analysis
```

It's deliberately what a company would actually hand over on day one: multiple formats, inconsistent naming, mixed languages, stale alongside fresh, noise alongside signal, internal contradictions. The CEO has no structured interview in this sample; CEO context appears in the all-hands transcript, board update, exec chat, and email threads.
