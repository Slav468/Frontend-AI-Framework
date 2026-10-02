---
name: TypeScript Security
description: Patterns for secure, type-safe TypeScript — runtime validation, safe defaults, injection prevention, credential handling, error info leakage.
tags:
  - typescript
  - security
---

# TypeScript Security

Patterns for writing secure, type-safe TypeScript applications.

## Preventing Runtime Errors with Types

- Use `unknown` for all external data (API responses, user input)
- Narrow types before use — never trust external data blindly

```typescript
// ✅ Good: validate before use
function processUserData(data: unknown): User {
    if (isUser(data)) {
        return data;
    }
    throw new ValidationError('Invalid user data');
}

// Use proper validation library (zod, io-ts) for runtime type checking
const UserSchema = z.object({
    id: z.string(),
    email: z.string().email(),
});
```

## Safe Defaults

- Never use `any` — use `unknown` for truly untyped data, or proper generics
- Avoid optional chaining where undefined can cause silent failures

```typescript
// ✅ Good: explicit null check
if (user && user.email) {
    sendEmail(user.email);
}

// ❌ Risky: may silently skip logic
user?.email && sendEmail(user.email);
```

## Injection Prevention

- Never interpolate user input into SQL, shell commands, or eval-like constructs
- Use type-safe query builders (e.g. Prisma, TypeORM) that escape automatically

## Credential Handling

- Never hardcode secrets in source code
- Use environment variables typed via `declare global` or `zod-env`

```typescript
// types/env.d.ts
declare global {
    namespace NodeJS {
        interface ProcessEnv {
            DATABASE_URL: string;
            NEXT_PUBLIC_API_KEY: string;
        }
    }
}
```

## Error Information Leakage

- Never send raw error objects to clients
- Use custom error classes with safe `toJSON()` methods

```typescript
class SafeError extends Error {
    toJSON() {
        return { message: this.message }; // no stack traces to client
    }
}
```
