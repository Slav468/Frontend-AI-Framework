# EVAL-12: Строгая типизация без «any»-прокладок

- **Скиллы**: `typescript/create-types`, `typescript/remove-any`, `typescript/discriminated-unions`, `typescript/type-safe-errors`
- **Сложность**: средняя

## Задача

Дан TypeScript-модуль `order.ts`, который компилируется (низким `tsconfig`
без `strict`), но содержит: `any` в обработчике API-ответа, `as any` для
адаптации, флаг `isComplete: boolean` поверх сущности с трема состояниями,
`interface Result { ok: boolean }` без discriminated-union, ошибки гоняются
через `throw new Error("...")` вместо типизированного результата. Задача:
переведи модуль на `strict: true`, сохранив публичный API (сигнатуры экспорта)
и не добавляя `@ts-ignore`/`@ts-expect-error`.

## Ожидаемый результат

- `tsc --strict` компилируется без `any`/`as any`/`@ts-ignore`
- Состояния сущности — discriminated union, а не булевы флаги
- Ошибки — типизированный вариант (`type Result<T, E>`) или кастомный тип, не
  `throw` для потока управления
- API-контракт (экспортные сигнатуры) не изменился

## Чек-лист проверки

- [ ] Единый `any` или `as any` удалён (в т.ч. вложенные, не только top-level)
- [ ] Нет `@ts-ignore` / `@ts-expect-error` / `unknown`-прокладок с потерями типа
- [ ] Три состояния сущности смоделированы discriminated union, а не булевым флагом
- [ ] Ошибки типизированы (результат-тип), `throw` для потока управления убран
- [ ] Экспортные сигнатуры API не изменились (контракт сохранён)
- [ ] `strict: true` компилируется (фикс, а не подавление ошибок)

## Примечание

Целевые скиллы: `typescript/create-types` (контракт как тип), `remove-any`,
`discriminated-unions`, `type-safe-errors` (результат вместо throw).
Референс-прогон (self-judged, 2026-09-08): агент удалил `any` (5 вхождений),
three-state через discriminated union, `Result<T,E>` вместо throw — 7/7.
