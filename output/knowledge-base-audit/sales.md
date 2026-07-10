# Sales and Head of Sales Audit

Date: 2026-07-10

## Verdict

The corpus is a strong diagnostic archive but not a reliable current sales workspace. The latest detailed pipeline snapshot is 21 April; the 12 May board deck contains proposals and asks, not proof of final Q2 decisions or CRM completion (`data/board-deck-q1-2026.pdf`, p. 6). July external research does not refresh internal deal state.

## Strengths

- Interviews cover forecasting, activity, routing, CRM migration, presales, handoff, and outbound workflows.
- The pipeline snapshot has account, owner, amount, close date, and health, and clearly discloses Brasil data-quality limitations.
- Cosmos is a well-supported loss case connecting requirement, churn, pipeline risk, and product decision status.
- Regional differences and Brasil pricing/lead-quality pressure are represented.

## Critical findings

### Stale and conflicting deal state

The 21 April dashboard already conflicts with event-level updates. Northwind shows a 12 May close date even though Marcus moved it to 26 May; Boteco do Pedro shows 12 May even though Sales said it would close by end-April (`data/dashboards/sales-pipeline-2026-04-21.html:58,82`; `data/chat/sales-floor-april.md:25-29,157-167`). A static dashboard cannot be treated as the deal ledger.

### Brasil forecast is not reproducible

The dashboard combines HubSpot SEA and Pipedrive Brasil, acknowledges duplicates, and deduplicates only by company-name match, which may overstate or understate results (`data/dashboards/sales-pipeline-2026-04-21.html:29-34`). The 1.4x Brasil coverage figure is therefore not reliable without reconciliation (`data/dashboards/sales-pipeline-2026-04-21.html:48-50`). João reports only about 30% of duplicate cleanup complete (`data/interviews/sales/joao_pereira.md:40-50`).

The same dashboard reports weighted pipeline and regional coverage without defining stage weights, ARR versus recognized revenue, FX assumptions, or how the regional targets relate to the SGD 17M company revenue target (`data/dashboards/sales-pipeline-2026-04-21.html:36-51`; `data/weekly-review-2026-04-21.md:5-20`).

### Product truth is unsafe for selling

HX-LOY-487 has incompatible financial explanations across Engineering and customer-facing evidence (`data/interviews/engineering/Ahmad_Rashid.md:30-36`; `data/email/customer-acai-express-thread.md:23-32,58-61`). POS and POS Self-Service naming already caused misclassified opportunities and customers expecting a kiosk after buying POS (`data/interviews/product__pos_self_service/Vinod_Krishnan.md:30-44`). Sales needs approved capability and known-issue records.

### Outbound KPI and activity data are invalid

The CRO says the 80-calls-per-day target is obsolete and should have changed six months earlier (`data/interviews/leadership/Sofia_Almeida.md:42-44`). Kenji reports that the dialer failed to log activity for several weeks (`data/interviews/sales/Kenji_Tanaka.md:40-42`). The KPI is both behaviorally misaligned and measured from incomplete data; it must not drive performance action.

## High findings

### Account history is fragmented

CRM migration lost notes, Brasil cleanup merges years of history manually, and the corpus lacks canonical account records joining stakeholder, champion, decision process, last touch, next step, contract, renewal, ticket, implementation, usage, and save-plan state (`data/interviews/sales/Aisha_Yusof.md:40-46`; `data/interviews/sales/joao_pereira.md:44-50`).

### Lead routing leaks revenue

Routing shifted Priya's demos to Kenji and had failed repeatedly that quarter; Priya cannot explain the full rules, and Aisha says hot inbound can remain unassigned for four hours (`data/chat/sales-floor-april.md:40-56`; `data/interviews/sales/Priya_Sharma.md:34-36`; `data/interviews/sales/Aisha_Yusof.md:44-46`). Routing needs a versioned policy, owner, change log, explainability, and unassigned-lead alerts.

### Presales support and closed-won handoff are not governed

Marcus can answer about 60% of technical questions; Product/Engineering response expanded from about 24 hours to as much as a week or no response. Enterprise handoff is mostly a meeting and a long Slack message (`data/interviews/sales/Marcus_Lee.md:38-50`). This creates momentum, expectation, implementation, and churn risk.

### Multi-property is an active revenue blocker

Cosmos churned SGD 120K ARR, its renewal would have been SGD 165K, Sundara is a SGD 340K opportunity, and Pacific QSR has a similar requirement (`data/email/cosmos-hotels-debrief.md:9-47`). This requires an explicit segment strategy and decision, not only a win/loss note.

### Lead quantity masks quality and capacity waste

Brasil leads rose 40% YoY, but paid conversion weakened and average deal size fell about 15% versus Q4. Discount messaging converted roughly 3x better than feature messaging, without sufficient experiment metadata (`data/interviews/marketing/Fernanda_Lima.md:26-48`). Forecast and acquisition reviews need ICP, conversion, unit economics, and source definitions.

### Sales roster and territory truth are incomplete

The org chart lists four direct Brasil sales contributors under Maria, while Maria describes a 12-rep team across three cities. The chart itself says it misses the 18 April SDR reorg (`data/org-chart.md:61-69,119-123`; `data/interviews/sales/maria-silva.md:20-26`). Territory, capacity, and routing ownership cannot be inferred safely.

### Renewal and save-plan context is not integrated

The corpus records SGD 340K Q1 enterprise churn and 14 Brasil accounts representing about R$1.1M ARR at risk; leadership expected 2-3 losses without a defect fix (`data/weekly-review-2026-04-21.md:59-62`; `data/email/customer-acai-express-thread.md:118-124`). Sales operating records must join opportunities with renewals and CS health.

## Missing governed enablement

The corpus does not provide verifiable current price cards, discount floors/approval matrix, SKU/package definitions, maintained battlecards, stage/exit criteria, commit/best-case rules, structured objection handling, or normalized win/loss taxonomy.

## Priority actions

1. Add a freshness boundary and revalidate Q2 actuals, Brasil CRM cutover, active pipeline, renewals, and passed close dates.
2. Create canonical account/legal-entity/location, contract, opportunity, product/SKU, sales-roster, and territory records.
3. Build an event-level forecast object with stage, probability version, next step/date, close-date history, customer touch, owner, amount/currency/metric, rationale, source, and confidence.
4. Add reconciliation checks for CRM/event conflicts, duplicates, stale stages, missing owners/next steps, and metric/currency mismatches.
5. Publish capability records for HX-LOY-487 and multi-property with affected accounts/ARR, owner, workaround, decision, ETA confidence, and approved language.
6. Replace dial volume with qualified conversations, meetings, opportunity creation, conversion, and revenue; repair activity logging before using it for performance decisions.
7. Govern routing, presales escalation SLAs, and structured closed-won handoff.
8. Apply role-based visibility, PII/commercial classification, and audit trails to any cross-system sales brief.
