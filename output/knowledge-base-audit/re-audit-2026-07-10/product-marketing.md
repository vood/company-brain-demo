# Повторный аудит: Head of Product / Head of Marketing

## Вердикт

Первый аудит подтверждён, но KPI readiness оказалась хуже первоначальной оценки.

- Product knowledge: 3/10
- Marketing knowledge: 2/10
- KPI readiness for automated decisions: 2/10

## Новые находки

### Critical — aggregate NPS ошибочен или использует неописанную методологию

Сегментные `n` суммируются до 786, но их взвешенный NPS равен 37.355, а не 47. Ошибка повторяется во всех производных материалах. Требуются raw respondent classifications, формула, exclusions, response window и corrected exports.

### Critical — отсутствуют результаты контрольных дат

Нет результата Confluence rebaseline, NPS framing decision, Tap attach hypothesis test, board decision по multi-property, Brasil CRM completion, Tap SG readiness и HX-LOY-487 hotfix decision (`data/weekly-review-2026-04-21.md:70-79`).

### High — end-to-end marketing attribution недоказуема

Brasil marketing использует HubSpot для landing/email, но sales pipeline оставался в duplicate-prone Pipedrive. Claims о lead quality, demo-to-paid и campaign conversion нельзя надёжно связать с revenue без identity resolution.

### High — KPI semantics отсутствуют

Не определены lead, paid conversion, Tap attach denominator, active kiosk, product mix period, segment assignment и launch state.

### High — experiment provenance отсутствует

Утверждение о 3× conversion discount messaging не содержит sample, period, traffic allocation, variant history, primary metric или confidence (`data/interviews/marketing/Fernanda_Lima.md:42-48`).

### High — launch semantics не имеют acceptance gates

Tap Brasil называется clean launch, хотя через несколько недель появился финансово-чувствительный reconciliation defect. Нет distinction между limited rollout, available, commercially ready и GA.

### Medium — research coverage смещён

Регулярные customer interviews Fernanda часто отменяются, а Vinod общается в основном с уже установленными kiosk merchants. Не представлены lost prospects, non-converters и churned accounts.

### Medium — benchmark provenance отсутствует

NPS image и all-hands используют fintech benchmark около 40 без источника (`data/images/nps-by-segment-q1-2026.jpeg`; `data/all-hands-2026-04-15.md:27-31`).

## Приоритеты

1. Пересчитать NPS и исправить downstream materials.
2. Создать current Product Decision Register для HX-LOY-487, multi-property, Tap SG и POS family positioning.
3. Построить KPI dictionary и lineage.
4. Закрыть Ads/Webflow/HubSpot/Pipedrive-to-revenue attribution gap.
5. Ввести launch acceptance gates, retrospectives и governed research repository.

