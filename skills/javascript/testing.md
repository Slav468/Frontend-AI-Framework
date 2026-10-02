---
name: JavaScript Testing
description: Strategies for testing JavaScript — testing pyramid, unit testing, mocking, test isolation, snapshot testing.
tier: core
tags:
  - javascript
  - testing
---

# Testing Patterns

Strategies for testing JavaScript code effectively.

## Testing Pyramid

1. **Unit tests** (70%) — isolated functions/modules
2. **Integration tests** (20%) — multiple units working together
3. **E2E tests** (10%) — user flow testing

## Unit Testing

- Test one behavior per `it()` block
- Use setup/teardown for shared state
- Avoid mocking everything — test real logic

```javascript
// ✅ Good: descriptive test name
it('returns zero for empty input', () => {
    expect(sum([])).toBe(0);
});

// ❌ Avoid: vague names
it('works', () => {
    // ...
});
```

## Mocking Strategies

- **Mock external APIs** — never hit real endpoints in unit tests
- **Stub functions** — for side effects, not logic you're testing
- **Mock time** — use fake timers for time-dependent code

## Test Isolation

- Each test should be independent
- Clean up state between tests (database, DOM, global variables)
- Reset mocks and spies in `beforeEach`

## Snapshot Testing

- Use for UI components, not data transformations
- Review diffs carefully — snapshots can hide bugs
- Update snapshots intentionally, not automatically
