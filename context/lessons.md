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

- 2026-09-08 — Integration tests must run via `pnpm test:e2e`; npm scripts miss the env setup — source: `user:`
- 2026-09-08 — `src/generated/**` is regenerated; never hand-edit — source: `code:`
- 2026-10-19 — 23 triggers in `triggers/*.yaml` analyzed for conflicts: none critical; non-blocking observations — keyword `accessibility` in `ui.yaml` may override priority of same-named trigger; priorities `architecture` (80) and `refactoring` (78) are close; 9 of 23 triggers are keyword-only (no paths). Router resolves overlaps via `triggerPriority`, `pathWeight`, keyword scores, `maxTriggers: 3`, `secondaryTriggerRatio: 0.55`. — source: `code:`
- 2026-10-19 — `count.js --check` failed due to MANIFEST/README drift (42 vs 46 examples); fixed by `npm run manifest` (`node scripts/count.js`), after which all 16 `validate:fast` validators pass. — source: `code:`
