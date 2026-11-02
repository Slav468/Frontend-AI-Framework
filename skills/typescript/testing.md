---
name: TypeScript Testing
description:
    Type-safe testing in TypeScript — typed fixtures and mock factories, type-level tests with Expect/IsExact, async rejection assertions,
    ts-expect-error negative cases.
tags:
    - typescript
    - testing
tier: extended
---

# TypeScript Testing

Tests are also where types are proven: a fixture that had to be `as any` to
compile is a broken contract, not a broken test. The senior bar: fixtures
that satisfy the real types, mocks that cannot drift, and negative type cases
that fail the build when they stop failing.

## When To Use

- Writing tests for typed modules, utilities or API clients.
- Reviewing suites with `as any` fixtures, drifting mocks, or untested type
  utilities.

## Method

1. **Fixtures satisfy the real type — no escape casts**: a test fixture typed
   as the production interface (`const mockUser: User = {...}`) makes the
   compiler verify the fixture; `as any` disables that and lets tests pass
   against shapes the app never receives. `as const` for literal/unions
   fixtures; `Partial<T>` + factory defaults for partial data; build
   malformed fixtures as `unknown` deliberately when testing rejection paths
   (`skills/javascript/testing.md` covers suite discipline).

```typescript
// ✅ Compiler verifies the fixture against the real contract
const mockUser: User = {
    id: '1',
    name: 'Alice',
    email: 'alice@example.com',
} as const;

// ❌ Contract not checked — tests a shape the app never receives
const mockUser = { id: 1 } as any;
```

1. **Typed mock factories, one per domain object**: a
   `createMockUser(overrides?: Partial<User>): User` factory gives every test
   valid defaults and typed overrides — when the interface changes, the
   factory fails to compile and every consumer is pointed at the fix. A
   scattered object literal per test drifts silently. For module mocks, type
   the mock as the module's interface (`jest.fn<User['getUser']>()` /
   `vi.fn`).
2. **Type-level code gets type-level tests**: utility types, mapped types
   and conditional types are tested with the `Expect`/`IsExact` pattern (or
   `expect-type`/`tsd` if the project has them) so an accidental loosening
   fails `tsc`, not production.

```typescript
type IsExact<T, U> = T extends U ? (U extends T ? true : false) : false;
type Expect<T extends true> = T;

type Cases = [Expect<IsExact<DeepPartial<User>, { id?: string; name?: string; email?: string }>>];
```

1. **Async rejections asserted, not swallowed**:
   `await expect(fn()).rejects.toThrow(SpecificError)` — asserts type and
   occurrence; a bare `try/catch` with no assertion can pass while nothing
   threw. Assert the error identity (class or `code`), not just message
   substrings that i18n/refactors break.
2. **Negative type cases with `@ts-expect-error`**: mark a line that must
   fail type-checking; if the line stops failing (types loosened), the
   directive itself errors — the test flips from green to red with zero
   runtime cost. Pair each with a comment saying what invariant it pins.

## Checkpoints

- No `as any` in fixtures; fixtures compile against real interfaces.
- Domain objects created via typed factories; mock functions typed to the
  interface they replace.
- Type utilities covered by `Expect`/`IsExact` cases; invariants pinned with
  `@ts-expect-error`.
- Rejection tests assert error identity, not swallowed outcomes.

## Done-when

- The suite type-checks clean with `strict` on, deliberately-malformed
  fixtures are rejected by the compiler, and loosening a utility type or
  interface turns a type test red without running a single test.
