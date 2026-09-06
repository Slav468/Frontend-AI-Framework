# AI Verification Rules (Gates Before "Done")

Required checks before declaring frontend work complete. These are the concrete
commands and verifications that turn "I think it works" into "it is verified".

## Reality Check (before writing code)

Verify claims about the tooling before acting on them — an agent that treats
its learned guesses about a library version as fact will write code against
APIs that do not exist.

- **Version reality**: before using a package's API, option, or feature,
  confirm the installed version — read `package.json` / `package-lock.json`
  (or `node_modules/<pkg>/package.json`). Do not rely on memory of a
  framework's API "as I know it".
- **Docs reality**: for an API you are not 100% sure about, check the project's
  actual docs or the installed package's exported surface (`@types/*`, exports)
  before use. The docs of the latest version do not describe what is installed.
- **"Not sure" is a valid answer**: if you cannot verify, say exactly that
  ("I have not verified this against the installed version") instead of
  presenting a plausible guess. Never present an unverified assumption as fact.
- **New-dep reality**: adding a dependency must resolve to an actually published
  package/version (`npm view <pkg> version`); keep the version managed by the
  project's lockfile or explicit policy — never invent version numbers.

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
