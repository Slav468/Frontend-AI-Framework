---
name: TypeScript Security
description:
    Secure, type-safe TypeScript — runtime validation of external data, no-any discipline, injection-safe queries, typed env credentials, sanitized
    error serialization.
tags:
    - typescript
    - security
tier: extended
---

# TypeScript Security

Types erase at runtime: they constrain developers, not attackers. The senior
bar: every boundary crossing is validated at runtime, and nothing sensitive
travels through types-only guarantees.

## When To Use

- Consuming external data (API, webhook, storage, query params) in TS code.
- Reviewing security-sensitive paths: queries, env/secrets, error responses.

## Method

1. **External data enters as `unknown`, leaves typed**: API responses, user
   input and persisted blobs are `unknown` at the boundary; narrow with a
   runtime schema (zod, valibot, io-ts — the project's choice) before use.
   `any` skips the compiler; a bare type annotation on unvalidated data is a
   lie the runtime will eventually collect
   (`skills/typescript/runtime-validation.md`).

```typescript
const UserSchema = z.object({
    id: z.string(),
    email: z.string().email(),
});

function processUserData(data: unknown): User {
    return UserSchema.parse(data); // throws ValidationError on mismatch
}
```

1. **No `any` at trust boundaries**: `any` disables checks exactly where they
   matter most; prefer `unknown` + narrowing, generics, or `Partial<T>` for
   partial fixtures. Where `any` is unavoidable (third-party legacy), confine
   it to one cast with a justifying comment and narrow immediately after.
2. **Injection never reaches string-built commands**: user values never
   interpolate into SQL, shell, NoSQL operators, or `eval`-like constructs —
   use parameterized queries / type-safe builders (Prisma, TypeORM, knex
   `.where` bindings) that escape by construction. The same rule for dynamic
   `require`/import paths and regex built from input (ReDoS)
   (`skills/typescript/api-contracts.md`).
3. **Credentials typed but not present**: no secrets in source; env vars
   validated once at boot — `zod-env` or a typed accessor that fails fast on
   missing/invalid values. `declare global` `ProcessEnv` typing documents
   shape but does not validate; pair it with runtime parsing. `NEXT_PUBLIC_`*
   ships to the browser — treat as public.
4. **Errors sanitized at serialization**: never serialize raw `Error`
   objects to clients (stack traces leak paths and internals). Custom error
   classes with an explicit safe `toJSON()`/response mapping; internal detail
   goes to the server log keyed by an error ID the client can quote
   (`skills/javascript/error-handling.md`).

```typescript
class SafeError extends Error {
    toJSON() {
        return { message: this.message }; // no stack traces to client
    }
}
```

## Checkpoints

- All external inputs `unknown` → schema-validated; no `any` on trust
  boundaries.
- Queries via parameterized builders; no string-built SQL/shell/import paths.
- Env validated at boot; no secrets reachable from the client bundle.
- Client-facing errors pass an explicit sanitizer; stacks stay server-side.

## Done-when

- Sending malformed payloads through each external boundary produces a
  validation error instead of undefined behavior, and a client response
  inspected in the network tab contains no stack, path or secret material.
