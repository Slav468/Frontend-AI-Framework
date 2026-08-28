# Testing Standard

Verifiable testing expectations: what to test, with what tool, and when it's
"enough".

## Requirements

1. **Strategy.** Test pyramid by default: many unit tests, fewer integration,
   a thin set of E2E. Match the project's existing setup — do not introduce a new
   runner without justification.
2. **Unit tests** for logic: reducers, services, utils, hooks, formatting,
   validation. Cover the branches that matter (happy path, boundaries, errors),
   not every line.
3. **Component/UI tests** assert behavior through user-visible output (Testing
   Library): render, interact, assert roles/text — not implementation details
   (no asserting on internal state/class names).
4. **Integration tests** for cross-module flows (feature slice, routes with mocks
   of the network layer).
5. **E2E (Playwright/Cypress)** for the critical user journeys only (auth, main
   purchase/CRUD flow) — keep count low and stable.
6. **Async and edge states.** Test loading/empty/error states for any async UI;
   mock fetch/service boundaries, not global fetch hacks. Use fake time for
   timers.
7. **Accessibility in tests.** Assert roles/names (`getByRole`) rather than
   text selectors where possible; run an a11y assertion on key components
   (`@axe-core/playwright`).
8. **Mocks.** Mock at the boundary (API/service layer), not implementation
   internals; one mock stays valid across refactors.

## Verification

- `npm test` green; coverage on changed code does not decrease for the tested
  slice (whatever the project tracks).
- New features ship with tests for their key behaviors; fixes ship with a
  regression test.

See `rules/frontend/testing.md`, skills `testing/*` (test-strategy,
component-testing, e2e-playwright, mock-boundaries, a11y-testing) and
`quality/test-review`, `templates/testing/*`, `snippets/testing/*`, playbook
`crud`.
