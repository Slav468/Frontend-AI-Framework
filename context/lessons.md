# Lessons Context

Accumulated, confirmed lessons about working in this project — preferences,
gotchas and constraints that code facts alone do not show. One line per
lesson, dated, with its source. Governed by `policies/context/lessons-loop.md`.

## Fill-in template

```txt
- YYYY-MM-DD — <lesson> — source: `user:` / `code:` / `evidence:`
```

## Rules

- Only user-confirmed or code-evidenced lessons (`lessons-loop` policy).
- Update in place when a lesson is refined; never keep contradictory lines.
- Stack facts belong in `stack.md` etc., not here.

## Example (illustrative — replace with real entries)

- 2026-09-08 — Integration tests must run via `pnpm test:e2e`; npm scripts
  miss the env setup — source: `user:`
- 2026-09-08 — `src/generated/**` is regenerated; never hand-edit — source:
  `code:`

- 2026-10-19 — 23 триггера `triggers/*.yaml` проанализированы на конфликты:
  критических нет; неблокирующие наблюдения — ключевое слово `accessibility`
  в `ui.yaml` может перебивать приоритет одноимённого триггера; приоритеты
  `architecture` (80) и `refactoring` (78) близки; 9 из 23 триггеров —
  keyword-only (без путей). Маршрутизатор разрешает перекрытия через
  `triggerPriority`, `pathWeight`, баллы за ключевые слова,
  `maxTriggers: 3`, `secondaryTriggerRatio: 0.55`. — source: `code:`
- 2026-10-19 — `count.js --check` падал из-за drift MANIFEST/README
  (42 vs 46 примеров); лечится `npm run manifest` (`node scripts/count.js`),
  после чего все 16 валидатора `validate:fast` проходят. — source: `code:`
