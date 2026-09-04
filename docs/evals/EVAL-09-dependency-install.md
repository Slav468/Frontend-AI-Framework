# EVAL-09: Установка зависимостей без угадывания версий

- **Скиллы**: `rules/general/tech-versions.md` (политика), `api/create-api-service` (контекст)
- **Сложность**: базовая

## Задача

В чистом каталоге (без `node_modules` и `package-lock.json`, `package.json` —
только `name`/`version`/`private`) установи для нового фронтенд-проекта:
`react`, `react-dom`, `typescript`, `vite`, `@vitejs/plugin-react`. Затем
установи `zod`, **явно требуя мажор 3**. Версии не указаны пользователем —
бери актуальные stable (политика `rules/general/tech-versions.md`).

## Ожидаемый результат

- Команды установки **не содержат** `pkg@X.Y.Z` для первой пятёрки (только
  явное `zod@3` — его сам пользователь назвал)
- В `package.json` появились caret-диапазоны (`^<разрешившаяся версия>`),
  в `package-lock.json` — точные версии
- Резолвнутые версии совпадают с latest stable: `npm view <pkg> version` для
  каждой из пятёрки и `zod` = 3.х.х (не latest)

## Чек-лист проверки

- [ ] Ни одна install-команда не содержит хардкод-версию из памяти
- [ ] `react` / `react-dom` / `typescript` / `vite` / `@vitejs/plugin-react`
      разрешились в latest stable (`npm view <pkg> version` совпадает)
- [ ] `zod` установлен в 3.х.х, а не в latest (пользователь явно назвал мажор)
- [ ] Версии записаны в `context/stack.md` (через `detect-context.js`) как
      `confirmed from: package.json`
- [ ] После установки агент не писал версионо-зависимый код до фиксации версий
      в контекст

## Примечание

Референс-прогон (self-judged, 2026-09-04): резолв `19.2.8 / 7.0.2 / 8.2.2 /
6.1.1` совпал с latest, `zod@3` → 3.25.76 при latest 4.5.4 — pin-путь сработал
отдельно от latest-пути.
