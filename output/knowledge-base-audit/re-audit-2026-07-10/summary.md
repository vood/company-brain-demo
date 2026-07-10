# Повторный аудит базы знаний HelixPay

Дата: 2026-07-10  
Роли: Sales / Head of Sales, Head of Product / Head of Marketing, Head of Engineering

## Итог

Первый аудит в целом подтверждён: корпус силён как evidence archive, но не готов быть актуальным operational source of truth. Повторный проход снизил оценку текущего использования в Sales и обнаружил новые критические дефекты KPI и engineering governance.

| Область | Оценка готовности |
|---|---:|
| Ретроспективный анализ | 8/10 |
| Текущие Sales operations | 3/10 |
| Product knowledge | 3/10 |
| Marketing knowledge | 2/10 |
| Engineering operational knowledge | 2/5 |
| Customer-facing automation | 2/10 |

Оценки являются экспертной эвристикой, а не измеренным KPI.

## Новые критические находки

### 1. Aggregate NPS 47 математически несовместим с опубликованными сегментами

Опубликованы следующие значения:

| Сегмент | NPS | n |
|---|---:|---:|
| SEA enterprise | 62 | 47 |
| SEA SMB | 41 | 312 |
| Brasil enterprise | 53 | 19 |
| Brasil SMB | 31 | 408 |

Размеры сегментов суммируются до заявленных 786 респондентов. Взвешенный aggregate равен:

`(62×47 + 41×312 + 53×19 + 31×408) / 786 = 37.355`

Он не может равняться 47 даже с учётом округления сегментных NPS. Ошибка повторяется в WBR, KPI dashboard, Q1 results, board deck и изображении (`data/weekly-review-2026-04-21.md:43-55`; `data/dashboards/april-2026-kpi-dashboard.html:92-101`; `data/q1-2026-results.pdf`, p.2; `data/board-deck-q1-2026.pdf`, p.5).

До пересчёта из raw promoter/passive/detractor responses NPS нельзя использовать для внешних заявлений, приоритизации или автоматических решений.

### 2. Confluence GA не имеет единого определения

WBR и board deck называют end-Q3 платформенным GA. Sara отделяет September cutover от repointing POS, Loyalty, reporting и onboarding и называет mid-November настоящим GA (`data/weekly-review-2026-04-21.md:29-39`; `data/interviews/engineering/Sara_Wijaya.md:38-44`).

В базе смешаны по меньшей мере три события:

1. schema reconciliation/cutover;
2. platform GA;
3. завершение миграции зависимых сервисов.

Без exit criteria любой ответ о сроке Confluence двусмыслен.

### 3. Canonical merchant model несёт риск потери бизнес-контекста

Модель `one merchant_id per legal entity` выбрана по SEA-подходу, тогда как Brasil использует per-location banking instructions, fee schedules и routing. Нет ADR, invariants, exception policy, Finance/Legal/Brasil sign-off, data-loss analysis или rollback criteria (`data/interviews/engineering/Camila_Souza.md:34-48`; `data/interviews/engineering/Sara_Wijaya.md:30-48`).

### 4. Текущий pipeline смешивает несовместимые или неопределённые метрики

Dashboard показывает SGD 18.5M weighted pipeline и coverage против региональных targets 4.2M + 5.4M, тогда как WBR называет company revenue target SGD 17M. Не определены ARR против recognized revenue, FX rate/date, stage weights и coverage formula (`data/dashboards/sales-pipeline-2026-04-21.html:36-51`; `data/weekly-review-2026-04-21.md:5-20`).

### 5. Account lifecycle не нормализован

Açaí Express одновременно является действующим merchant с депозитами, Loyalty и manual reconciliation и opportunity на стадии Proposal. Возможно, это expansion, но deal type отсутствует (`data/email/customer-acai-express-thread.md:23-42`; `data/dashboards/sales-pipeline-2026-04-21.html:72-77`).

## Уточнённый вывод по HX-LOY-487

`data/images/merchant-reconciliation-bug.jpeg` показывает конкретный app-vs-bank delta +R$2,140 и double-counted Loyalty redemption. Клиентское письмо независимо подтверждает ту же сумму (`data/email/customer-acai-express-thread.md:23-32`). Это делает версию «только неверная колонка, totals tie out» значительно менее убедительной.

Однако email ссылается на двухстраничный PDF `reconciliacao-marco-2026.pdf`, а corpus содержит отдельный JPEG без manifest, hash или sidecar provenance. Скриншот подтверждает конкретное отображаемое расхождение, но не доказывает универсальность механизма для всех ~280 merchants или фактическую потерю средств.

## Измеримый governance gap

- Всего файлов в `data/`: 45.
- Файлов с явно указанным owner/author: 4.
- Файлов с формальными visibility/access metadata: 0.
- Файлов с `last_verified`, `valid_from`, `valid_to` или `supersedes`: 0.
- После board deck от 12 мая нет нового внутреннего decision/status artifact; июльский файл — внешний competitive report, который сам предупреждает об устаревшем внутреннем контексте (`data/competitive-reports/2026-07-10.md:95-97`).

## Что в первом аудите было сформулировано слишком сильно

- Отсутствие security/compliance evidence в corpus не доказывает отсутствие контролей в HelixPay.
- Productboard, price cards, battlecards или marketing measurement могут существовать вне dump; доказано их отсутствие и непроверяемость только в этом корпусе.
- Multi-property хорошо подтверждён как ключевой SEA enterprise blocker, но не количественно доказан как главный blocker для всех географий и сегментов.
- September нельзя называть GA без уточнения exit criterion.

## Приоритеты

1. Пересчитать NPS из raw responses и исправить все downstream artifacts.
2. Опубликовать current-state Confluence brief с отдельными определениями cutover, platform GA и migration completion.
3. Создать canonical problem record для HX-LOY-487 с подтверждённой семантикой, provenance evidence и approved customer wording.
4. Утвердить ADR по merchant identity с Brasil/Finance/Legal sign-off, invariants, exceptions и rollback.
5. Провести CRM reconciliation и создать account graph: legal entity → locations → merchant IDs → contracts → products → opportunities → tickets/renewals.
6. Ввести metric dictionary для revenue, ARR, weighted pipeline, coverage, attach, active kiosk, conversion и NPS.
7. Добавить обязательные metadata: owner, visibility, source snapshot, validity, supersession, confidence и review SLA.

