# Company Brain demo

A **company brain** turns a company's scattered context — docs, transcripts, dashboards, conversations — into something AI agents can reason over reliably. This repo is a demo of that idea, built on `data/`: a snapshot from a fictional B2B payments company called **HelixPay**.

## What it does

The system ingests the raw dump and exposes a programmatic interface for answering deep questions about the company. The consumer is an AI agent, not a human at a search box.

Design goals:

- **Agent-friendly.** The interface is built for an AI agent to call — CLI, HTTP, MCP, or library.
- **Deep questions, good answers, reasonable time.** The interesting queries don't have single-passage answers. They cut across the dataset; they involve staleness, aliases, hierarchy, contradictions; they need source attribution.
- **Built for a moving target.** New files arrive, old ones get updated, things get re-imported. The architecture treats re-ingestion as a first-class operation, not a rewrite.
- **Live in production** — not a local-only toy.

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
