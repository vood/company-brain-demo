---
type: Project
title: HX-LOY-487 Tap + Loyalty reconciliation bug
okf_id: 'project:hx-loy-487-tap-loyalty-reconciliation-bug'
description: >-
  impact: ~280 Brazil merchants see overstated Net totals when Tap and Loyalty
  are both enabled
aliases:
  - HX-LOY-487
  - Tap-Loyalty bug
  - Tap + Loyalty reconciliation defect
tags:
  - project
  - brazil
timestamp: '2026-04-16T00:00:00Z'
---

# HX-LOY-487 Tap + Loyalty reconciliation bug

# Current
- **impact**: ~280 Brazil merchants see overstated Net totals when Tap and Loyalty are both enabled _(as of 2026-04-15)_ — _IndividualAccount_, [data/email/customer-acai-express-thread.md:L56-L68](../../data/email/customer-acai-express-thread.md#L56-L68)
- **root cause**: Loyalty references merchants differently in legacy Brazil schema versus the unified schema _(as of 2026-04-15)_ — _IndividualAccount_, [data/email/customer-acai-express-thread.md:L73-L85](../../data/email/customer-acai-express-thread.md#L73-L85)
- **schedule tradeoff**: Freeing Camila for a two-week hotfix pushes schema migration by about three weeks _(as of 2026-04-15)_ — _IndividualAccount_, [data/email/customer-acai-express-thread.md:L91-L105](../../data/email/customer-acai-express-thread.md#L91-L105)
- **customer risk**: If held until Confluence GA, likely loses 2-3 of 14 at-risk Brazil accounts _(as of 2026-04-16)_ — _IndividualAccount_, [data/email/customer-acai-express-thread.md:L120-L124](../../data/email/customer-acai-express-thread.md#L120-L124)

# Metrics
- **affected merchants** — 2026-04: 280 count — [data/email/customer-acai-express-thread.md:L56-L68](../../data/email/customer-acai-express-thread.md#L56-L68)

# Citations
1. [data/email/customer-acai-express-thread.md:L120-L124](../../data/email/customer-acai-express-thread.md#L120-L124)
2. [data/email/customer-acai-express-thread.md:L56-L68](../../data/email/customer-acai-express-thread.md#L56-L68)
3. [data/email/customer-acai-express-thread.md:L73-L85](../../data/email/customer-acai-express-thread.md#L73-L85)
4. [data/email/customer-acai-express-thread.md:L91-L105](../../data/email/customer-acai-express-thread.md#L91-L105)
5. [data/interviews/product__pos_self_service/Hannah_Park.md:L38-L45](../../data/interviews/product__pos_self_service/Hannah_Park.md#L38-L45)
