---
name: Project Init
type: workflow
category: development
---

# Workflow: Project Init

Run when starting a brand-new project from scratch. **Goal: lock the stack,
architecture and methodologies before writing any feature code** so you never
refactor foundational choices later.

## Pre-flight survey (ask the user)

Before scaffolding, run this survey in **one batch** (≤7 questions). Record every
answer in `context/stack.md` and `context/decisions.md` (ADR entries).

### Stack questions

1. **Framework & runtime** — which foundation?
    - Next.js (App Router / Pages Router)
    - Vite + React
    - Astro / Remix / other
    - Plain HTML/CSS/JS (no framework)

2. **Language** — TypeScript or JavaScript?
    - TypeScript (strict) — recommended for teams & long-lived projects
    - JavaScript — for prototypes or learning projects

3. **Styling approach** — how do you write CSS?
    - Tailwind CSS (utility-first)
    - CSS Modules + SCSS (component-scoped)
    - SCSS with BEM/ITCSS/SMACSS methodology
    - CSS-in-JS (styled-components / emotion)
    - Plain CSS (no preprocessor)

4. **Naming methodology** — how do you name classes? (only if SCSS/CSS chosen)
    - BEM (`block__element--modifier`) — best for large teams, grep-able
    - ITCSS (inverted triangle layers) — best for plain CSS architecture
    - SMACSS (base/layout/module/state/theme) — for reading legacy codebases
    - CUBE CSS (blocks + utilities + tokens) — modern hybrid
    - CSS Modules (bundler-scoped, BEM-ish inside)
    - Utility-first (Tailwind — no hand-rolled atomic classes)

5. **State & data fetching** — how do you manage server/client state?
    - TanStack Query + Zustand/Context
    - RTK Query + Redux
    - SWR + Context
    - Server components only (Next.js App Router)
    - Custom hooks + fetch

6. **Forms & validation** — which libraries?
    - react-hook-form + Zod
    - Formik + Yup
    - Native HTML validation
    - Custom hooks

7. **Testing** — what layers do you cover?
    - Vitest + Testing Library + Playwright (unit + integration + e2e)
    - Jest + Testing Library (unit + integration)
    - Playwright only (e2e)
    - No testing (not recommended)

### Architecture questions (if time permits)

1. **Folder structure** — how do you organize code?
    - Feature-based (`features/auth/`, `features/dashboard/`)
    - Layer-based (`components/`, `hooks/`, `services/`, `types/`)
    - Hybrid (shared layers + feature slices)

2. **API layer** — how do you talk to the backend?
    - Typed service module per domain (recommended)
    - Raw fetch in hooks
    - GraphQL (Apollo / urql)
    - tRPC (type-safe RPC)

3. **Design tokens** — do you use a token scale?
    - Yes (CSS custom properties + SCSS variables)
    - No (hard-coded values — not recommended)

## Steps

1. **Run the survey** above. Record answers in `context/stack.md` and create ADR
   entries in `context/decisions.md` for each major choice.
2. **Scaffold** using the framework's official CLI (e.g. `create-next-app`,
   `npm create vite`) — never hand-assemble boilerplate.
3. **Set up tooling** before feature code:
    - Linting (ESLint + project config)
    - Formatting (Prettier)
    - Testing runner (Vitest/Jest + Playwright)
    - Git hooks (husky + lint-staged)
4. **Configure path aliases** before the first import is written:
    - `tsconfig.json` `paths`: `@/*` plus explicit `@/features/*`,
      `@/shared/*`, `@/styles/*` (specific aliases before the generic `@/*`);
    - `next.config.ts` `sassOptions.includePaths` (or equivalent) so
      `@use "@/styles/..."` resolves in SCSS as well as in TS;
    - test-runner alias mirror (`vitest resolve.alias` / jest `moduleNameMapper`).
    - On an existing project: check `paths` / `includePaths` / runner alias —
      when absent, propose adding them instead of letting `../../../` spread.
    - Verify with `tsc --noEmit` + `npm run build` + `npm run lint` after the change.
    - See `skills/typescript/configure-path-aliases` for the full procedure —
      it synchronizes `@components/*, @features/*, @lib/*, @data/*, @styles/*`
      across `tsconfig.json`, `next.config.ts` and `eslint.config.js` (flat
      config).
5. **Establish folder structure** per the chosen architecture
   (`rules/architecture/folder-structure.md`).
6. **Create initial `context/` files** with all recorded decisions:
    - `stack.md` — filled table
    - `decisions.md` — ADR entries for framework, styling, methodology, state
    - `conventions.md` — naming, exports, component patterns
7. **Commit** the initial scaffold as a clean baseline before adding features.

## Done-when

- [ ] All survey questions answered and recorded in `context/`
- [ ] ADR entries created for: framework, language, styling, naming methodology,
      state management, testing
- [ ] Project scaffolds without errors
- [ ] Lint/format/test tooling runs green
- [ ] Initial commit made
- [ ] `context/stack.md` is fully filled (no `needs human` in core fields)

## Resources

- Context templates: `context/stack.md`, `context/decisions.md`, `context/conventions.md`
- Naming methodology rules: `rules/styling/naming-methodology.md`
- Architecture rules: `rules/architecture/folder-structure.md`
- Policy: `policies/context/clarify-policy.md` (ask only what's unclear)
