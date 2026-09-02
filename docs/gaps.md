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
