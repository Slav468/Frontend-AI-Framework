---
name: Component Testing
description: Test React components through user behavior with React Testing Library — queries by role/name, async interactions, and resisting testing-library
anti-patterns.
tags:
  - testing
  - react
tier: extended
---

# Component Testing

Test components the way a user experiences them, with @testing-library/react.
Component specs scaffold from `templates/testing/component-test.md`; custom-hook
tests (renderHook) from `templates/testing/hook-test.md`.

## When To Use

- Writing or reviewing unit tests for React components.
- A component test is brittle, tests implementation details, or asserts on internals.

## Queries — prefer by role/name

- `getByRole('button', { name: 'Save' })`, `getByLabelText` (labeled inputs),
  `getByRole('heading', { level: 1 })`, `getByPlaceholderText` as fallback.
- **Avoid** `getByTestId` unless the element has no accessible role/name (rare);
  avoid querying class names or `querySelector` on internals.
- Critically, prefer the **possible actions** queries (`*ByRole`) that move with
  refactors instead of breaking.

## Interactions & async

- Wrap user input in `fireEvent`/`userEvent`, then wrap assertion in
  `await screen.findBy...` when state updates asynchronously (fetch, promises).
- Use `waitFor`/`findBy*` over `vi.waitFor` for render-dependent waits.
- Mock timers with `vi.useFakeTimers()` when testing debounce/throttle, and be
  explicit about advancing them.

## Events and handlers

- Assert the callback is invoked with the right payload:

    ```js
    const onChange = vi.fn();
    render(<MyInput onChange={onChange} />);
    await user.type(screen.getByLabelText('Name'), 'Ada');
    expect(onChange).toHaveBeenLastCalledWith('Ada');
    ```

## Anti-patterns to refuse

- `container.querySelector`, `.props`, `.state` assertions — these break on any
  refactor and test nothing the user sees.
- Firing many events in a single test without asserting in between (assert as you
  go).
- Relying on `data-testid` everywhere as a crutch instead of semantics.

## Checkpoints

- Every assertion goes through an accessible query (role/name/label) or a
  callback payload.
- Async state changes are awaited (`findBy*`, `waitFor`) — no flaky `getBy` right
  after an effect.

## Done-when

- Tests pass reliably on repeated runs; a failing test points at the broken user
  behavior, and no test references the component's internal implementation.
