# AI Verification Rules (Gates Before "Done")

Required checks before declaring frontend work complete. These are the concrete
commands and verifications that turn "I think it works" into "it is verified".

## Run The Project's Own Checks

Discover the available scripts from `package.json` and run the applicable ones.
Do not assume script names — read `package.json` first.

- **Build**: `npm run build` (or the project's equivalent, e.g. `next build`). Must pass.
- **Lint**: `npm run lint` (if present). Must pass on changed files.
- **Type check**: `npm run typecheck`/`tsc --noEmit` (if present). Must pass.
- **Tests**: `npm test` or the project's test command (jest/vitest/playwright/cypress) for new or changed logic.
- **Format**: the project's formatter (prettier/eslint --fix) applied to changed files.

If any check is missing, state that it was not run and why, rather than silently skipping it.

## Functional Verification

- Confirm the key user flows the change affects work (not just that it compiles).
- Check the states that matter: loading, empty, error, success, boundary values.
- For data mutations: confirm the update is reflected (list re-fetched, cache invalidated, optimistic UI consistent).
- For Next.js route/data changes: confirm routing and any revalidation behave as expected.

## Manual / UI Verification

- Interaction states present: hover, focus, active, disabled, keyboard-only navigation.
- No console errors or warnings introduced for the touched paths.
- No layout/scroll regressions; reduced-motion respected if animations were added.
- Light and dark theme both rendered when theming is used.

## Final Review Pass

- Re-read the diff: no dead code, commented-out blocks, leftover console.log, unused imports.
- No unrelated files changed (unless required by the task).
- No silently suppressed type errors or disabled tests.

## If Something Is Not Verifiable

- State clearly what was not verified and why (e.g. no test runner configured, no build script).
- Do not claim something passes unless you actually ran it.
