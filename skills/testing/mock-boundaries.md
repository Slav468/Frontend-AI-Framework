---
name: Mock Boundaries
description: Mock only at the network/service boundary — with MSW or fetch mocks — and never mock what you're actually asserting. Keep mocks valid across refactors.
tier: core
tags:
    - testing
    - api
---

# Mock Boundaries

Decide _what_ to mock and _where_, so tests are fast, isolated and survive
refactors.

## When To Use

- Writing component/integration tests for code that talks to a backend.
- A test is reaching into module internals to stub a function, or a refactor
  breaks many tests at once (sign that mocks are too deep).

## Principles

1. **Mock at the boundary your component actually crosses.** If a component
   calls `getUser(id)` (a service), mock that service. If it fetches
   `fetch('/api/user')` directly, mock the HTTP layer. Do **not** mock a hook's
   internal `useQuery` call the component doesn't own.
2. **Fetch-level mocks are the most refactor-safe.** Use **MSW** to intercept
   `fetch`/XHR by URL+method and return typed fixtures. It survives changing the
   data library (fetch → react-query) since the component still talks HTTP.
3. **Never mock the code under test** or the framework behavior you rely on
   (e.g. don't stub `useQuery` to fabricate the result the component then
   asserts — that tests the stub, not the component).
4. **One fixture set per contract.** Reuse response fixtures across tests so a
   schema change updates one place, not every test.
5. **Keep mocks realistic**: simulate latency, error responses and edge shapes
   (empty array, null, HTTP 4xx/5xx) — don't only stub the happy path.
6. **Let contract drift fail loudly**: when the real API changes, fixture
   updates are the signal, not noise — fixtures typed against the contract
   schema (`typescript/api-contracts`) turn a silent server change into a
   red test instead of a green suite asserting a fiction.

## Checkpoints

- Mocks are scoped to the boundary; no deep module stubs.
- Error and empty paths are mocked and tested, not just success.
- A service/API refactor does not require editing every test (fixtures live in one
  place).
- Fixture change is how contract drift surfaces; fixtures are schema-typed.

## Done-when

- Tests are fast (no real network), deterministic, and mocked only at the
  boundary the code crosses; the suite passes and a mock-layer refactor doesn't
  cascade across test files.
