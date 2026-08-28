# Changelog

## 1.3.1 (unreleased) — stack depth pass (HTML/CSS/JS + SCSS/React/Next)

### Added

- **Mentoring loop (debug explanations).** New `skills/debugging/debug-explainer.md`:
  mandatory mentor report for debugging — symptom → proven root cause →
  mechanism → fix rationale → recurrence guard ("a silently fixed bug is
  unfinished"). `skills/CONTRACT.md` step 8 (Report) now requires the
  teaching payload for debug tasks; `personas/frontend-mentor.md` rebuilt
  from template into real behavior (Teaching output section, guide-with-
  questions style); `rules/general/senior-mindset.md` gained "Teach While
  Solving". New `triggers/debugging.yaml` routes debug/bug/error tasks
  (debugging skills were previously unreachable by triggers) and pairs them
  with the mentor persona.
- **HTML layer (new).** `rules/ui/html.md` (semantic structure, forms,
  media/head discipline, anti-patterns) + skills `html/create-semantic-layout`,
  `html/forms-and-validation`, `html/native-interactive` (decision table:
  `dialog`/`details`/`datalist`/`popover` before ARIA) + `triggers/html.yaml`.
- **JavaScript layer (new).** `triggers/javascript.yaml` (vanilla/DOM tasks
  were not routed at all) + skills `javascript/dom-performance` (delegation,
  rAF, layout thrashing), `javascript/vanilla-patterns` (state/render
  discipline, teardown), `javascript/browser-apis` (storage/observers/
  permissions with fallbacks). `rules/frontend/javascript.md` enriched
  (AbortSignal wiring, batched DOM reads, error taxonomy).
- **Adaptive naming methodology.** `rules/styling/naming-methodology.md` +
  `skills/scss/naming-methodology.md`: detect → ask → record protocol across
  BEM / ITCSS / SMACSS / CUBE / utility-first / CSS Modules. Recorded into
  `context/stack.md` + `context/decisions.md`; wired into
  `standards/scss`, `personas/css-engineer`, styling trigger.

### Changed

- **CSS routing fixed.** `triggers/scss.yaml` now matches `**/*.css` and
  "CSS" keywords; `rules/styling/css.md` (previously dead — included by no
  trigger) is loaded, and modernized: `@layer`, `:where()`/`:is()`, logical
  properties, container queries, `:has()`, `clamp()`.
- **SCSS → modern Sass modules.** `rules/styling/scss-architecture.md` and
  skills `scss-architecture`, `reduce-specificity`, `theme-system`,
  `style-debug` enriched: `@use`/`@forward` (deprecated `@import` is a
  finding), `math.div()`, `@layer` cascade strategy, token-layer theming
  (SCSS vars = build-time, custom properties = runtime), FOUC-free theme
  bootstrapping.
- **Next.js rules expanded.** `rules/frontend/nextjs.md` (RSC boundaries,
  streaming/Suspense, parallel routes, Server Actions, env secrets) + new
  `rules/frontend/nextjs-data-caching.md` (fetch cache intent, revalidateTag/
  Path, tagged invalidation, optimistic mutations).
- **React data fetching.** New `skills/react/data-fetching.md` (RSC-first →
  TanStack Query, derived query keys, invalidation graph, cancellation).
- **TSX/JSX editing.** New `skills/react/tsx-jsx-editing.md` — safe edits of
  existing `.tsx/.jsx`: JSX-specific typing (events, refs, `ReactNode`
  children, generics, `ComponentProps<>`), rendering idioms (`&&` number
  trap, keys on fragments, spread order), hook-order/memo-boundary
  discipline and `.jsx → .tsx` conversion rules. Wired into `react.yaml`.
- Triggers `nextjs`/`react` include the new content + standards;
  `triggers/INDEX.md` updated (19 triggers).

## 1.3.1 (unreleased) — content honesty pass

### Fixed

- **Skills layer de-boilerplated.** 118 files that shared one generic 8-step
  workflow were collapsed into delta skills referencing the new
  `skills/CONTRACT.md` (canonical shared process). The 26 canonical v0.x skills
  with lazy "Skill reference for:" frontmatter got meaningful descriptions and
  their redundant body line removed. `npm run skillify` keeps new skills honest.
- **Standards consolidated 52 → 14.** All 51 seven-line stubs were replaced by
  one verifiable standard per subdomain (accessibility, architecture, git,
  javascript, nextjs, performance, react, scss, security, seo, testing,
  typescript, ui) with concrete requirements + executable verification steps.
  Triggers and commands referencing old paths were updated; `refscheck` still
  resolves 81/81 includes.
- **Playbooks scenario-specific.** 30/30 playbooks now carry per-scenario
  purpose, specifics and pitfalls (typed data in `scripts/scenarioify-data*.js`)
  instead of one shared generic body; the shared skeleton lives in
  `playbooks/README.md`.
- **Root↔subfolder template duplicates removed** (7 files); canonical versions
  stay under `templates/react/`, `templates/api/`.
- **Stale artifacts fixed**: `rules/README.md` version, `standards/README.md`,
  `templates/README.md`, `snippets/README.md`, `docs/foundation/ROADMAP.md` (now
  shows v1.0–v1.3 as done); dead table-check code removed from `mdcheck.js`.

### Added

- `scripts/simcheck.js` — content-honesty validator (stubs, lazy frontmatter,
  boilerplate sentinels, near-duplicate bodies), wired into `npm run validate`
  together with mdcheck/fmcheck/refscheck/yamlcheck.
- `scripts/count.js` + `npm run manifest` — regenerates `MANIFEST.json` counts
  so the README inventory can't drift.
- `package.json` with `validate` / `manifest` / `skillify` / `scenarioify`.
- `triggers/INDEX.md` — the index the adapters expect (was missing from repo).
- `context/decisions.md` — ADR log template with confirmed-from sourcing.

## 1.3.0

### Added

- **Backport of the enriched Cline-installation library** (~130 files) into the
  canonical layers:
  - new top-level layers: `checklists/` — 11 verification gates
    (`before-coding`, `before-commit`, `before-pr`, `before-release`,
    stack-specific: react, typescript, nextjs, accessibility, performance,
    seo, responsive); `examples/` — 7 scenario walkthroughs (admin-panel,
    authentication, crud, dashboard, design-system, ecommerce, landing-page);
    `prompts/` — 9 utility prompts (find-bugs, generate-tests, explain-code,
    improve-code, optimize-performance…);
  - `rules/frontend`: `ai-behavior.md`, `ai-verification.md` and conditional
    stack rules `react-19.md`, `react-compiler.md` (apply only when the
    project actually uses those versions/plugins);
  - `skills`: +26 across api/architecture/debugging/nextjs/optimization/react/
    scss/typescript/ui (incl. `quality/production-review.md`);
  - `workflows`: +4 end-to-end processes placed into categories
    (`review/accessibility-audit`, `review/security-audit`,
    `development/project-bootstrap`, `release/release-process`);
  - `templates` (+14) and `snippets` (+9).

### Changed

- **45 rule files upgraded from thin canonical stubs to enriched versions**
  proven in practice: all of `rules/architecture/*`, most of
  `rules/frontend/*`, all of `rules/general/*`, `rules/styling/*`,
  `rules/ui/*`; `personas/senior-frontend-engineer.md` extended with the
  Working Mode contract (plan → code → verify → review).
- Adapters re-branded to v1.3; MANIFEST counts updated.

## 1.2.0

### Changed

- **Canonical library unpacked to the repo root** — `releases/v0.1–v0.9`
  dissolved into top-level layers: `rules/` (47), `standards/` (52),
  `personas/` (21), `skills/` (+119, now 126), `workflows/` (+41, now 45),
  `playbooks/` (31), `templates/` (29), `snippets/` (42). All 405 files moved
  losslessly; root versions won for the two improved v1.1 skills
  (`skills/scss/animations.md`, `skills/scss/responsive-layout.md`).
- Foundation docs from `v0.1-foundation` kept under `docs/foundation/`;
  `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` promoted to repo root.
- Every `triggers/*.yaml` include ref now resolves literally against root
  layers (audit: 89/89). Fixed `git.yaml` → `release/pull-request`,
  `forms.yaml` → `ui/figma-handoff`; removed phantom refs in `markdown.yaml`
  (`writing/markdown-style`, `writing/write-context`, `writing/markdown-quality`).
- Validators: `mdcheck.js` extended to all 13 layer dirs (420 md files;
  single-H1 rule scoped to authored layers + v1.1 skills), `fmcheck.js`
  skips index READMEs, `scripts/releases-mdcheck.js` retired.

### Fixed

- `CHANGELOG.md` counts for v1.1.0 corrected to actual sizes (17 policies /
  17 triggers / 18 commands).

## 1.1.0

### Added

- Policies layer (`policies/*`) — 17 non-negotiable constraint files.
- Triggers layer (`triggers/*.yaml`) — 17 topic routers (api, nextjs, react,
  review, scss, testing, typescript, ui, **performance, security, accessibility,
  forms, git, seo**, **behavior, context, markdown**).
- Context layer (`context/*.md`) — 8 fill-in templates for project facts.
- Commands layer (`commands/*.md`) — 18 expanded `/`-style task entry points.
- Adapters for Cline, Cursor, Codex, **Claude Code, Gemini CLI** — unified
  runtime-model mapping.
- Context-driven commands: `/init-context`, `/sync-context`, `/clarify-task`.
- Context workflows: `workflows/analysis/{init-context,sync-context,clarify-task}.md`.
- Context policies: `policies/context/{context-truthfulness,clarify-policy}.md`.
- Runtime model begins with **Understand / Clarify**; added `triggers/context.yaml`.
- Sourcing markers (`confirmed from:` / `needs human`) across `context/*.md`.
- Markdown authoring: `policies/markdown/*`, `rules/general/markdown.md`,
  `triggers/markdown.yaml`, `commands/write-markdown.md`, `docs/markdown-style.md`.
- Documentation command: `/write-docs` + `workflows/writing/write-docs.md`
  (docs from confirmed context, not invention).
- Agent-behavior policies: `policies/behavior/{anti-sycophancy,
  complexity-minimalism, verification-before-completion, test-driven}.md`
  + `triggers/behavior.yaml`.
- `/debug` upgraded to systematic root-cause (reproduce → isolate → fix → verify).
- Frontend skills layer (`skills/ui/*`, `skills/scss/*`): `frontend-design`
  (anti-slop, distinctive aesthetic), `responsive-layout` (container queries,
  fluid type), `animations` (compositor/perf), `tailwind-theme-builder`,
  `web-artifacts-builder`, `shadcn-blocks`, `product-showcase` — wired into
  `triggers/ui.yaml`, `triggers/scss.yaml`, and `/create-page`, `/implement-figma`.

### Changed

- Expanded all `commands/` from one-liners to Behavior / Resources / Done-when.
- Gave `context/` files a concrete fill-in structure.

## 1.0.0 (base)

- Original framework distribution with v0.1–v0.9 releases (now unpacked in `releases/v0.1-foundation` … `v0.9-snippets`; archives and duplicate `Frontend-AI-Framework-v0.1/` removed).
