# Decisions (ADR log)

Record significant architecture and product decisions so the agent doesn't re-litigate
them or contradict them. This file is filled in by the user (`provided by user`) or
extracted during analysis (`confirmed from: <path>`), never invented.

## Fill-in template (ADR entry)

```markdown
## <title> — <YYYY-MM-DD>

- **Status:** proposed | accepted | superseded
- **Context:** why the decision exists (constraint / problem / trade-off).
- **Decision:** what was chosen, in one or two sentences.
- **Consequences:** what this enables and what it costs/forbids.
- **Source:** confirmed from: `<path>` | provided by user | needs human
```

## Example entries (project bootstrap)

```markdown
## CSS Naming Methodology — 2026-08-30

- **Status:** accepted
- **Context:** Need a consistent, grep-able naming convention for a large SCSS
  codebase with multiple developers. BEM provides clear structure and avoids
  specificity wars.
- **Decision:** Use BEM (`block__element--modifier`) for all CSS class names.
  No bare modifiers, no elements outside their block context.
- **Consequences:** Predictable class names, easy to search, no specificity
  escalation. Cost: longer class names, strict hierarchy rules.
- **Source:** provided by user

## Folder Structure — 2026-08-30

- **Status:** accepted
- **Context:** Project has distinct domains (auth, dashboard, admin) that evolve
  independently. Feature-based structure keeps related code colocated.
- **Decision:** Use feature-based folder structure: `features/<domain>/`
  containing components, hooks, services, types per domain.
- **Consequences:** High cohesion within features, clear boundaries. Cost:
  potential duplication of shared utilities (mitigated by `shared/` layer).
- **Source:** provided by user

## State Management — 2026-08-30

- **Status:** accepted
- **Context:** Need to manage both server state (API data) and client state
  (UI preferences, modals). Mixing them causes unnecessary re-renders.
- **Decision:** Use TanStack Query for server state, Zustand for client state.
  No Redux — the project doesn't need time-travel debugging.
- **Consequences:** Clear separation, automatic caching/refetching for server
  state, simple global store for client state. Cost: two libraries to learn.
- **Source:** provided by user
```

## ADR-001 — Canonical frontend stack for the framework — 2026-08-30

- **Status:** accepted
- **Context:** Framework must maintain a canonical stack for its own examples
  and self-bootstrapping templates so that every skill, standard, and example
  under `examples/` is internally consistent.
- **Decision:** React 19, TypeScript 7.x, TanStack Query 5.x, Zod 4.x,
  Vitest 4.x, npm, zero meta-framework. No Next.js, Tailwind CSS, or Radix UI.
- **Consequences:** Consistent examples, out-of-the-box `tsc --noEmit` and
  `Vitest` for type-check and behavior. Examples locked to one version family.
- **Source:** `docs/adr/001-canonical-frontend-stack.md` (ADR-001, Accepted)

## ADR-002 — Examples workspace dependency vendoring — 2026-08-30

- **Status:** accepted
- **Context:** The `examples/` workspace is self-contained and dependency-vendored,
  kept deliberately separate from the framework root (which stays zero-dependency).
- **Decision:** `examples/` is a showcase of patterns (data fetching, forms, auth),
  not a full application shell. It must not require a meta-framework to run or
  type-check.
- **Consequences:** `npm run test:examples` and `npm run type-check:examples` work
  out of the box. No external API runtime dependencies.
- **Source:** provided by user

## ADR-003 — README table count sync — 2026-08-30

- **Status:** accepted
- **Context:** The root `README.md` contains a skills/layers summary table that
  must stay in sync with `MANIFEST.json` and the skill layer counts.
- **Decision:** Regenerate or manually reconcile the `skills` count (currently 186)
  and layer summary table in `README.md` after every added/removed skill.
- **Consequences:** README stays accurate after every content change.
- **Source:** `README.md`, `MANIFEST.json`

## ADR-004 — Validation skill test suite expansion — 2026-08-30

- **Status:** accepted
- **Context:** The `skills/behavior/test-driven.md` skill defines test-driven
  development behavior for the framework; tests must cover all documented rules.
- **Decision:** Expanded test coverage for the skill layer: `node scripts/mdcheck.js` (script removed 2026-11 in #72 — superseded by `npm run markdown`)
  (structural markdown), `npm run validate` (manifest+drift guard), and the
  skill-level test runner (`node scripts/test/run-tests.js` — 345 pass, 0 fail).
- **Consequences:** All validation scripts exit 0; no remaining formatting or
  alignment diffs.
- **Source:** `scripts/mdcheck.js`, `package.json` scripts (`validate`, `manifest`, `test`)

## Referenced by

- `/clarify-task`, `/sync-context` — read before proposing architecture changes.
- `policies/architecture/change-policy.md` — a change that contradicts a logged
  decision requires either an explicit override or a new `superseded` entry.

## Rules

- Log decisions that affect architecture, API contracts, data ownership or
  performance/security boundaries — not implementation trivia.
- When superseding: mark the old entry `superseded` and link to the new one.
- Never rewrite history; append new entries.

## ADR-007 — Third skill in five thin layers — deepening #3 — 2026-08-30

- **Status:** accepted
- **Context:** Five thin layers each had 2 skills:
  `accessibility/` (implementation, testing), `behavior/` (incremental-delivery,
  test-driven), `git/` (git, rebase), `performance/` (measurement,
  resource-optimization), `seo/` (technical, content). Deepening cycle #3 adds a
  third skill to each layer without expanding framework scope.
- **Decision:** Add `skills/accessibility/mobile.md` (mobile touch targets,
  orientation, text scaling, voice control), `skills/behavior/review-cycle.md`
  (code review cycle: small PRs, checklists, actionable feedback, turnaround),
  `skills/git/cherry-pick.md` (cherry-pick for hotfixes and backports),
  `skills/performance/instrumentation.md` (RUM, web-vitals reporting, dashboards,
  alerts), and `skills/seo/migration.md` (SEO migration, 301 redirects,
  sitemap/robots updates, post-migration monitoring). Wire each into its trigger
  yaml (`triggers/accessibility.yaml`, `triggers/behavior.yaml`,
  `triggers/git.yaml`, `triggers/performance.yaml`, `triggers/seo.yaml`).
  Follow `skills/CONTRACT.md` and relevant policies; no new rules, standards, or
  personas invented.
- **Consequences:** Skill count 189 → 194; `MANIFEST.json` and `README.md`
  layer inventory regenerated via `npm run manifest`. `npm run validate` exits 0.
  No behavior change to existing skills.
- **Source:** 5 new skill files, 5 trigger yamls, `MANIFEST.json`, `README.md`

## ADR-006 — Second skill for `markdown/` thin layer — 2026-08-30

- **Status:** accepted
- **Context:** The `markdown/` thin layer had a single skill
  (`markdown/format-markdown.md`, surface formatting). Adding structure
  guidance completes the layer: one H1, heading hierarchy without skips,
  frontmatter, table of contents, internal links and anchors.
- **Decision:** Add `skills/markdown/structure.md` (Markdown Document Structure)
  and wire it into `triggers/markdown.yaml` alongside
  `markdown/format-markdown`. Follow `skills/CONTRACT.md` and
  `policies/markdown/markdown-policy.md`; no new rules, standards, or personas
  invented.
- **Consequences:** Skill count 188 → 189; `MANIFEST.json` and `README.md`
  layer inventory regenerated via `npm run manifest`. `npm run validate` exits 0.
  No behavior change to existing skills.
- **Source:** `skills/markdown/structure.md`, `triggers/markdown.yaml`,
  `MANIFEST.json`, `README.md`

## ADR-005 — Second skill for `seo/` and `git/` thin layers — 2026-08-30

- **Status:** accepted
- **Context:** The `seo/` and `git/` thin layers each had a single skill
  (`seo/technical.md`, `git/git.md`). Adding content-optimization and
  git-rebase guidance completes those layers without expanding framework scope.
- **Decision:** Add `skills/seo/content.md` (keyword + intent, heading hierarchy,
  E-E-A-T, freshness/maintenance, internal linking, cannibalization) and
  `skills/git/rebase.md` (rebase onto main, squash/fixup/amend own unpushed
  commits, conflict resolution, `--force-with-lease` safety). Wire both into
  `triggers/seo.yaml` and `triggers/git.yaml` respectively. Follow
  `skills/CONTRACT.md`; no new rules, standards, or personas invented.
- **Consequences:** Skill count 186 → 188; `MANIFEST.json` and `README.md`
  layer inventory regenerated via `npm run manifest`. No behavior change to
  existing skills. Merged squash-merge as PR #70 into `main`.
- **Source:** `skills/seo/content.md`, `skills/git/rebase.md`,
  `triggers/seo.yaml`, `triggers/git.yaml`, `MANIFEST.json`, `README.md`,

## ADR-008 — Profiling skill for `performance/` thin layer — deepening #4 — 2026-10-18

- **Status:** accepted
- **Context:** The `performance/` thin layer had 3 skills: measurement, resource-optimization, instrumentation. Deepening cycle #4 adds a fourth skill covering local
  profiling workflows that complement the measurement and instrumentation skills.
- **Decision:** Add `skills/performance/profiling.md` (local profiling: Chrome DevTools Performance panel, browser extension Profiler, Node.js --inspect, memory
  snapshots, Lighthouse CI local). Wire into `triggers/performance.yaml`.
- **Consequences:** Skill count 195 → 196; `MANIFEST.json` and `README.md` layer inventory regenerated via `npm run manifest`. `npm run validate` exits 0. No behavior
  change to existing skills.
- **Source:** planned from: `skills/performance/profiling.md`, `triggers/performance.yaml`

  PR #70
