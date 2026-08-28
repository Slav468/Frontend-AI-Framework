# JavaScript Standard

Verifiable JavaScript conventions for readable, predictable code that TypeScript
compiles cleanly.

## Requirements

1. **Style.** `const` over `let`; no `var`. Prefer the codebase's formatter
   (Prettier) — run it, don't hand-format. Single quotes, semicolons, trailing
   commas per project config.
2. **Async programming.** `async/await` over `.then()`. Every `await` that can
   reject is handled: try/catch with a meaningful message or a typed error
   boundary. No floating promises without `.catch`/handling.
3. **Sequential vs parallel.** Independent awaits run in parallel
   (`Promise.all`); sequential awaits only when each depends on the previous.
   Never `await` in a loop when results are independent.
4. **Error handling.** Throw typed errors (or use a result/union pattern per
   project conventions). Don't swallow errors with empty `catch {}`; at minimum
   log with context (`console.error`) or surface to the UI error state.
5. **No side effects in render/pure functions**; no mutation of inputs. Use
   structured patterns (immutable updates) consistent with the project.
6. **Watch out for `this`.** Use arrow functions or class fields instead of
   `.bind()` spread across the codebase.
7. **Equality.** Use `===`/`!==`; avoid loose equality and `== null` tricks
   unless the team standard is a nullish check helper (`is-defined`).
8. **Numbers.** Beware float math for money/ids — use integers (cents) or a
   library; never parse untrusted input without validating.

## Verification

- `npm run lint` and `npm run format:check` pass (no auto-fix noise in diff).
- `npm run typecheck` covers JS files (via `allowJs`/`checkJs` or JSDoc) — no
  unchecked `any` from JS imports.

See `rules/frontend/javascript.md`, `standards/typescript/typescript`.
