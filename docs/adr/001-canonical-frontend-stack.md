# ADR-001: Canonical frontend stack for the framework

## Status

Accepted

## Context

The Frontend AI Framework must make decisions about its own canonical
development stack so that every skill, standard, and example written under
`examples/` is internally consistent. Without a canonical stack, examples
diverge, type-checking is inconsistent across environments, and contributors
spend time guessing conventions.

Forces:

- The framework is consumed by AI agents (Cline, Claude, Cursor, Codex,
  Gemini), so the examples must be runnable and type-checked.
- `examples/` already contains a TypeScript project with a `tsconfig.json`
  and `package.json` — a de-facto stack exists.
- The stack must be modern (Next.js 15+, TypeScript 5+, Tailwind 4+) but
  not bleeding-edge to avoid ecosystem churn.
- Examples should be lightweight: no runtime dependencies on external APIs.

## Decision

We adopt the following canonical stack for `examples/` and any framework
self-bootstrapping templates:

| Area        | Tool / Library            |
| ----------- | ------------------------- |
| Framework   | Next.js 15 (App Router)   |
| Language    | TypeScript 5.x (strict)   |
| Styling     | Tailwind CSS 4 + Radix UI |
| Testing     | Vitest + Testing Library  |
| Build       | Vite (Next.js built-in)   |
| Package Mgr | npm                       |

This decision is **confirmed from**:

- `examples/package.json` (`next@15`, `react@19`, `tailwindcss@4`, `vitest`, `@testing-library/react`)
- `examples/tsconfig.json` (strict mode, ES2022 lib, JSX transform)

`scripts/detect-context.js` automatically detects this stack from
`package.json` and writes it to `context/stack.md`.

## Consequences

- **Positive**: consistent examples, shared `tsconfig.json`, predictable CLI flags.
- **Positive**: `npm run test:examples` and `npm run type-check:examples` work out of the box.
- **Negative**: locks examples to one version family; upgrading requires ADR update.

## Alternatives Considered

| Option                         | Pros                          | Cons                                  | Decision |
| ------------------------------ | ----------------------------- | ------------------------------------- | -------- |
| Vite + React only              | Smaller footprint, faster     | Loses Next.js App Router ecosystem    | rejected |
| Webpack + CRA                  | Mature, well-known            | Deprecated, slower                    | rejected |
| SvelteKit                      | Novelty, small bundle         | Not aligned with React-first skillset | rejected |
| Next.js 15 + Tailwind + Vitest | Full ecosystem, strict typing | Larger dep tree                       | accepted |

## References

- examples/package.json — lock file confirming the stack
- context/stack.md — auto-detected stack
