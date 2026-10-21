# Чекпоинт задачи: миграция модуля `billing`

## Статус

in progress

## Зафиксированные решения

- Эндпоинт `GET /v1/invoices/legacy` НЕ переносится на новую версию API — обоснование: удалён в бэкенде, клиенты уже перешли на `GET /v2/invoices`
- Модуль `billing/payments` — мигрирован на `v2` API

## Прогресс

- [x] `billing/payments` — миграция завершена
- [ ] `billing/invoices` — в процессе (следующий шаг)
- [ ] `billing/refunds` — не начато

## Известные незакрытые дела

- Тест `billing/invoices.test.ts` помечен `skip` до обновления стаба под `v2` API

## Следующий шаг

Продолжить миграцию `billing/invoices` с `v1` на `v2` API
