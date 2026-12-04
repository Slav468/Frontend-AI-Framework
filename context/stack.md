# Stack Context

Record the canonical framework, language, styling, testing, validation, package manager and runtime choices.

## Fill-in template

| Area               | Value                                                  | Source                                                                                         |
| ------------------ | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Framework          | e.g. Next.js App Router / Vite + React / Nuxt 3 / Vite + Vue 3 / vanilla | confirmed from: `package.json`                                                   |
| Language           | e.g. TypeScript (strict)                               | confirmed from: `tsconfig.json`                                                                |
| UI library version | e.g. react ^18 / react ^19 / vue ^3; React Compiler: on/off | confirmed from: `package.json` + build config (version-gated rules: `rules/frontend/react-18.md`, `react-19.md`, `react-compiler.md`) |
| Styling            | e.g. Tailwind / CSS Modules + SCSS                     | confirmed from: `package.json`+config                                                          |
| Styling units      | e.g. rem-only / px-legacy (new blocks: rem / px)       | confirmed from: unit patterns in styles; legacy px → ask per `rules/styling/css.md` "Units in existing codebases" |
| Naming methodology | e.g. BEM / ITCSS / CSS Modules / utility-first         | confirmed from: class patterns in code; else ask human (`rules/styling/naming-methodology.md`) |
| State              | e.g. TanStack Query + Zustand / Pinia + TanStack Query (Vue) / RTK Query | confirmed from: `package.json`                                                 |
| Forms / validation | e.g. react-hook-form + zod / vee-validate + zod (Vue)  | confirmed from: `package.json`                                                                 |
| Testing            | e.g. Vitest + Testing Library + Playwright             | confirmed from: `package.json`                                                                 |
| Package manager    | e.g. pnpm (see `package.json` if uncertain)            | confirmed from: `package.json`/lockfile                                                        |
| Runtime / target   | Node >=22.13.0 (confirmed from: package.json engines)  | confirmed from: `.nvmrc`/config                                                                |
| Versions policy    | follow `package.json` / pinned by user / latest stable | provided by user; default: follow `package.json` (`rules/general/tech-versions.md`)            |
| Auth               | e.g. NextAuth / custom JWT                             | confirmed from: config/usage; else needs human                                                 |

## Methodology choices (locked at project start)

Record the foundational methodology decisions made during project bootstrap.
These are **not** per-file choices — they apply to the whole codebase.

| Methodology      | Choice                                         | Rationale                     | Source                                |
| ---------------- | ---------------------------------------------- | ----------------------------- | ------------------------------------- |
| CSS naming       | e.g. BEM / ITCSS / CSS Modules / utility-first | why this fits the project     | provided by user / detected from code |
| Folder structure | e.g. feature-based / layer-based / hybrid      | how code is organized         | provided by user                      |
| API layer        | e.g. typed services / GraphQL / tRPC           | how frontend talks to backend | provided by user                      |
| State management | e.g. TanStack Query + Zustand / RTK Query      | server/client state strategy  | provided by user                      |
| Token usage      | yes / no                                       | design token scale            | provided by user                      |

> Always confirm actual versions from `package.json` before assuming the stack.
> Do not invent a version/capability not present in the code — mark `needs human`.
