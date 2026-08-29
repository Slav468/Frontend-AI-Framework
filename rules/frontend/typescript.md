# TypeScript Rules

Type-safety conventions for TS projects.

## Strictness

- Keep `strict: true` in tsconfig; never disable it to silence errors.
- Avoid `any` — use `unknown` plus narrowing, or a proper type/generic instead.
- Don't use non-null assertions (`!`) to bypass a type error; fix the underlying null-check.

## Types vs Interfaces

- Use `interface` for object shapes that might be extended (props, entities); use `type` for unions, intersections, and utility compositions.

## Inference

- Let TypeScript infer return types for simple functions; annotate explicitly for public APIs and complex logic.
- Avoid duplicating types that can be derived (`ReturnType<>`, `Pick<>`, `Partial<>`) instead of hand-rewriting them.

## Errors

- Never use `// @ts-ignore` to suppress an error without a comment explaining why and a follow-up plan.
- See `skills/typescript/type-safe-errors` for error class patterns and `skills/typescript/testing` for type-safe error testing.
- See `skills/typescript/security` for secure handling of external data and credentials.
