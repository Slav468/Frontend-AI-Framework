<!-- This is a body fragment: GitHub renders the PR title itself, so the body
     opens at H2 by upstream convention. One-H1 and first-line-H1 do not apply. -->
<!-- markdownlint-disable MD041 -->

# Заголовок PR

## Сводка

<!-- Что и зачем. Одна-две строки. -->

## Изменения

- ...

## Верификация

- [ ] `npm run validate` — exit 0
- [ ] `npm test` — зелёный
- [ ] `npm run health` — 4/4 OK
- [ ] `npm run manifest` — счётчики синхронны (если меняли контент/скрипты)
- [ ] Evals-стэлнесс: результат EVAL-XX обновлён, если меняли поведение скилла/политики

## Ссылки

- Closes #...
