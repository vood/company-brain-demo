# Повторный аудит: Head of Engineering

## Вердикт

Первый инженерный аудит подтверждён. Дополнительно обнаружены риски в определении GA, canonical merchant model и identity/access governance.

## Новые находки

### Critical — Confluence GA неоднозначен и неактуален

Board deck говорит, что rebaseline доставлен 30 апреля, но самого документа и текущих actuals нет. September может означать schema cutover, тогда как завершение repointing зависимых сервисов уходит к середине ноября (`data/interviews/engineering/Sara_Wijaya.md:38-44`).

### Critical — merchant identity ADR отсутствует

Консолидация per-location merchants в one-ID-per-legal-entity может потерять banking, fee и routing context. Нет invariants, exception model, data-loss analysis, regional sign-off или rollback.

### Critical — HX-LOY-487 требует canonical problem record

Screenshot и customer email подтверждают конкретный +R$2,140 discrepancy, но отсутствуют verified universal semantics, population calculation, evidence provenance, workaround controls, ETA и customer-safe wording.

### High — Git identities имеют security significance

`noise` связывается с бывшим contractor и sporadic activity; `Nikita@local`, recycled-email identities и misattributions не имеют зафиксированного результата расследования (`data/code/contributors-analysis-q1-2026.md:89-102`). Нужны access revocation evidence и verified identity/signing policy.

### High — operational configuration drift подтверждён

Environment-variable rotation ломала smoke test, а PagerDuty primary расходился с on-call calendar (`data/chat/eng-random-april.md:7-20,55-62`).

### High — regional architecture review недостаточен

Ключевые Brasil merchant models обнаружены после начала implementation. Нет обязательного regional/data-domain sign-off для cross-geo designs.

### Medium-high — retirement local systems не имеет parity evidence

Brasil onboarding portal должен быть выведен, но отсутствуют capability inventory, parity checklist, retention plan и rollback owner.

### Medium — onboarding documentation остаётся draft девять месяцев

Это отдельный измеримый сигнал knowledge debt (`data/chat/eng-random-april.md:205-215`).

## Приоритеты

1. Опубликовать current Confluence state с отдельными exit criteria для cutover, GA и migration completion.
2. До cutover утвердить merchant identity ADR с Brasil/Finance/Legal sign-off.
3. Создать canonical HX-LOY-487 problem record и provenance sidecar для evidence.
4. Закрыть Git identity/access, PagerDuty schedule и configuration-rotation gaps.
5. Создать минимальный service/reliability catalog для merchant identity, dual-write, Loyalty/Tap, reporting и onboarding.

