# Context Layer — where to write project facts

`context/` is the only place where the agent stores project facts. Files are
loaded as memory (artifacts/context). Rule: **each fact lives in one place** —
this prevents "memory sprawl" and desynchronization.

## Routing table

| Fact                                                        | Where                               | Example                                                         |
|-------------------------------------------------------------|-------------------------------------|-----------------------------------------------------------------|
| Stack: framework, language, styling, tests, package manager | `stack.md`                          | `\| Styling \| SCSS + CSS Modules \|`                            |
| Key decisions and their reasons                             | `decisions.md`                      | "Chose TanStack Query — cache API and deduplication out of the box" |
| ADR (Architecture Decision Records)                         | `docs/adr/`                         | TL;DR in decisions.md, full text in ADR file                    |
| Naming/structure conventions                                | `conventions.md`                    | "kebab-case files, named exports"                               |
| Framework gaps (what the agent lacked)                      | `docs/gaps.md` via `/report-gap`    | "No skill for storybook"                                        |
| Versions and limits (Node, deployment, environments)        | `stack.md` + `dependencies.md`      | `\| Runtime \| Node 22 \|`                                       |
| Current project health status (≠ stack)                     | `project-health.md`                 | "e2e fails on CI, occurs 2/10"                                  |
| Temporary / unverified facts                                | nothing — do not cache              | if unsure, don't write                                          |

## Principles

1. **One fact — one place.** A decision appears in `decisions.md` OR in an ADR, not both. Stack — only in `stack.md`. Gap — only in `gaps.md`.
2. **Don't cache outdated information.** If a fact changes with every installation (`node_modules`, dev dependency versions) — either update it via `detect-context` or don't write it to context.
3. **Verify against reality.** A fact must match code/package.json. `detect-context.js --deep` marks outdated `stack.md` as `⚠ CONFLICTS with package.json`.
4. **Source in line.** Every fact carries a source: `confirmed from: user|package.json|detect-context|docs`. A fact without a source is not a fact.
5. **Outdated fact → update or delete.** Don't leave old and new variants side by side — that's the path to "memory chaos".
