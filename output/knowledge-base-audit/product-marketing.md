# Head of Product and Head of Marketing Audit

Date: 2026-07-10

## Verdict

The corpus supports forensic product analysis, but it does not expose current, governed roadmap, decision, launch, Voice-of-Customer, or metric objects. Most internal evidence is from April/May, so the July competitive report must not be used to imply that internal status is current (`data/competitive-reports/2026-07-10.md:73-97`).

## Strengths

- A basic catalog defines five products, broad purpose, aliases, and some geography (`data/overview.md:13-21`). What is missing is a governed product/SKU truth registry.
- Product ownership is broadly identifiable: Hannah, Vinod, Yong Wei, Beatriz, and Jia Qi have stated scopes (`data/org-chart.md:38-46`). The gap is cross-functional RACI, not total absence of owners.
- VoC includes quantitative evidence, not just anecdotes: ticket count, affected merchants, NPS sample, and at-risk ARR (`data/email/customer-acai-express-thread.md:7-12,58-62`; `data/interviews/customer_success/Maria_Santos.md:30-44`).
- Finance and segmented NPS values repeat across sources, although repetition does not validate the aggregate calculation or causal explanations.

## Critical findings

### No current Product truth state

Productboard, Linear, Notion, and Looker are referenced but absent. The corpus cannot reliably distinguish discovery, target, commitment, shipped state, or superseded state (`data/overview.md:37-42`; `data/interviews/product__pos_self_service/Hannah_Park.md:52-58`). Passed decisions and deadlines after April are not present.

### HX-LOY-487 is unsafe for product or customer communication

Engineering says totals tie out, while Product, CS, the customer, and the supplied screenshot show Net not matching the deposit (`data/interviews/engineering/Ahmad_Rashid.md:30-36`; `data/email/customer-acai-express-thread.md:23-32,58-61`; `data/images/merchant-reconciliation-bug.jpeg`). The workaround and conditional ETA exist, but the accounting definition, severity, owner, final decision, and approved language do not. Three attempted fixes were reverted in February (`data/code/contributors-analysis-q1-2026.md:68-78`).

### Marketing metrics have no contracts

Leads +40% YoY, weaker paid conversion, about 15% smaller average deals, and roughly 3x conversion for discount messaging are self-reported without period, formula, denominator, attribution, spend, sample size, or statistical confidence (`data/interviews/marketing/Fernanda_Lima.md:26-48`). Sofia separately reports revenue per new merchant down 25% YoY, a different metric and baseline (`data/interviews/leadership/Sofia_Almeida.md:26-28`). These figures must not be merged.

### Aggregate NPS does not reconcile

The four published segment scores and sample sizes imply a respondent-weighted aggregate of about 37.4, not the reported 47. The samples sum exactly to 786, so ordinary rounding cannot explain the difference (`data/weekly-review-2026-04-21.md:43-55`; `data/dashboards/april-2026-kpi-dashboard.html:92-101`; `data/q1-2026-results.pdf`, p. 2). Raw promoter/passive/detractor counts are required before NPS can support product prioritization or external claims.

## High findings

### Decisions do not close

Multi-property reporting has moved for three quarters, caused the Cosmos loss, and threatens Sundara. The board deck asks for discussion, but the corpus contains no resulting decision (`data/interviews/product__pos_self_service/Hannah_Park.md:30-36`; `data/email/cosmos-hotels-debrief.md:9-47`; `data/board-deck-q1-2026.pdf`, p. 6). The same failure occurs for the HX-LOY-487 hotfix-versus-Confluence trade-off (`data/email/customer-acai-express-thread.md:91-140`; `data/weekly-review-2026-04-21.md:70-79`).

### VoC is quantified but fragmented

Evidence is distributed across tickets, email, interviews, CRM, NPS, and CSM knowledge. There is no governed link from verbatim/ticket to problem, affected accounts and ARR, prioritization, decision, release, and notification.

### Account, contract, opportunity, and churn semantics conflict

Açaí Express is both an existing customer with an active defect and a `Proposta` opportunity; renewal/upsell is not specified (`data/email/customer-acai-express-thread.md:18-42`; `data/dashboards/sales-pipeline-2026-04-21.html:71-77`). Cosmos signed a competitor in March, remained contracted until 31 May, and was counted in Q1 churn (`data/email/cosmos-hotels-debrief.md:9-11`; `data/dashboards/april-2026-kpi-dashboard.html:104-111`). Separate decision, notice, contract-end, and revenue-effective dates are required.

### Product and launch status is partial, not governed

Tap Brasil launched in Q4 2025, Tap SG was targeted for Q3 2026, and POS Self-Service had roughly 340 active kiosks against a 600 target (`data/overview.md:20-21`; `data/interviews/product__pos_self_service/Vinod_Krishnan.md:26-32`). The actual kiosk source is an absent shared sheet (`data/interviews/product__pos_self_service/Vinod_Krishnan.md:46-54`). Launch briefs, readiness gates, adoption definitions, RACI, and retrospectives are missing from the corpus.

### Metric definitions are ambiguous

The WBR reports Tap attach at 11% versus a 25% target, while other sources discuss Loyalty attachment to Tap. The denominator is not defined (`data/weekly-review-2026-04-21.md:22-28`; `data/all-hands-2026-04-15.md:21-25`). Churn, lead, conversion, deal size, and pipeline coverage have similar ambiguity.

### Product backlog coverage is incomplete

Other evidenced gaps include enterprise SSO/RBAC/exportable audit logs, Brasil localization, Arabic kiosk locale, and a merchant-onboarding document left in draft for nine months (`data/interviews/product__pos_self_service/Hannah_Park.md:30-36`; `data/interviews/product__pos_self_service/beatriz_oliveira.md:46-48`; `data/chat/eng-random-april.md:145-158,205-215`). Commitment state is unknown.

### Competitive intelligence is disconnected

The July report adds useful pricing and ecosystem evidence, but it is the first report, has no visible operating cadence or battlecard owner, and could not resolve TotalPay confidently (`data/competitive-reports/2026-07-10.md:39-56,95-97`).

## Priority actions

1. Create a versioned Product Truth Registry: product ID, aliases, SKU/package, compatibility, geo, lifecycle, DRI/RACI, commitment state, source, and `as_of`.
2. Create decision records for HX-LOY-487 and multi-property reporting.
3. Recompute NPS from raw responses and define metric contracts for NPS, lead, MQL/SQL, demo-to-paid, Tap/Loyalty attach, deal size, churn, and experiments.
4. Build an account-contract-opportunity model and resolve Açaí Express immediately.
5. Build a VoC evidence graph linked to accounts, ARR, decisions, releases, and notifications.
6. Add launch objects for Tap Brasil, Tap SG, and POS Self-Service.
7. Expand Marketing evidence with SEA coverage and source-system exports from ads, funnel, spend, and experiment systems.
8. Separate primary internal state from derived external competitive research and apply freshness SLAs to both.
