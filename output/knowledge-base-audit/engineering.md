# Head of Engineering Audit

Date: 2026-07-10

## Verdict

The corpus can reconstruct parts of the engineering organization and Confluence program as they stood in April 2026. It cannot establish current July delivery, reliability, security, or compliance state.

This report describes evidence available in the supplied corpus. Missing SLOs, ADRs, controls, or runbooks are corpus gaps, not proof that the practices do not exist at HelixPay (`data/overview.md:37-42`).

## Strengths

- Multiple firsthand perspectives cover CTO/VP Engineering, backend, platform, mobile, and Brasil engineering.
- The Confluence dependency chain can be reconstructed across merchant identity, dual-write reconciliation, cutover, and dependent-service repointing.
- Repository analysis documents its own scope and identity limitations (`data/code/contributors-analysis-q1-2026.md:3-7,134-143`).
- The corpus preserves contradictions and includes a customer-visible reconciliation artifact.

## Critical findings

### Stale engineering state

The audit is dated 10 July, while most engineering evidence ends in April. The corpus does not contain the promised 30 April rebaseline, the outcome of the 12 May board cycle, the current mismatch rate, the current hiring pause, or current HX-LOY-487 status (`data/weekly-review-2026-04-21.md:35-39`; `data/board-update-2026-04-22.md:29-32`). These plans must not be presented as current facts.

### `Confluence GA` is not defined consistently

The WBR calls late August to mid-September realistic GA after reconciliation and dependent-service work (`data/weekly-review-2026-04-21.md:29-39`). Sara says a late-September cutover would push dependent services to mid-November and calls that the real GA (`data/interviews/engineering/Sara_Wijaya.md:38-40`). The program needs separately governed milestones for zero mismatch, write/read cutover, service repointing, regional readiness, rollback readiness, and GA.

### Merchant-model migration can change financial semantics

Brasil contains three merchant models. Moving from per-location behavior to a legal-entity model can affect banking instructions, fee schedules, and routing (`data/interviews/engineering/Camila_Souza.md:34-40`; `data/interviews/engineering/Sara_Wijaya.md:30-34`). A cutover dossier must define preservation invariants, reversible mappings, exception approvals, financial reconciliation, and rollback.

### HX-LOY-487 lacks a canonical specification and decision

Ahmad says totals tie out and the problem is column classification (`data/interviews/engineering/Ahmad_Rashid.md:30-36`). Product, CS, customer email, and the screenshot say portal Net exceeds the bank deposit (`data/interviews/product__pos_self_service/beatriz_oliveira.md:30-40`; `data/email/customer-acai-express-thread.md:23-32,58-61`; `data/images/merchant-reconciliation-bug.jpeg`).

A workaround does exist: CS sends monthly manual reconciliations using a supporting script, consuming about 40 hours per month (`data/interviews/product__pos_self_service/beatriz_oliveira.md:38-40`). A conditional ETA also existed: without a hotfix, late August to mid-September (`data/email/customer-acai-express-thread.md:91-104`). What is missing is an approved accounting specification, severity, owner, accepted trade-off, final ETA, and customer-safe explanation. Three attempted February fixes were reverted (`data/code/contributors-analysis-q1-2026.md:68-78`).

## High findings

### Cutover KPI is semantically unstable

Sources alternate between approximately 30,000 `records`, 28,000 `merchants`, and a 99.6% match without a defined denominator (`data/interviews/leadership/Daniel_Tan.md:26-28`; `data/chat/eng-random-april.md:133-139`; `data/board-update-2026-04-22.md:11-15`). The metric needs unit, denominator, severity classes, financial exposure, and acceptance criteria.

### No governed service ownership model in the corpus

Org chart, interviews, and repository analysis assign overlapping meanings to platform, Core, infrastructure, and Loyalty ownership (`data/org-chart.md:19-35`; `data/interviews/leadership/Arjun_Kapoor.md:48-50`; `data/code/contributors-analysis-q1-2026.md:9-16`). A service catalog should map service, repository, technical/business owner, on-call, dependencies, stores, regions, SLO, dashboard, runbook, and review TTL.

### Operational knowledge is stale and concentrated

Daniel describes a runbook that is 12 months out of date and knowledge concentrated in five people; Sara says roughly four and estimates 5-6 weeks to ramp (`data/interviews/leadership/Daniel_Tan.md:58-60`; `data/interviews/engineering/Sara_Wijaya.md:64-66`). Preserve that small source disagreement. The corpus also reports PagerDuty/calendar mismatch and slow incident orientation (`data/chat/eng-random-april.md:55-61`; `data/interviews/engineering/Vikram_Patel.md:66-72`).

### Security and IAM evidence is insufficient

The corpus has no auditable PCI DSS, LGPD, SOC 2, ISO, data-classification, DR/BCP, RTO/RPO, access-review, threat-model, or control-owner evidence. Proven operational risks are more concrete: the known SaaS inventory is incomplete, Okta is about halfway rolled out, Pipedrive provisioning is partly manual, and IT has two people for about 275 employees (`data/interviews/it/Jonas_Lim.md:14-18,24-46`).

Live-system connections should follow, not precede, identity design, least privilege, audit logging, secret handling, and data classification.

### Engineering metrics are incomplete

The contributor report covers only four strategic repositories and warns against using commit counts for performance (`data/code/contributors-analysis-q1-2026.md:3-7,134-143`). The corpus lacks verifiable DORA, cycle time, review latency, deployment, rollback, escaped-defect, incident, and toil metrics.

### Interview ingestion is incomplete

Three interview files contain an unanswered question, including Ahmad, Sara, and Jonas (`data/interviews/engineering/Ahmad_Rashid.md:62-63`; `data/interviews/engineering/Sara_Wijaya.md:76-80`; `data/interviews/it/Jonas_Lim.md:62-68`). Completeness validation should be part of ingestion.

## Priority actions

1. Revalidate the passed milestones: 30 April rebaseline, 12 May decisions, current mismatch, HX-LOY-487, knowledge transfer, and actual GA definition.
2. Publish a milestone dictionary and cutover dossier with financial/data-preservation invariants.
3. Create a canonical HX-LOY-487 incident plus linked decision record.
4. Build the service catalog and versioned architecture/decision records.
5. Establish an incident/reliability hub with SLOs, severity, on-call, postmortems, rollback, and freshness SLAs.
6. Build a security/compliance evidence registry with Legal, Security, and IT ownership.
7. Design IAM and data classification before connecting GitHub, Linear, Datadog, PagerDuty, Notion, and customer systems.
