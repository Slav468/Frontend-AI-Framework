# ADR-001: Canonical frontend stack for the framework

## Status

Accepted (amended 2026-09-10 — see [Amendments](#amendments); the Decision
table below reflects the current, verified stack)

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
- `examples/` is a **self-contained, dependency-vendored workspace**, kept
  deliberately separate from the framework root (which stays
  zero-dependency, see `examples/package.json` description field). It is a
  showcase of patterns (data fetching, forms, auth), not a full application
  shell — it must not require a meta-framework to run or type-check.
- Examples should be lightweight: no runtime dependencies on external APIs,
  no UI framework or bundler beyond what `tsc`/`vitest` need.

## Decision

We adopt the following canonical stack for `examples/` and any framework
self-bootstrapping templates:

| Area         | Tool / Library                                                   |
| ------------ | ---------------------------------------------------------------- |
| UI library   | React 19 (function components + hooks only)                      |
| Language     | TypeScript 7.x (strict, `noUnusedLocals` on)                     |
| Server state | TanStack Query 5.x                                               |
| Validation   | Zod 4.x (schema-first, parsed at boundaries)                     |
| Styling      | none prescribed — examples are markup-only                       |
| Testing      | Vitest 4.x + Testing Library (React + jest-dom + user-event)     |
| Build / run  | none — `tsc --noEmit` for types, Vitest for behavior, no bundler |
| Package Mgr  | npm (`examples/package-lock.json`)                               |

There is **no Next.js, Tailwind CSS, or Radix UI** dependency in `examples/`.
The workspace is intentionally framework-agnostic: patterns (e.g. cookie-based
auth in `authentication/api/auth-service.ts`) are written against the
platform `fetch`/`AbortController` APIs so they read the same regardless of
which meta-framework a consuming project uses.

This decision is **confirmed from**:

- `examples/package.json` devDependencies: `react`/`react-dom` 19.2.x,
  `typescript` 7.0.x, `@tanstack/react-query` 5.102.x, `zod` 4.5.x,
  `vitest` 4.1.x, `@testing-library/react` 16.3.x, `jsdom` 30.x — no `next`,
  `tailwindcss`, or `@radix-ui/*` entries.
- `examples/tsconfig.json` (`strict: true`, `noUnusedLocals`/`noUnusedParameters`,
  `target: ES2022`, `moduleResolution: Bundler`, `jsx: react-jsx`).

`scripts/detect-context.js` automatically detects a **consuming project's**
stack from its `package.json` and writes it to `context/stack.md` — that
mechanism is unrelated to this ADR, which only fixes the stack for the
framework's own `examples/`. When the framework itself is the project being
worked on, `rules/general/tech-versions.md` applies as normal: `package.json`
is the source of truth, this ADR is a checked-in restatement of it, not an
independent claim.

## Consequences

- **Positive**: consistent examples, shared `tsconfig.json`, predictable CLI flags.
- **Positive**: `npm run test:examples` and `npm run type-check:examples` work out of the box.
- **Positive**: no meta-framework or styling dependency to keep patched/updated in `examples/`.
- **Negative**: locks examples to one version family; upgrading requires ADR update.
- **Negative**: examples cannot demonstrate framework-specific concerns (RSC,
  route handlers, App Router data fetching) — those are documented in prose
  in `standards/nextjs/` and `skills/nextjs/*` instead of runnable code.

## Alternatives Considered

| Option                                                   | Pros                                                                   | Cons                                                                     | Decision                                    |
| -------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------- |
| Next.js 15 + Tailwind + Radix                            | Full app-shell ecosystem, closer to real projects                      | Heavier dep tree, couples examples to one meta-framework's release cycle | rejected (original 2026 decision, reverted) |
| Webpack + CRA                                            | Mature, well-known                                                     | Deprecated, slower                                                       | rejected                                    |
| SvelteKit                                                | Novelty, small bundle                                                  | Not aligned with React-first skillset                                    | rejected                                    |
| React + TanStack Query + Zod + Vitest, no meta-framework | Small dep tree, framework-agnostic patterns, fast type-check/test loop | Cannot showcase RSC/route-handler code directly                          | accepted                                    |

## Amendments

- **2026-09-10**: the original Decision table (Next.js 15, Tailwind CSS 4,
  Radix UI) had drifted from `examples/package.json`, which does not and
  has not depended on any of the three. Table, Context, Consequences and
  Alternatives corrected to match the actual dependency-vendored,
  framework-agnostic workspace. `examples/authentication/README.md`
  corrected in the same pass (see `CHANGELOG.md`).

## References

- examples/package.json — lock file confirming the stack
- context/stack.md — auto-detected stack (for consuming projects, not this framework's own examples/)
