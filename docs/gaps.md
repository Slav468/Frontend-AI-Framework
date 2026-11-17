# Gap Log

Случаи, когда агент не смог выполнить задачу из-за отсутствия или слабости
скилла, правила или workflow, фиксируются здесь через `npm run report-gap`.
Это вход для улучшения фреймворка: каждая запись — кандидат на новый скилл,
поправку правила или новый триггер.

## Формат записи

```md
## GAP-<YYYYMMDD>-<n> — <краткое описание задачи>

- **Missing**: <чего не хватало: скилл/правило/workflow>
- **Context**: <контекст проекта и задачи>
- **Expected**: <что агент должен был сделать>
- **Status**: open | resolved
- **Reported**: <YYYYMMDD>
```

## Записи

_(пусто — первые записи появятся после выполнения задач, где агент
споткнулся из-за пробела в фреймворке.)_

## GAP-20260901-001 — 162 skills in Cline UI — hard to find the right one, no core/extended separation

- **Missing**: tier-system: no tier field in frontmatter, export-to-cline has no --tier filter
- **Context**: global Cline install shows every skill equally
- **Expected**: user sees ~40-50 core skills, extended only per-project
- **Status**: resolved
- **Reported**: 20260901

## GAP-20260901-002 — Skills without description silently disappeared from Cline export

- **Missing**: export-to-cline.js: no warning when a skill lacks description
- **Context**: 36 of 162 skills were invisible in UI
- **Expected**: export warns and/or validator catches missing descriptions
- **Status**: resolved
- **Reported**: 20260901

## GAP-20260901-003 — release --changelog returned zero commits (tag name passed to git --since)

- **Missing**: release.js parseCommits: --since expects a date, got a tag name
- **Context**: flaky test, silent empty changelog entries
- **Expected**: deterministic commit range since last release tag
- **Status**: resolved
- **Reported**: 20260901

## GAP-20261028-001 — Настройка TypeScript path aliases в Next.js 16 + ESLint flat config

- **Missing**: Скилл/правило для автоматической прописки TypeScript path aliases
  (`@components/*, @features/*, @lib/*, @data/*, @styles/*`) в tsconfig.json,
  next.config.ts и eslint.config.js при инициализации проекта
- **Context**: Портфолио на Next.js 16, React 19, SCSS, ESLint 10 flat config.
  При запуске агента для портфолио не был найден готовый скилл для синхронизации
  алиасов во все три файла.
- **Expected**: Готовый скилл/триггер, который при инициализации проекта
  автоматически прописывает path aliases во все три файла (tsconfig.json,
  next.config.ts, eslint.config.js) с проверкой через npm run build и npm run lint.
- **Status**: resolved
- **Reported**: 2026-10-28
- **Resolved**: Добавлен skill `skills/typescript/configure-path-aliases`
  (tier: core), зарегистрированный в триггерах `typescript.yaml` и
  `nextjs.yaml`. Навык синхронизирует алиасы `@components/*, @features/*,
  @lib/*, @data/*, @styles/*` между `tsconfig.json`, `next.config.ts`
  (sassOptions.includePaths) и `eslint.config.js` (flat config,
  import/resolver → tsconfigPath). `workflows/development/project-init.md`
  шаг 4 теперь ссылается на навык. Верификация: `tsc --noEmit` + `npm run
  lint` + `npm run build`.

## GAP-20261117-001 — Добавление zcode-адаптера: прогон npm test на Windows

- **Missing**: Идемпотентный тест export-skills падал на Windows: snap-ключи собираются через path.join (backslash), а читаются через rel.split('/')
- **Context**: scripts/test/modules/export-skills.test.js, тест 'is idempotent'
- **Expected**: Ожидается split по обоим разделителям; исправлено на rel.split(/[\/]/)
- **Status**: resolved
- **Reported**: 20261117

## GAP-20261117-002 — Прогон npm test на Windows оставляет мусор в checkout

- **Missing**: stage-activity kind-тест удалял только листовые папки песочницы, оставляя скелет .sa-kind-sandbox/benchmarks/ в репозитории
- **Context**: scripts/test/modules/stage-activity.test.js, finally-блок
- **Expected**: Песочница удаляется целиком по корню (как .sa-t1-sandbox на строке 399); исправлено
- **Status**: resolved
- **Reported**: 20261117
