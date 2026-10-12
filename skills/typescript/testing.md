---
name: TypeScript Testing
description: Type-safe testing in TypeScript — type assertions in tests, mock factories, type-level utility testing, async rejection testing, ts-expect-error.
tags:
  - typescript
  - testing
tier: core
---

# Testing TypeScript

Patterns for type-safe testing in TypeScript projects.

## Type Assertions in Tests

- Use `as const` for literal types in test fixtures
- Avoid `as any` casts — use real types or `Partial<T>` for partial mocks

```typescript
// ✅ Good: real fixture type
const mockUser: User = {
    id: '1',
    name: 'Alice',
    email: 'alice@example.com',
} as const;

// ✅ Good: partial mock with proper typing
const mockFetchUser = jest.fn().mockResolvedValue({ id: '1' } as User);

// ❌ Avoid: unsafe cast
const mockUser = { id: 1 } as any;
```

## Mock Factory Functions

- Create typed mock factories using generics
- Ensures mocks match the real interface

```typescript
function createMockUser(overrides: Partial<User> = {}): User {
    return {
        id: '1',
        name: 'Test User',
        email: 'test@example.com',
        ...overrides,
    };
}
```

## Testing Type-Level Utilities

- Test utility types with `Expect` pattern
- Use `type IsExact<T, U> = T extends U ? (U extends T ? true : false) : false`

```typescript
// test types
type Test1 = Expect<IsExact<DeepPartial<User>, { id?: string }>>;
```

## Async Testing

- Always handle rejected promises in async tests
- Use `await expect(promise).rejects.toThrow()` instead of try/catch

```typescript
// ✅ Type-safe rejection testing
await expect(fetchUser('invalid-id')).rejects.toThrow(NotFoundError);
```

## Test Coverage for Types

- Ensure `tsconfig` emits declaration files for type-only exports
- Use `ts-expect-error` to verify type errors in negative test cases
