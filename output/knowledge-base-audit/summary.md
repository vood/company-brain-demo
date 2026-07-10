# Consolidated Knowledge Base Audit

Date: 2026-07-10  
Perspectives: Sales / Head of Sales, Head of Product / Head of Marketing, Head of Engineering

## Executive verdict

HelixPay's corpus is a useful forensic evidence pack, but it is not a safe current source of truth for operational or customer-facing agents.

The limiting problem is not search. It is governance: the corpus does not consistently distinguish source evidence from canonical facts, current state from historical state, or broadly shareable information from restricted information. Most internal operating evidence ends in April or May 2026, while the audit date is 10 July. The July competitive report refreshes external market evidence, not HelixPay's internal state, and warns that internal figures may be stale (`data/competitive-reports/2026-07-10.md:73-97`).

The prior numerical readiness scores have been removed because they had no documented rubric or calculation. A future score should separately assess freshness, completeness, entity integrity, metric semantics, decision traceability, access control, and answer safety.

## Scope and method

Three functional reviewers independently used the existing Sales, Product/Marketing, and Engineering reports as checklists, then revalidated them against the primary repository sources. The review included the orientation and org chart; interviews; chat and email; HTML dashboards; repository analysis; all four supplied images; and both PDFs, including page rendering and PDF metadata.

Important limitation: this audit describes what is verifiable in the supplied corpus. It does not prove that a missing control, document, or process is absent from HelixPay. The orientation note explicitly says that most live Notion, Linear, CRM, finance, and legal systems are not included (`data/overview.md:37-42`).

## What the corpus does well

- It preserves diverse primary evidence across functions, formats, geographies, and English/Portuguese sources.
- Material financial and customer facts can often be triangulated. Q1 revenue, churn, and runway repeat across the financial PDF, WBR, dashboard, and board deck (`data/q1-2026-results.pdf`, pp. 1-2; `data/weekly-review-2026-04-21.md:59-62`; `data/board-deck-q1-2026.pdf`, pp. 3 and 5). Repetition is not sufficient proof of correctness, as the NPS example below shows.
- It intentionally preserves contradictions rather than silently resolving them.
- It exposes known data-quality problems, including CRM duplicates and GitHub identity collisions (`data/dashboards/sales-pipeline-2026-04-21.html:29-34`; `data/code/contributors-analysis-q1-2026.md:89-102`).
- It contains useful quantitative Voice-of-Customer signals: 11 similar escalations, about 280 affected merchants, 408 Brasil SMB NPS responses, and 14 at-risk accounts representing about R$1.1M ARR (`data/email/customer-acai-express-thread.md:7-12,58-62`; `data/interviews/customer_success/Maria_Santos.md:30-44`).

## Critical findings

### 1. Freshness boundary is missing

The corpus contains no verifiable current Q2 actuals, Brasil CRM migration outcome, April 30 Confluence rebaseline, post-board multi-property decision, Tap SG readiness, or current HX-LOY-487 status. Key deadlines passed before this audit:

- Confluence rebaseline: 30 April (`data/weekly-review-2026-04-21.md:35-39`).
- Board decision cycle: 12 May (`data/board-update-2026-04-22.md:29-32`).
- Brasil CRM completion commitment: end of June, with leadership privately expecting mid-July (`data/interviews/leadership/Sofia_Almeida.md:34-36`).

Every answer using these facts must say `as of` and must not present April/May plans as July status.

### 2. No temporal validity, supersession, or milestone semantics

The 15 April all-hands says Confluence is on track for June and that Q3 is not on the table (`data/all-hands-2026-04-15.md:39`). On 21 April, the working plan is late August to mid-September (`data/weekly-review-2026-04-21.md:29-39`). Sara separately says that a September cutover could leave dependent services unfinished until mid-November, which she calls the real GA (`data/interviews/engineering/Sara_Wijaya.md:38-40`).

This is more than a stale-date problem: `GA` itself is undefined. Canonical milestones must distinguish reconciliation zero, write cutover, read cutover, dependent-service completion, regional readiness, and general availability.

### 3. HX-LOY-487 has an unsafe canonical-fact gap

Engineering describes a presentation/classification issue where totals ultimately tie out (`data/interviews/engineering/Ahmad_Rashid.md:30-36`). Product, CS, the customer email, and the supplied reconciliation screenshot describe an overstated Net amount that does not match the bank deposit, including a R$2,140 discrepancy (`data/interviews/product__pos_self_service/beatriz_oliveira.md:30-40`; `data/email/customer-acai-express-thread.md:23-32,58-61`; `data/images/merchant-reconciliation-bug.jpeg`).

The earlier audit incorrectly said there was no workaround or ETA. There is a manual monthly reconciliation process, supported by a script, costing roughly 40 CS hours per month (`data/interviews/product__pos_self_service/beatriz_oliveira.md:38-40`). There is also a conditional ETA: without a separate hotfix, the fix was expected with Confluence GA in late August to mid-September (`data/email/customer-acai-express-thread.md:91-104`). What is missing is an approved specification, a confirmed severity and financial-impact statement, a DRI, a recorded hotfix-versus-Confluence decision, and customer-safe language. Code history also records three attempted February fixes that were reverted (`data/code/contributors-analysis-q1-2026.md:68-78`).

### 4. Entity and metric semantics are unreliable

The corpus requires manual disambiguation of repeated names, product aliases, legal entities, locations, and repository identities. It also lacks stable contracts for revenue, ARR, bookings, pipeline coverage, attach rate, lead, conversion, deal size, and churn.

Two concrete failures illustrate the risk:

- Açaí Express is both an active customer in the escalation thread and a `Proposta` opportunity in the pipeline snapshot; the opportunity type is not identified (`data/email/customer-acai-express-thread.md:18-42`; `data/dashboards/sales-pipeline-2026-04-21.html:71-77`).
- Cosmos signed a competitor in March, remained under contract through 31 May, and was already recorded as Q1 churn. Decision date, contract end, and revenue-effective churn are conflated (`data/email/cosmos-hotels-debrief.md:9-11`; `data/dashboards/april-2026-kpi-dashboard.html:104-111`).

### 5. Aggregate NPS is mathematically incompatible with the published segments

The corpus publishes SEA enterprise 62 (`n=47`), SEA SMB 41 (`n=312`), Brasil enterprise 53 (`n=19`), and Brasil SMB 31 (`n=408`), totaling the stated 786 respondents. The respondent-weighted aggregate is approximately 37.4, not 47. Rounding cannot explain the gap (`data/weekly-review-2026-04-21.md:43-55`; `data/dashboards/april-2026-kpi-dashboard.html:92-101`; `data/q1-2026-results.pdf`, p. 2; `data/board-deck-q1-2026.pdf`, p. 5).

Because the same invalid aggregate is repeated across artifacts, it is likely a shared upstream calculation or definition problem. NPS must be recalculated from raw promoter/passive/detractor counts before it is used in external claims or prioritization.

### 6. Visibility and agent access are not governed

Private exec discussions, board material, customer escalations, financial data, interviews, and open-channel chat sit in one corpus without machine-readable `visibility`, `allowed_roles`, PII/commercial classification, retention, or purpose restrictions. This is a direct leakage risk for sales-prep, support, and executive agents.

Connecting live systems before defining identity, least privilege, audit trails, and secret handling would amplify the risk. The evidence shows Okta only about halfway migrated, Pipedrive provisioning partly manual, and an incomplete SaaS inventory (`data/interviews/it/Jonas_Lim.md:24-40`).

### 7. Provenance and ingestion quality are incomplete

Source metadata must distinguish event date, document-declared date, export date, ingestion date, and artifact-creation date. Examples:

- `q1-2026-results.pdf` declares an issue date of 15 April on page 1, while its PDF metadata reports creation on 17 May.
- Several email/chat weekday labels do not match their ISO calendar dates (`data/email/cosmos-hotels-debrief.md:4,56,72`; `data/chat/sales-floor-april.md:178-185`).
- Three interview files contain an unanswered final question: Ahmad Rashid, Sara Wijaya, and Jonas Lim (`data/interviews/engineering/Ahmad_Rashid.md:62-63`; `data/interviews/engineering/Sara_Wijaya.md:76-80`; `data/interviews/it/Jonas_Lim.md:62-68`).

These issues do not invalidate all content, but they require ingestion validation and confidence flags.

## Functional risks

### Sales

- Brasil pipeline coverage of 1.4x is built from a hybrid CRM view with known duplicates and company-name deduplication (`data/dashboards/sales-pipeline-2026-04-21.html:29-34,48-50`).
- The 80-calls-per-day KPI is acknowledged by the CRO as obsolete, while dialer logging was incomplete; it is unsafe for performance management (`data/interviews/leadership/Sofia_Almeida.md:42-44`; `data/interviews/sales/Kenji_Tanaka.md:40-42`).
- Lead routing can leave hot inbound unassigned for hours, presales technical response has expanded from about a day to as much as a week, and enterprise handoff is mostly a meeting plus Slack message (`data/interviews/sales/Aisha_Yusof.md:44-46`; `data/interviews/sales/Marcus_Lee.md:38-50`).
- Missing multi-property reporting caused the SGD 120K Cosmos churn and threatens the SGD 340K Sundara opportunity (`data/email/cosmos-hotels-debrief.md:9-47`; `data/dashboards/sales-pipeline-2026-04-21.html:61`).

### Product and Marketing

- A basic five-product catalog exists, but there is no governed product/SKU registry with lifecycle, compatibility, commitment, geography, pricing/package, and RACI (`data/overview.md:13-21`).
- Quantitative VoC exists but is fragmented and not linked from evidence to prioritization, decision, release, and notification.
- Marketing evidence is mostly one Brasil interview. Leads +40% YoY, weaker conversion, about 15% smaller deals, and a roughly 3x messaging-test result lack formulas, denominators, time windows, spend, sample size, and statistical confidence (`data/interviews/marketing/Fernanda_Lima.md:26-48`).
- Tap attach is reported as 11% versus a 25% target, but the denominator and whether this means Tap attach or Loyalty-to-Tap attach are unclear (`data/weekly-review-2026-04-21.md:22-28`; `data/all-hands-2026-04-15.md:21-25`).
- The aggregate NPS of 47 is arithmetically incompatible with its four published segment scores and sample sizes and must be recomputed from raw responses.

### Engineering, IT, and reliability

- The Confluence migration may collapse three Brasil merchant models while preserving banking instructions, fee schedules, and routing. This requires explicit data-preservation invariants, not just an ADR (`data/interviews/engineering/Camila_Souza.md:34-40`; `data/interviews/engineering/Sara_Wijaya.md:30-34`).
- The cutover KPI alternates between `records` and `merchants` and does not define denominator, severity, or financial exposure (`data/interviews/leadership/Daniel_Tan.md:26-28`; `data/chat/eng-random-april.md:133-139`).
- Runbooks are stale, ownership differs by source, paging and incident context are unreliable, and key knowledge is concentrated in roughly four or five people (`data/interviews/leadership/Daniel_Tan.md:58-60`; `data/interviews/engineering/Sara_Wijaya.md:64-66`).
- The corpus contains no auditable evidence for PCI DSS, LGPD, SOC 2, ISO, DR/BCP, RTO/RPO, data classification, access review, or control ownership. This is an evidence gap, not proof that HelixPay has no such controls.

## Remediation plan

### First 30 days: stop unsafe answers

1. Create canonical incident and decision records for HX-LOY-487 and multi-property reporting. Include specification, affected entities, ARR exposure, workaround, DRI, options, decision, ETA confidence, approved customer language, and last verification.
2. Revalidate every material fact whose deadline passed after April: Q2 actuals, Confluence milestones, CRM migration, Tap SG, pipeline, at-risk accounts, hiring, and board decisions.
3. Add mandatory fact metadata: `entity_id`, `source`, `source_type`, `owner`, `visibility`, `valid_from`, `valid_to`, `observed_at`, `last_verified`, `supersedes`, and `confidence`.
4. Define answer guardrails: no customer-facing response from contradictory or stale facts; route restricted material by role and purpose.

### Days 31-60: establish canonical objects

5. Create registries for people, accounts, legal entities, locations, products/SKUs/aliases, contracts, opportunities, services, repositories, and metrics.
6. Recalculate NPS from raw response classes, correct downstream artifacts, and define metric contracts with formula, grain, currency, time window, source system, owner, exclusions, and freshness SLA.
7. Implement event timelines and contradiction detection across CRM, ticketing, product, and engineering records.
8. Add ingestion checks for malformed dates, missing interview answers, artifact/document-date differences, duplicate entities, and unresolved identities.

### Days 61-90: connect systems safely

9. After IAM and classification design, connect HubSpot/Pipedrive, Productboard/Linear/Notion, Zendesk/Gainsight/Gong, GitHub/Datadog/PagerDuty, and finance sources.
10. Build governed functional layers: Sales account and forecast briefs; Product truth, roadmap, decision and launch records; VoC and KPI hubs; Engineering service catalog, cutover dossier, incident/reliability hub, and compliance evidence registry.

## Acceptance criteria

The knowledge base is ready for operational use only when:

- every material answer exposes source and `as_of` date;
- conflicting facts are blocked or explicitly surfaced;
- customer/account/product/person resolution is deterministic;
- metric calculations are reproducible;
- stale facts expire or trigger revalidation;
- role-based access is enforced and audited;
- decisions link to evidence, owner, outcome, and superseded state;
- a test suite covers the known failure cases in this corpus.
