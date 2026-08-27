# Checklist: TypeScript

Type-safety checklist.

## Checklist

- No `any`, no unexplained `@ts-ignore`, no unjustified non-null assertions.
- External data (API/user input) validated at runtime, not just typed.
- Types derived via utility types where applicable, not duplicated.
- `strict` mode enabled and respected.
