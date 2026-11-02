# /onboard

Интерактивное интервью для нового проекта: задаёт вопросы о стеке, которые
автодетектор не может выяснить из кода, и заполняет `context/stack.md` тегами
`confirmed from: user (<дата>)`, а затем запускает автодетектор для всего, что
можно доказать кодом.

## When to use

- Новый проект (greenfield или existing) — правильнее `/init-context` для
  полного контекста; `/onboard` — быстрый путь, когда нужен только стек.
- Когда в `context/stack.md` остались поля `needs human`, а пользователь на
  связи и готов ответить на 5-7 вопросов одним заходом.

## Behavior

1. Выполните:

    ```bash
    node <framework>/scripts/onboard.js <project-root>
    ```

    (или из фреймворка: `npm run onboard -- <project-root>`).

2. Скрипт задаёт вопросы по: фреймворку, языку, стилизации, состоянию,
   тестированию и пакетному менеджеру. Пропущенный ответ (Enter) оставляет
   поле `needs human`.
3. Ответы записываются в `context/stack.md` как `confirmed from: user (<дата>)` — только
   в строки с маркером достоверности; человеческие правки не перезаписываются.
4. Затем скрипт запускает `detect-context.js --deep` против корня проекта:
   он дополняет факты, доказуемые кодом (`package.json`, `tsconfig.json`,
   lockfile, lint-конфиги) и добавляет idempotent-секции в
   `context/folder-structure.md` и `context/conventions.md`.
5. Итог печатается — это и есть заполненный `context/stack.md`.

## Rules

- Никогда не выдумывать факты: поле остаётся `needs human`, если пользователь
  не назвал значение (`policies/context/context-truthfulness.md`).
- Спрашивать только важное, одним батчем, допрос исключён
  (`policies/context/clarify-policy.md`).

## Resources

- Скрипт: `scripts/onboard.js`
- Детектор: `scripts/detect-context.js` (`--deep`)
- Шаблон: `context/stack.md`

## Done-when

- [ ] `context/stack.md` создан или обновлён; каждый ответ пользователя помечен
      `confirmed from: user (<дата>)`
- [ ] Поля без ответа остались `needs human`, ничего не выдумано
- [ ] `detect-context.js --deep` отработал, факты из кода дополнены
