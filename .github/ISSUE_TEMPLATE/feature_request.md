---
name: Feature request
about: Suggest an improvement for the framework or the agent behaviour.
title: '[feat] '
labels: enhancement
---

## Проблема / мотивация

Какую боль закрывает запрос? Где фреймворк мешает или чего не хватает.

## Предлагаемое решение

Опишите поведение, команду, слой или скилл, который нужен.

## Затрагиваемые слои (отметьте нужное)

- [ ] policies/ (поведение агента)
- [ ] rules/ · standards/ · workflows/
- [ ] skills/ (каталог)
- [ ] triggers/ (маршрутизация)
- [ ] scripts/ / CI (`scripts/*.js`, `.github/workflows`)
- [ ] documentation (README/USAGE/docs)

## Критерии готовности (что докажет, что запрос закрыт)

- [ ] поведение описано и анкорировано (CONTRACT/триггер)
- [ ] покрыто eval/тестом, где применимо
- [ ] `npm run validate` + `npm test` зелёные
