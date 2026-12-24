# Trigger Index

`triggers/*.yaml` maps a task topic (paths + keywords) to the slice of the
framework to load: rules, skills, standards, personas, policies, workflows,
commands. Load only the relevant slice — not the whole framework.

## How to use

1. Match the task to **one or two** triggers below (paths win, then keywords).
2. Read that trigger's `include` set and load those files.
3. **Persona owns its kit**: when a trigger selects a persona, also load that
   persona's frontmatter bindings — its `skills:` (primary kit), `rules:`
   (quality bar) and, if present, `behavior:`. The trigger adds task-specific
   extras; the persona guarantees the full toolbox.
4. **Adjacent on demand**: a persona's `adjacent:` list is loaded only when the
   task actually crosses into that territory (e.g. a11y-expert touching React
   forms) — skills stay a shared pool, never locked behind a persona.
5. When a task spans topics (e.g. form + a11y + react), merge the include sets
   and deduplicate.
6. Default persona for non-trivial work: `personas/senior-frontend-engineer.md`.

## Topics

| Trigger              | Paths                                        | Keywords                                                                                  | Loads (abridged)                                                                                                                                                             |
| -------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accessibility.yaml` | `*.tsx/*.ts`                                 | a11y, WCAG, aria, keyboard, focus, screen reader                                          | a11y rules + standard, `quality/accessibility-review`, accessibility-expert                                                                                                  |
| `api.yaml`           | `api/**`, `route.ts`, `services/**`          | API, endpoint, fetch                                                                      | `frontend/api`, `frontend/security`, `api/create-api-service`, `api/api-review`                                                                                              |
| `architecture.yaml`  | `features/**`, `modules/**`                  | architecture, refactor, module, coupling, migration, technical debt                       | `architecture/*` rules, architecture create-feature/split-feature/extract-module/reduce-coupling/migration-plan/technical-debt/dependency-upgrade skills, frontend-architect |
| `behavior.yaml`      | —                                            | behave, process, verify, keep it simple, test first, ментор/объясни/пошагово              | behavior policies (incl. read-context-before-work), frontend-mentor persona, teaching workflow, `/clarify-task`, `/mentor`                                                   |
| `clean-code.yaml`    | —                                            | clean code, code quality, code smell, чистый код, качество кода, читаемость, дублирование | `general/code-quality` + naming/best-practices/documentation, quality code-review skills, refactoring workflow                                                               |
| `context.yaml`       | —                                            | context, understand the project, clarify, requirements                                    | context policies, init/sync/context commands                                                                                                                                 |
| `debugging.yaml`     | —                                            | debug, bug, fix, error, не работает, ошибка, regression                                   | `general/senior-mindset`, debugging skills (process, root-cause, debug-explainer), frontend-mentor persona                                                                   |
| `forms.yaml`         | `*form*.tsx`, `**/forms/**`                  | form, validation, submit, zod, react-hook-form                                            | `ui/forms`, `react/create-form`, a11y + ui standards                                                                                                                         |
| `git.yaml`           | —                                            | commit, branch, rebase, merge, git, PR                                                    | git policies/rules, `git/git` standard + `git/git` skill, PR workflow                                                                                                        |
| `html.yaml`          | `*.html`                                     | HTML, semantic, markup, разметка, layout                                                  | `ui/html`, a11y rule, html/* skills (semantic layout, forms, native interactive)                                                                                             |
| `javascript.yaml`    | `*.js`                                       | JavaScript, vanilla, DOM, event, делегирование, localStorage, fetch                       | `frontend/javascript`, js/* skills (dom-performance, vanilla-patterns, browser-apis)                                                                                         |
| `markdown.yaml`      | `*.md`, `*.markdown`                         | markdown, README, docs                                                                    | markdown policy/rule, `markdown/format-markdown`, `/write-markdown`                                                                                                          |
| `nextjs.yaml`        | `app/**`, `pages/**`, `route.ts`             | Next.js, App Router, Server Component                                                     | `frontend/nextjs` + data-caching, nextjs create-*/seo skills, nextjs standard                                                                                                |
| `performance.yaml`   | `*.tsx/*.ts`                                 | performance, bundle, LCP, lazy, memo, re-render                                           | perf rule/standard, optimization skills                                                                                                                                      |
| `react.yaml`         | `*.tsx/*.jsx`                                | React, component, hook                                                                    | `frontend/react`, `frontend/hooks`, react create-*/data-fetching/tsx-jsx-editing skills, react + ts standards, react-engineer                                                |
| `refactoring.yaml`   | —                                            | refactor, рефакторинг, restructure, cleanup                                               | refactoring-specialist persona, refactor skills (react/css/types), refactoring rule, refactoring workflow                                                                    |
| `review.yaml`        | —                                            | review, audit, code review                                                                | code-reviewer persona, `quality/code-review`, review workflow                                                                                                                |
| `scss.yaml`          | `*.scss/*.sass/*.css`                        | SCSS, CSS, styles, responsive, BEM, стили                                                 | styling rules (incl. naming-methodology), scss skills (incl. naming-methodology), scss standard                                                                              |
| `security.yaml`      | —                                            | security, XSS, session, token, auth, secret                                               | security policies/rules/standard, `quality/security-review`                                                                                                                  |
| `seo.yaml`           | `layout.tsx`, `page.tsx`, `metadata.ts`      | SEO, meta, og:, canonical, sitemap                                                        | `ui/seo`, `nextjs/seo`, `seo/seo` standard                                                                                                                                   |
| `testing.yaml`       | `*.test.*`, `*.spec.*`, `tests/**`, `e2e/**` | test                                                                                      | `frontend/testing`, `testing/*` skills, `quality/test-review`                                                                                                                |
| `typescript.yaml`    | `*.ts/*.tsx`                                 | TypeScript, type, interface                                                               | `frontend/typescript`, `typescript/type-review`, `type-narrowing`                                                                                                            |
| `ui.yaml`            | —                                            | Figma, UI, UX, responsive                                                                 | `ui/*` rules, ui/figma/frontend-design skills                                                                                                                                |
| `marketing.yaml`     | —                                            | pricing, paywall, churn, ICP, positioning, JTBD, launch, competitor, тариф, отток         | growth-strategist persona, `marketing/*` skills (positioning, pricing, retention), `product/*` skills, documents release writers                                                 |

| `planning.yaml` | `--` | plan, architecture, scaffold, dependency, wayfinder, decompose, subtasks, разбить, подзадачи | `planning/*` rules, planning skills (wayfinder, writing-plans, task-decomposition), `planner` persona |
| `vue.yaml` | `*.vue` | Vue, Nuxt, Pinia, composable, реактивность | vue-engineer persona, `vue/*` skills (reactivity, composables, component-basics, state-management, ssr-nuxt), component/state workflows |
| `regexp.yaml` | `--` | regex, regexp, регулярки, ReDoS, lookahead, маска ввода | `regexp/patterns`, `regexp/safety`, `forms/validation`, javascript-expert |
| `algorithms.yaml` | `--` | алгоритм, Big-O, бинарный поиск, сортировка, структура данных, DFS/BFS | `algorithms/*` skills (complexity-structures, searching-sorting), senior-frontend-engineer |

## Guards

- Do not load more than ~3 triggers' includes per task; the framework is
  designed to stay lean (`policies/behavior/complexity-minimalism.md`).
- If no trigger matches, use the general rules + `personas/senior-frontend-engineer.md`.
- When adding a skill/standard/workflow, run `npm run validate` to keep the
  include references resolvable.
