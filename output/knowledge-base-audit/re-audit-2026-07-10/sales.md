# Повторный аудит: Sales / Head of Sales

## Вердикт

Корпус полезен для расследования событий апреля–мая, но на 2026-07-10 не поддерживает current account truth, forecast-grade pipeline или автономные customer-facing ответы.

- Retrospective: 8/10
- Current Sales operations: 3/10
- Customer-facing automation: 2/10

## Новые находки

### Critical — неопределённая семантика pipeline

Weighted pipeline, regional targets, company revenue target, ARR/bookings, FX conversion и stage probabilities не связаны общим словарём (`data/dashboards/sales-pipeline-2026-04-21.html:36-51`; `data/weekly-review-2026-04-21.md:5-20`).

### Critical — active customer и opportunity не различены

Açaí Express использует продукты и получает settlement, но одновременно находится на стадии Proposal. Нет признака new/expansion/renewal и связи opportunity с контрактом и merchant IDs.

### High — pipeline не является latest state

Dashboard от 21 апреля сохраняет даты, которые ранее были изменены в Slack и, по словам продавца, обновлены в HubSpot. Brasil data содержит известные duplicates и может быть завышена или занижена (`data/dashboards/sales-pipeline-2026-04-21.html:29-34`).

### High — lead routing имеет production failures

Правила непонятны продавцам, а 13 апреля routing rules были перепутаны — третий такой инцидент за квартал (`data/chat/sales-floor-april.md:40-56`). Hot inbound может оставаться неназначенным до четырёх часов (`data/interviews/sales/Aisha_Yusof.md:44-46`).

### High — post-close и renewal truth фрагментированы

Enterprise handoff описывается как длинное Slack-сообщение, а CS собирает renewal state из нескольких систем (`data/interviews/sales/Marcus_Lee.md:48-50`; `data/interviews/customer_success/Tom_Holloway.md:48-58`).

### High — attachment provenance не доказана

Customer email ссылается на двухстраничный PDF, а corpus содержит отдельный JPEG с совпадающими числами. Он является сильным corroborating evidence, но не доказанно тем же вложением.

## Приоритеты

1. Запретить автономные customer-facing product/incident answers до появления governed capability registry.
2. Провести CRM migration reconciliation и опубликовать актуальный pipeline со stale-close/no-next-step controls.
3. Создать коммерческий metric dictionary и forecast policy.
4. Построить canonical account graph и event timeline с типом opportunity.
5. Опубликовать governed price cards, discount rules, capability matrix, routing policy и structured AE→CS handoff.

