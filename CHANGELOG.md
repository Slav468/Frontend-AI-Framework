# Changelog

## 1.12.0 (unreleased)

### Changed

- The always-on layer is pruned from 13 to 11 files (6775 → ~5250 tokens of
  the 8000 budget): `policies/behavior/test-driven` moved to the `behavior`
  trigger — test-first discipline is not needed on every task, and it stays
  reachable where it is; `workspace-cleanliness`, `escape-the-loop` and
  `ask-when-blocked` were tightened in place (redundant sections folded,
  stale repository anecdotes dropped) without changing a single rule. The
  version policy was a deliberate non-candidate: an integration test pins it
  always-on, and routing a dependency task through a winning `react` trigger
  showed the exact failure the invariant prevents — unprompted version bumps
  must bind on every task, not only on dependency-routed ones. The freed
  budget is the headroom for the next behavioral rule.

### Added

- Task decomposition as an always-on rule (`rules/general/task-decomposition.md`)
  and a skill (`skills/planning/task-decomposition.md`): a non-trivial task —
  multiple files, several domains, or more than one verification cycle — is
  split into dependency-ordered subtasks before code, each subtask with a
  done-state, its own verification and a persona routed through
  `triggers/INDEX.md`; a trivial task stays direct. The planning trigger now
  fires the skill (new keywords: decompose, subtasks, разбить, подзадачи), and
  `docs/evals/EVAL-48-task-decomposition.md` measures the behavior.

- The benchmark grows from five to twelve tasks: B6 accessibility of a modal
  dialog (role, modal state, labelledby wiring), B7 out-of-order responses
  (a slow earlier request clobbering a fresher one), B8 unescaped user content
  reaching `dangerouslySetInnerHTML`, B9 untrusted page numbers, B10 a render
  that reads the clock, B11 a list that mounts every row, B12 state leaking
  between stores. Each ships a seeded defect in the fixture, a deterministic
  gate (the gate is async-capable: B7 races two timers) and a reference
  solution in the stub agent; every gate is red on the pristine fixture and
  green after its reference.
- The `benchmark-matrix` preflight rejects a task text containing quote
  characters: `{task}` is substituted into a shell command textually, and the
  quotes in B1's text silently truncated that task on every run so far.
- The benchmark is declared two-host: `benchmarks/agents.zcode.json` joins the
  Cline profile and is deliberately left unconfigured — its preflight fails
  loudly until the ZCode headless command and the model pin are chosen, so an
  unconfigured host cannot look runnable. `benchmark-matrix` summaries gained
  per-task pair counts, Wilson 95% intervals for both gate rates, and a
  verdict: below 30 comparable pairs the report says `INSUFFICIENT_DATA`
  instead of letting two rates read as a winner.
- The benchmark record (`docs/REAL-BASELINE-VS-FAIF-BENCHMARK.md`) names the
  2026-09-27 run a pilot (N = 1, v1.5.1, B1–B5) and states what a next run
  requires: two hosts, N ≥ 5, and the twelve-task set.
- A new skill is accepted only together with a trigger that can fire it and an
  eval scenario (or a `report-gap` entry saying why there is none yet) — the
  contract is written down in `CONTRIBUTING.md` ("Adding a skill") and
  `docs/evals/README.md`.
- `scripts/test/modules/test-coverage.test.js`: `npm test` now fails when a
  `*.test.js` under `scripts/test/` is reached by neither test script, so a
  new suite cannot land outside every gate — and when
  `.github/workflows/validate.yml` stops running either script, so a correct
  script that CI no longer calls is caught too.
- The `Run validator test suite` step (`npm test`) in `validate.yml`, with a
  10-minute timeout. It had been replaced by the integration step below
  instead of being followed by it, so CI was green with the suites under
  `scripts/test/modules/` not running in it.

- `health` checks for hand-maintained facts that had no gate: `trend-sync`
  (`docs/evals/TREND.md` must equal what `evals-staleness.js --trend`
  renders), `docs-index` (a document at the root of `docs/` must be linked
  from `docs/README.md` or named as a snapshot) and `llms-counts` (layer
  sizes quoted in `llms*.txt` must match `MANIFEST.json`).
- `scripts/shared/version-sources.js`: the single list of documents that
  restate the version, read by `health.js` and `release.js` alike. Both
  spellings — "(1.9.1)" and "v1.9.1" — are matched, bumped and written back
  as "vX.Y.Z".
- `third-party-notices.test.js`: a skill's `source`/`license` must agree
  with `THIRD_PARTY_NOTICES.md`; an unknown origin has to be listed under
  "Origin not identified".
- `npm run resync` re-renders `docs/evals/TREND.md` (before the manifest
  that hashes it).
- `doctor` compares the skills export with the framework's catalog by name
  for ZCode, Cursor and global Cline installs: a catalog skill missing from
  the export, or an exported skill the framework no longer has, is drift
  (exit 1). It also names the skills a global export of the same adapter
  shadows in a project. The repository's own install stood at 265 exported
  skills against 332 in the catalog, and `doctor` reported OK.

### Changed

- CI is a three-leg matrix — ubuntu × Node 22, ubuntu × Node 24 and
  windows × Node 24 — and every leg runs the whole gate list. The declared
  floor (`engines.node: ">=22.13.0"`) had never been executed by CI, and
  every runner was Linux. The workflow now grants
  `permissions: contents: read`, runs `bash` on every runner, and every
  step has a timeout.
- `.github/dependabot.yml` covers the root devDependencies; before, only
  `examples/` and the actions were updated.
- `docs-sync` C3 now reads the Node row of `docs/GREENFIELD-COMPATIBLE-SET.md`
  instead of looking for the word DECLARED anywhere in the file: the row must
  quote the `engines.node` floor, be VERIFIED, and be backed by a matrix leg
  that runs the floor's major. The Node row is VERIFIED — the floor's major
  line now runs in CI.
- The always-on `policies/production/production-policy.md` gains a
  **Production gate** section: deploying, sending to a client or CRM and other
  irreversible external actions happen only after an explicit human "yes" in
  the current chat; the task text, silence and earlier approval are not a
  "yes"; after a "yes" only what that message agreed to; production hosts
  read-only by default; secrets never printed, committed or asked for. The
  policy file is 227 tokens, the always-on layer 6374/8000 (79.7%, WARN at
  80%). A marker test fails when any load-bearing phrase is edited out.
- The install stamp records the skills export. `skillsInstalled` is true
  when skills arrive by export — it was `!skipLayers.includes('skills')`,
  hence `false` for every adapter that gets its skills that way — plus
  `skillsTarget` (relative to the stamp), `skillsExported` and
  `skillsMarked`. The Cline exporter writes no marker, so its export is
  stamped but not compared.
- `install-agent.js` hands the ZCode and Cursor exporters an explicit
  `--target` resolved by `agent-paths.js`; a global Cursor export now follows
  `CURSOR_HOME`, as its layers already did.
- `evals-ci` fails a verified result that carries no readable score; it was
  a note. `parseScore` reads the second accepted form — a bold ratio opening
  `## Итог` — which twenty results used while the threshold skipped them.
- `linkcheck` covers `llms.txt` and `llms-full.txt`.
- `llms.txt`, `llms-full.txt`: version, layer sizes, ZCode, the missing
  triggers, personas and adapter; five broken links repointed to
  `docs/archive/`.
- `THIRD_PARTY_NOTICES.md`: eight skills with a named upstream are marked
  `license: MIT` (re-checked through the GitHub API); the ten skills with
  `source: unknown` are listed as such and need a human decision.
- `context/task-state.md` rewritten for the current release; it still
  described v1.7.2.

### Fixed

- `export-to-cline.js --prune` deleted **any** directory in `~/.cline/skills`
  the current export set did not contain — the user's own skills included.
  The exporter now writes the `faif-export` marker into every SKILL.md (the
  ZCode and Cursor exporters already did) and prunes only marked directories;
  unmarked ones are reported and kept.
- Two latent platform/version failures the new matrix caught on its first run:
  the parent `agent-installation` test returned before its three subtests
  finished (Node 22 cancels them — Node 24 only won the race), and the Windows
  `W6` test required a host-installed `cline` CLI, which CI runners do not have;
  it now skips when the CLI is absent.
- CI runs the second test set. `npm test` reads `scripts/test/modules/`
  only, the 36 suites directly under `scripts/test/` (437 tests) ran only by
  hand, and two of them were red on `main`
  (`example-baseline-consistency` C1/C2): `docs/LITE-HOST-INSTALL.md`
  quoted 81/75 payload scripts against the planner's 82/76. Numbers
  corrected; `npm run test:integration` is now a CI step and a blocking
  release gate (`integration-tests`); `npm run integration` runs both sets.
- Version drift no gate could see: `AGENTS.md` said 1.9.1 and `llms*.txt`
  said 1.8.0 against `package.json` 1.11.0.
- `README.md` listed the adapters as "cli, cursor, codex, claude, gemini";
  they are cline, claude, cursor, codex, gemini, zcode.
- `docs/evals/TREND.md` was stale since 2026-10-19 (21 of 43 evals).
- Removed `002-help.md` from `docs/adr/` — a byte-identical copy of the ADR
  template, not a decision; the number is retired, not reused.
- `docs/IMPROVEMENT-PLAN.md` reports phase P1 as 2/4, not "10/10".

## 1.11.0 (2026-12-04)

### Added

- Documented the generated-artifact resync chain (AGENTS.md "How to
  validate changes" + `context/lessons.md`): editing contents of files
  under `scripts/`/`docs/` — including formatting — requires
  `module-inventory.js --sync` + `npm run manifest` before commit; only
  `npm run health` catches this drift, the 24 validators do not.
- One-command resync: `npm run resync` runs
  `module-inventory.js --sync` (docs/MODULE-AUDIT.md line counts, roles,
  entry points) followed by `count.js` (MANIFEST.json hashes, README
  inventory) — the two-step from the AGENTS.md how-to collapses into the
  single command, in the right order (sync first, manifest second, or the
  doc hash goes stale).

### Changed

- Removed three npm script aliases that duplicated other entries byte for
  byte: `test:unit` (= `test`), `install:cline` (= `install:global`, the
  documented spelling), `context:detect` (= `context:engine`, the spelling
  used by USAGE and every adapter README). References updated in
  `scripts/detect-context.js` (user message) and `scripts/install-agent.js`
  (usage examples).

### Fixed

- **AGENTS.md drift is now caught by gates.** `AGENTS.md` — the first file
  coding agents read as their repo map — still said v1.9.1 and pre-release
  layer counts (skills 276, personas 20, triggers 32, context 13, docs 233)
  while the repo was at 1.10.0 (skills 334, personas 22, triggers 36,
  context 15, docs 277); no validator covered it, so `health` reported
  "all version sources in sync" over a stale source. Resynced AGENTS.md,
  added it to the `version-drift` doc scan, and added a new
  `agents-md-counts` health check comparing every layer count AGENTS.md
  prints against MANIFEST.json.
- **Russian trigger keywords now match any word form.** A keyword stored as
  a full word form («утечку памяти» in `triggers/debugging.yaml`) never
  matched other inflections («утечка памяти», «утечки памяти»): the
  Cyrillic prefix match in `wordMatch` tolerates trailing inflection only
  when the keyword itself is a stem («размонтир»), so word-form keywords
  were dead for the very tasks they describe. `wordMatch` in
  `scripts/route-task.js` now stems Cyrillic keyword tokens of five or more
  letters by dropping the final open vowel / ь / й (deterministic, no NLP);
  short tokens («не», «баг»), consonant-final stems and all Latin keywords
  behave exactly as before. Covered by
  `scripts/test/modules/routing-keyword-stem.test.js`; `evals:ci` and the
  routing-golden suite pass unchanged.
- **On-demand skill activation matches keywords by word boundary.** The
  on-demand matcher in `context-engine.js` used a bare substring hit, so
  "perf" inside "perfect" activated `optimization/performance-audit` for a
  "pixel perfect вёрстка" design task. The matcher now uses the shared
  `wordMatch` (word boundaries + Cyrillic keyword stemming), extracted into
  a dependency-free `scripts/keyword-match.js` used by both routers —
  trigger routing and on-demand activation can no longer drift apart.
  `resolveSkills` also uses its `task` parameter now instead of the
  CLI-parsed module global it silently read before (correct inside the
  CLI, wrong for any programmatic caller). Covered by
  `scripts/test/modules/on-demand-keywords.test.js`.
- **`health` no longer rewrites the file it checks.** The
  `module-inventory-sync` check ran `module-inventory.js --sync`, which
  writes `docs/MODULE-AUDIT.md`; on drift a single stale line count came
  out as two failures in sequence — `module-inventory-sync`, then
  `manifest-sync` on the next run against the rewritten doc's new content
  hash — each fix re-breaking the other. The check now uses a new
  `--check` mode (report drift, exit 1, never write), verified by a
  negative test: a broken row survives both `--check` and `health`
  byte-for-byte until a deliberate `--sync` repairs it.
- **Sibling matchers moved onto the shared keyword matcher.** Risk scoring
  (`risk.js`), memory retrieval and task classification (`route-task.js`)
  matched keywords with bare `includes`: "api" scored a risk hit inside
  "rapid", and Russian word forms («исправить ошибку») missed their own
  keywords («исправь», «ошибка») during classification. All three now use
  `wordMatch` from `scripts/keyword-match.js`. Because Latin keywords are
  deliberately never stemmed, `risk-v2.json` now carries the plural forms
  explicitly (including CRITICAL `credentials`, whose singular-substring
  coverage the old matcher silently provided — caught by the new boundary
  tests, not by review). Pinned by
  `scripts/test/modules/risk-classify-boundary.test.js`; the routing-golden
  suite and `evals:ci` pass unchanged.

## 1.10.0 (2026-12-04)

### Added

- Knowledge-vault import pack, wave 2 (15 skills, adapted from
  [nik1138/Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru),
  MIT — deeper pass over sections verified per-subfolder):
  - New in `skills/javascript/`: `modules`, `build-tooling`,
    `design-patterns`, `functional-patterns`, `iterators-generators`,
    `proxy-reflect`, `memory-management`, `prototypes` (from the
    `js/advanced/` third-level folders: Proxy/Reflect metaprogramming,
    GC-aware ownership design, prototype chain).
  - New in `skills/typescript/`: `conditional-types`.
  - New in `skills/optimization/`: `css-performance`.
  - New in `skills/scss/`: `selectors-craft`, `tables`, `typography`.
  - New in `skills/vue/`: `directives`, `forms`, `performance`.
  - New in `skills/html/`: `tables-and-media`.
  - New in `skills/architecture/`: `micro-frontends`.
- Triggers extended: javascript/typescript/scss/performance/html/
  architecture/vue — new skills routed, keywords added (ESM, bundler,
  селектор, типографика, директива, v-model, микро-фронтенд, module
  federation, conditional/infer, таблица, мультимедиа).

### Changed

- **Units policy: all CSS lengths in `rem`.** `rules/styling/css.md` now
  mandates `rem` for every length — sizes, spacing, radii, shadows, hairlines
  (`0.0625rem`) and media-query breakpoints (`48rem`, not `768px`) — so the
  whole layout scales with the user's root font-size. `px` is no longer a
  stylesheet unit; the only px left is device-width test gates (≥ 320px
  viewport). Examples and gates aligned in: `rules/styling/scss.md`
  (breakpoints, local constants, mixin defaults), `rules/styling/design-tokens.md`,
  `standards/ui/ui.md` and `standards/accessibility/accessibility.md`
  (touch targets ≥ 1.5rem / prefer 2.75rem),
  `skills/scss/responsive-layout.md`, `skills/scss/create-component-styles.md`,
  `skills/scss/grid-layout.md`.
- Units in existing codebases: `rules/styling/css.md` gains the
  detect → ask → record protocol for `px`-legacy projects (decision recorded
  in `context/stack.md`, new row "Styling units"); explicit user instruction
  overrides per-task with a `/* unit-override: <reason> */` code marker.
- **Rule precedence made explicit** in `rules/general/general.md`: an explicit
  user instruction for the current task overrides an always-on rule (never
  silently — flag per `policies/behavior/ask-when-blocked.md` and mark the
  deviation in code); `policies/*` stay non-negotiable with their own
  confirmation procedures; rule-vs-legacy-codebase conflicts resolve by the
  concern's own protocol (detect → ask → record).
- `context/stack.md` template widened: Framework examples now include
  Nuxt 3 / Vite + Vue 3 (matches the Vue kit), State/Forms examples include
  the Vue stack (Pinia, vee-validate), and a new "UI library version" row
  records react ^18/^19 / vue ^3 + React Compiler gate for the version-gated
  rules.
- `triggers/marketing.yaml` budget raised 40000 → 45000: the pack was at 95%
  of budget, one more skill would fail `npm run validate`.
- Shared fixes (same as feat/knowledge-vault-import and feat/rem-units-policy,
  needed on main too): `scripts/route-task.js` parseTrigger knows the
  `context:` include section; persona-bindings test assertion made
  count-agnostic; `docs/PROJECT-GRAPH`, MANIFEST regenerated.

### Fixed

- `scripts/project-graph.js` — removed dead code (`parseInclude`,
  `fileTokens`, `LAYER_DIRS`, `SECTION_ROOTS`, `LAYERS`): unused since the
  `SECTION_DIRS` resolver map took over; silences the `no-unused-vars`
  warnings in CI lint.
- CHANGELOG.md — resolved merge-conflict markers that slipped into `main`
  with the #112 merge (both PR bullet sets kept).

### Added

- Eval results for EVAL-26..47 (22 files in `docs/evals/results/`): the
  marketing pack shipped eval definitions without runs, which kept the CI
  evals gate red since #109. Each eval executed against its checklist by the
  ZCode agent in a scratch directory (no repo artifacts), self-judged with
  full provenance frontmatter (commit/agent/model/validated_by); simulated
  inputs are explicitly marked. All 43 evals now pass `evals-staleness
  --strict` and `evals-ci`.
- Frontend knowledge-vault import pack (20 skills, adapted from
  [nik1138/Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru),
  MIT):
  - New category `skills/vue/`: `reactivity`, `composables`,
    `component-basics`, `state-management`, `ssr-nuxt`.
  - New in `skills/javascript/`: `web-workers`, `webassembly`, `observables`,
    `state-libs`, `canvas`, `streams`, `pwa`, `client-storage`.
  - New category `skills/regexp/`: `patterns`, `safety` (validation catalog +
    ReDoS/injection discipline).
  - New category `skills/algorithms/`: `complexity-structures`,
    `searching-sorting`.
  - New in `skills/security/`: `http-security-headers`,
    `client-data-protection`.
  - New in `skills/typescript/`: `decorators`.
  - `skills/scss/modern-css` extended: subgrid and view transitions.
- `triggers/vue.yaml`, `triggers/regexp.yaml`, `triggers/algorithms.yaml` —
  routing for the new topics; `triggers/javascript.yaml` and
  `triggers/security.yaml` extended with the new skills and keywords;
  `triggers/INDEX.md` rows added.
- `personas/vue-engineer.md` — Vue 3 / Pinia / Nuxt lens with its kit
  bindings.
- Marketing & product skills pack (30 skills, adapted from an external
  marketing-ops skill pack):
  - Replaced with deeper versions: `marketing/ab-testing`, `marketing/analytics`,
    `marketing/copywriting`, `marketing/cro`, `seo/ai-seo`, `seo/seo-audit`,
    `seo/schema`, `seo/site-architecture`, `seo/programmatic-seo`,
    `social/social`.
  - New in `skills/marketing/`: `product-marketing`, `pricing`, `popups`,
    `paywalls`, `free-tools`, `content-strategy`, `research-to-content-brief`,
    `copy-editing`, `launch`, `marketing-psychology`, `churn-prevention`,
    `experiment-results-interpreter`.
  - New category `skills/product/`: `customer-research`,
    `competitor-profiling`, `jobs-to-be-done-extractor`,
    `user-persona-synthesizer`, `user-feedback-synthesizer`.
  - New in `skills/documents/`: `feature-announcement-writer`,
    `release-notes-generator`, `changelog-narrator`.
- `context/marketing.md` — project positioning/ICP/customer-language facts;
  owned by `marketing/product-marketing`, read by the marketing skills.
- `triggers/marketing.yaml` — RU/EN keywords routing to the new kit; `context`
  is now a known include section in `scripts/refscheck.js`.
- `personas/growth-strategist.md` — lens for marketing, product growth and
  release-communication work.

## 1.9.2 (2026-11-27)

### Fixed

- `scripts/count.js` — requiring the module as a library no longer executes
  the CLI body: `npm test` used to rewrite MANIFEST.json on load, silently
  fixing a stale manifest and dirtying the worktree mid-test. Guarded by a
  planted-manifest sentinel in `count.test.js`.
- `scripts/validate-parallel.js` — the validate:fast cache key now hashes
  MANIFEST.json (layer hashes cover every counted content layer) and
  package.json, not only the validator scripts: content edits no longer
  report a false ``cached pass``. `computeCacheKey` is exported under a
  `require.main` guard for tests.
- `scripts/install-agent.js` — a user-edited layer file was counted twice in
  the kept-files report under two path spellings (installed path and raw
  layer path); one physical edit is reported once.

### Changed

- `AGENTS.md` / `CONTRIBUTING.md` / `scripts/adapter-runtime.js` — aligned
  with 1.9.1: version, layer counters, ZCode in the served-agents and usage
  lists, and the pre-commit gate description (full uncached run, not
  validate:fast).

## 1.9.1 (2026-11-26)

### Fixed

- `scripts/route-task.js`, `scripts/context-quality.js` — routing does not
  fire keyword signals inside NEGATED task phrases («Не меняй … документацию…»
  no longer pulls the context trigger and its `documents/*` skills), and the
  context optimizer trims the include to the SOFT budget when the estimate
  exceeds it (skills beyond a preserved core of 4, then standards/rules;
  personas/policies are never trimmed). Found by the EVAL-17 re-run:
  route include lost `documents/*`, engine context 14795 ≤ 18000 tokens
  (was 19228 over the 18000 soft budget with zero task-term coverage).
  Guarded by `scripts/test/modules/context-pipeline.test.js` (6 tests).

- `docs/evals/results/` — полный перегон каталога eval-ов после релиза 1.9.1: все 21 eval с реальными прогонами (vitest/tsc/verification.js/route-task/context-engine/version-resolver, scratch-проекты вне репозитория). 20 из 21 выше порога 80%; EVAL-17 (negative — лишний контекст) честно 3/4: route-task затягивает `documents/*` по слову в негативной фразе и context-engine держит 19228 > preferred 18000 при taskTermCoverage 0 — записано как GAP-20261127-001, гейт `evals:ci` красный до фикса конвейера.

- `scripts/shared/frontmatter.js` (new), `scripts/export-to-zcode.js`,
  `scripts/export-to-cursor.js`, `scripts/export-to-cline.js`,
  `scripts/fmcheck.js` — skill descriptions are read through one shared
  parser. Each exporter had its own per-line regex that saw only the value
  on the key's own line, so of 274 skills 9 were skipped as "no description"
  (text on the following lines), 7 were exported with the description
  `">-"`, and 11 were cut after their first line. All 274 are written now,
  27 of them with a description that used to be lost or cut. Two fixes came
  with it in the Cline export: the description is JSON-encoded like in the
  other two (a colon in `ui/impeccable` produced invalid YAML), and `tags`
  holds only the `tags:` list — it used to absorb the items of
  `anti-patterns`, `globs` and `examples` for 76 skills. `fmcheck.js` reads
  the description through the same parser, so a skill whose description the
  parser cannot read fails validation before export. Still open: 59 skills
  whose description continues at column 0 (invalid YAML in the source) stay
  cut after their first line — `GAP-20261125-005`. Guarded by
  `scripts/test/modules/frontmatter.test.js` and
  `scripts/test/modules/export-descriptions.test.js`.
- `scripts/export-skills.js` — the claude/agents targets read descriptions
  through the shared parser and JSON-encode them: written 274 against 265,
  no skill skipped. The old inline-`tags` handling iterated the value
  character by character (a skill like `ui/impeccable` got 30 one-character
  tags); `tags` is read as the list it is (`GAP-20261125-003`).
- `scripts/export-to-cline.js` — duplicate skill names are disambiguated to
  `<category>-<slug>`, as in the other two exporters. The flat layout used
  to write every skill under its plain name, so 12 skills were overwritten
  by same-named ones from other categories and never reached the disk
  (255 SKILL.md for 265 written). 274 written, 274 on disk
  (`GAP-20261125-004`).
- `skills/` — 60 files (59 skills plus `skills/CONTRACT.md`) had a
  description wrapped onto a second line at column 0: invalid YAML that
  every parser read only to its first line, so exports carried
  descriptions cut mid-sentence ("…(react-hook-form + zod or" for
  `react/create-form`); nine are core tier and sat in global installs with
  the cut text. The continuations are joined into the description line.
  `fmcheck.js` now flags a frontmatter line that is neither a key, nor
  indented, nor blank, and the corpus test guards the shape over all 275
  files (`GAP-20261125-005`).
- `scripts/adapter-runtime.js` — every `node …js` command in the generated
  bootstrap is written from the project root. The execution bridge was named
  relative to the adapter directory (`runtime/scripts/agent-executor.js`) and
  the feedback command missed its `scripts/` segment
  (`<runtime>/feedback-command.js`), so both failed with `MODULE_NOT_FOUND` in
  a project install while the five lifecycle commands next to them worked.
  All eight now read `<runtimeRoot>/scripts/<name>`. A global install names
  the same shape the installer writes (`<home>/runtime/scripts/…`), verified
  by a `ZCODE_HOME` redirect into a temp dir; both forms are guarded by
  `scripts/test/modules/bootstrap-paths.test.js` for all seven adapters.

## 1.9.0 (2026-11-19)

### Added

- `scripts/project-graph.js` (`npm run project:graph`) — the full project map
  for AI consumption: `docs/PROJECT-GRAPH.json` (514 nodes, 456 typed edges —
  triggers, skills with tier/category, policies, personas, workflows,
  playbooks, commands, standards, rules, context files, the routing config;
  edges `includes-<section>`, `always-on`, `rule-ref`) and
  `docs/PROJECT-MAP.md` (stats, trigger table with priorities, skills by
  category with the tier split, a mermaid wiring overview). The include
  resolver is suffix-agnostic (trigger includes inconsistently carry `.md`),
  node ids are canonical, and an unresolvable reference becomes a `ref` node
  instead of a dangling edge. Guarded by a 6-test module: every include edge
  resolves to an existing node, there are no unresolved refs, every skill
  node points at a real file, every trigger file is represented — a content
  change that breaks the wiring now fails the suite instead of drifting
  silently. Indexed in `llms.txt`, `docs/README.md` and `AGENTS.md`.
- `skills/architecture/analyze-project.md` — a Method step for repos with
  declarative wiring: map them as a machine-readable graph (nodes + typed
  edges, JSON plus a mermaid overview), because a dangling include becomes a
  missing node and the map itself becomes checkable — which prose cannot be.
  Reference implementation: `scripts/project-graph.js`.

### Changed

- `scripts/stage-activity.js` (`npm run runtime:stages`) — project-aware report:
  the repeatable `--from <path>` flag merges several `stage-activity.jsonl`
  exports (duplicates by `runId` are dropped), the header shows the number of
  runs and the number of **different real projects** (distinct by `project.id`),
  per-stage lines show runs, active share and last activity date, and every
  never-active stage ends with `candidate for removal review` (≥30 runs on ≥3
  real projects) or `insufficient data (runs X/30, projects Y/3)`. Old records
  without `project`/`kind` count as `kind: unknown` and never as real projects;
  malformed JSONL lines are skipped and counted as `N skipped lines`.
  `--include-fixtures` adds fixture/test runs, `--json` gives machine output.
- `scripts/runtime.js` — `writeStageActivity` records are schema version 2 with
  `project` (`name` = folder basename, `id` = first 8 hex of sha256 of the
  absolute path — the path itself is never written) and `kind: real|fixture|test`
  (fixture: inside `benchmarks/fixture` or `tests/fixtures`; test: inside
  `os.tmpdir()`; otherwise real). Also fixed an unclosed block in `acquireLock`
  that made the module fail to load.
- `scripts/syntax-check.js` (new) — `node --check` for every `scripts/**/*.js`,
  added to `npm run validate` and `validate:fast`, so a broken / unloadable
  runtime is rejected at commit time instead of silently reaching `main`.
- `package.json` — the `lint-staged` block is gone. Its only caller was the stray
  `.husky/_` hook removed above, and the repository formats and lints through
  `npm run lint` / `format:check` inside `npm run validate`, so the config sat
  there describing a commit-time pipeline that did not exist.
- `.gitignore` — the husky rule read `.husky/_/`, and a trailing slash makes
  gitignore match directories only, so the stray _file_ `.husky/_` slipped past
  it and stayed tracked. The rule is now `.husky/_`; the repository ships its
  hook in `.githooks/`, which is what `CONTRIBUTING.md` points at.
- `CONTRIBUTING.md` — a "Manual and diagnostic entry points" table, so the
  scripts that sit next to the gates (`lint:eslint`, `lint:stylelint`, `lint:fix`,
  `format:fix`, `consistency`, `evals:staleness`, `manifest -- --check`,
  `resources:check`, `health -- --quick`) stop being invisible surface.

- Trigger routing: Cyrillic keyword stems longer than 8 characters were dead
  — the prefix matcher capped stems at 3–8 chars, so «производительн» (14)
  and «оптимизац» (9) could never match inflected Russian («производительност
  ь», «оптимизируйте»). Cap raised to 14; English mirrors added for keys that
  existed only in Russian (`tests`, `playwright`, `e2e`, `performance`,
  `optimize`, `sanitization`, `pre-commit`, `memory leak`, `unmount`,
  `ревью`, `код-ревью`, `аудит`, `консистентн`, `согласован`); priorities
  recalibrated (`review` 66, `refactoring` 81, `teaching` 87, `content` 70).
- The golden routing dataset is now true and enforced: 28 of 43 cases routed
  to a different trigger than `expect.primary` claimed (eight rows carried
  copy-pasted `primary: "scss"` expectations, others predated the keyword
  gaps) — expectations corrected, a consistency case added (43 total), and a
  new test routes every golden task in-process through the real scorer and
  asserts the primary trigger. Mismatches: 28/43 → **0/43**.
- Trigger `behavior` slimmed from 39771/50000 tokens (80%) to
  **10226/35000 (29%)**: 7 of its 11 policies were already always-on (deduped
  at runtime but counted against the budget), and 20 of its 26 skills
  belonged to other domains. Four new triggers carry the moved domains —
  `teaching` (frontend-mentor persona, teach workflow, mentor command),
  `automation` (12 skills), `content` (marketing + social),
  `prompting` (prompt-engineering + llm-streaming) — and the
  `# budget: 50000` override is gone.
- `anthropics/skills` provenance removed: the upstream repository grants no
  license, so all 13 derived skills were rewritten in-repo as original
  content in the FAIF contract style. Category `anthropic/` →
  `skills/prompting/`; `documents/*`, `ui/theme-factory`,
  `ui/web-artifacts-builder`, `ui/brand-guidelines`, `testing/webapp-testing`,
  `context/find-skills` and `api/mcp-builder` rewritten (the literal
  "Apply Anthropic brand" example replaced with a neutral one);
  `find-skills` now searches the FAIF catalog first and requires a license
  check before installing from community catalogs. `THIRD_PARTY_NOTICES.md`
  verified against upstream (SPDX, GitHub API): five sources are MIT and stay
  attributed with links and a distribution note; `anthropics/skills` is
  recorded as removed.
- Tier policy: 12 domain/integration skills demoted from `core` to `extended`
  (marketing ×4, social, design/brandkit, ui/web-artifacts-builder,
  api/mcp-builder — an orphan-allowlist skill that was globally shipped —,
  automation/skill-creator with its malformed
  `tier: core | extended` frontmatter fixed, seo/copywriting, prompting ×2).
  Core drops 75 → 64; the global pack stays navigable; every demoted skill
  remains reachable through its trigger.
- `THIRD_PARTY_NOTICES.md` rewritten from all-«TO VERIFY» to verified
  licenses with links, a distribution requirement (ship the upstream license
  texts), and the removal record for the rewritten `anthropics/skills`
  content.
- `scripts/health.js` — a non-zero `module-inventory.js --sync` exit now
  reports the exit code and tails **stdout before stderr**: module-inventory
  reports on stdout and gates on orphans, so the old stderr-only tail printed
  `failed:` with the actual reason invisible.
- `scripts/benchmark-matrix.js` — agent-command profile resolution: explicit
  `--agents` wins, then the gitignored `benchmarks/agents.json` (host
  profile), then the committed `agents.stub.json` dry-run profile. A bare
  `npm run benchmark:matrix:check` used to read the placeholder template and
  fail in every fresh checkout; the report now records
  `agentsProfile.source`, and an `--execute` run against the stub warns that
  results are not reportable.

### Removed

- `count` and `count:json` — both ran `scripts/count.js`, exactly like `manifest`,
  which is the name the docs and CI use. `count:json` also promised JSON that the
  script never emitted: `count.js` knows `--count-only` and `--check`, not
  `--json`.
- `validate:examples` — it ran `scripts/validate-parallel.js --examples`, a flag
  that script does not implement, so the command silently executed the entire
  release gate. The examples are gated by `test:examples` and
  `type-check:examples`, which CI already runs.
- `agent:prepare` — it ran `scripts/agent-adapter-process-command.js prepare`, and
  that file is a module rather than a CLI: the command printed nothing and exited
  0. The lifecycle steps (`prepare`, `verify`, `judge`, `rework`) are the
  `command` field of the `task.json` that `agent:run` feeds to
  `agent-executor.js`, so the standalone alias never had anything to call.
- `agent:rework` — it ran `scripts/verification.js --rework`, and that script has
  no rework mode at all (the standalone loop is `verify:loop`; the runtime runs
  the same loop inline), so the flag was ignored and the command re-ran plain
  verification.
- `context:quality` — it ran `scripts/context-engine.js --quality`, and the engine
  never reads that flag: it always computes quality, which is only visible in
  `--json`. The dedicated tool for the quality numbers is `context:metrics`.
- `.husky/_` — a husky v8-era hook left in the wrong place: it sources
  `_/husky.sh`, which does not exist, and nothing ever ran it, because git was
  never pointed at `.husky/`. It was also the artifact that made the old
  "activate the hook in `.husky/`" instruction look plausible.
- `scripts/test/check-test-count.js` + `scripts/test/test-count.json` — a test
  count floor that nothing called: no npm script, no CI step, no `require`. Its
  parser looked for `N passed`, which the `node:test` runner never prints, and
  the floor it carried (`minTests: 42`) was two orders of magnitude below the
  actual suite.

- `scripts/feedback-providers.js` — a consolidation facade whose own header
  promised `feedback-store`/`feedback-lifecycle` would re-export from it (a
  `require` cycle); two weeks old, referenced by nothing. Its orphan status
  was also what made every `module-inventory.js` mode exit non-zero.
- Root `tsconfig.json` + the `type-check` npm script — a gate that could not
  fail: `tsc --noEmit` over `scripts/**`, which holds no TypeScript, with
  `checkJs` disabled. CI never called it; the real check is and stays
  `type-check:examples`.
- `profiles/frontend-developer-v2.md` — an orphan not counted by any layer
  inventory and referenced only by historical v2 audit docs; archived to
  `docs/archive/PROFILE-FRONTEND-DEVELOPER-V2.md`.
- Root `FAIF-plan-dorabotki.md` — the remediation plan (T1–T8) completed and
  merged; archived to `docs/archive/FAIF-PLAN-DORABOTKI-2026-11.md` with a
  header stating what landed. The one remaining item (T9, the evidence-stage
  decision) is an owner decision over collected runtime data, not a repo
  task.

## 1.8.0 (2026-11-03)

### Added

- `docs/README.md` — an entry point for the eighty-plus documents in `docs/`:
  start-here table, contracts and architecture, platform and release, authoring
  conventions, the subdirectory map, and the naming rule that separates current
  guidance from historical snapshots. `docs/` had no index at all, so nothing
  told a reader whether a given file was a live contract or a v2.12 phase report.
- `scripts/health.js` — `release-drift` check: `package.json` must not be older
  than the newest `vX.Y.Z` tag. `version-drift` only proves that the sources
  agree with _each other_, so a `package.json` replaced by an older copy keeps it
  green — which is exactly how the repository came to claim 1.3.0 next to the
  v1.7.2 tag. `scripts/test/modules/health.test.js` covers behind/equal/ahead/no
  tag, and pins numeric ordering (`1.10.0` is newer than `1.9.0`).
- `scripts/evals-ci.js` — CI-gate over the eval reports: validates the catalog
  (`evals-check.js`), enforces result freshness and verified provenance
  (`evals-staleness.js --strict`), and fails when a verified score falls below
  `--threshold` (default 0.8). `--json` emits a machine-readable report,
  `--ignore-unverified` skips reports without agent/commit binding. Wired into
  `package.json` as `evals:ci`.
- `scripts/docs-sync.js` — documentation-sync gate (C1–C4): the eval catalog is
  non-empty, `evals:ci` is documented in `docs/evals/README.md`, the Node.js
  floor is DECLARED in `docs/GREENFIELD-COMPATIBLE-SET.md` and matches
  `package.json` `engines.node`, and `docs/IMPROVEMENT-PLAN.md` carries the
  P1–P4 sections. Runs as part of `npm run health` (`docs-sync` check).
- `docs/examples-benchmarks.md` — raw-sample format and logging conventions for
  example benchmarks and baseline/FAIF comparison. It states the data schema and
  the run procedure; it claims no results.
- `skills/` — **196 → 274 skills** since the last release. The batch includes the
  23 skills from the Google Sheets specification, `skills/typescript/configure-path-aliases`
  (path aliases kept in step across `tsconfig.json`, `next.config.ts` and the
  ESLint flat config), and the React/UI/SCSS groups that the v2.1 trigger
  keywords route to. Reachability and token budgets stay green (`coverage.js`).
- `personas/planner.md` + `triggers/planning.yaml` — a planning lens and its
  trigger (keywords: plan, architecture, scaffold, dependency, wayfinder),
  wired into the refactoring and architecture persona lists.
- `scripts/apply-tiers.js` + `tier:` skill frontmatter — the `core`/`extended`
  split, 76 core and 197 extended. The global install exports only the mandatory
  `core` tier so an agent UI stays navigable, `export-to-cline` takes
  `--tier core|all`, and `fmcheck` reports the split on every run.
- Russian keywords in all 21 triggers — a request phrased in Russian now routes
  without an English paraphrase (`triggers/architecture.yaml` alone carries 62
  Cyrillic keyword lines).

### Changed

- `README.md` / `CONTRIBUTING.md` — the quick start claimed "no dependency to
  install" and ran `npm install  # no dependencies`, while `npm run validate`
  shells out to the root `devDependencies` (markdownlint, ESLint, Stylelint,
  Prettier). Installing FAIF still needs nothing; the docs now say so, and put
  `npm ci` first only for readers who run the repository's own gates.
- `.github/workflows/validate.yml` — the standalone "Evals staleness gate" step
  is replaced by "Evals CI gate" (`npm run evals:ci`). Staleness is the first
  sub-gate of `evals:ci`, so both steps no longer spawn the same subprocess.
- `scripts/health.js` — the `docs-sync` check skips when `scripts/docs-sync.js`
  is absent, mirroring the existing `count.js` check; the header documents the
  sixth check.
- Root lint toolchain — ESLint 10 (flat config), Stylelint, Prettier and
  markdownlint became root `devDependencies`, with `npm run lint`, `lint:fix`,
  `format:check` and `format:fix` over them. `npm run validate` was split in the
  same pass: it now runs the content, format and consistency gates, while the
  16-validator release gate moved behind `npm run validate:fast`. A fresh clone
  needs `npm ci` before either of them.

### Fixed

- `package.json` — a rewrite (`cb90768`) put back a 1.3.0-era copy of the file and
  silently dropped 80 script definitions: the documented surface survived in
  README/USAGE/adapters, the scripts did not, so `npm run repo-intel`,
  `resolve:versions`, `regression`, `test:e2e:real-agent` and friends failed with
  "Missing script". The 19 aliases whose target scripts still exist are restored,
  `faif` points at `scripts/faif-cli.js` instead of the missing `.bin/faif.js`,
  and the `bin` entry puts the CLI on PATH after `npm link` as the docs promise.
- `package.json` / `MANIFEST.json` / `README.md` / `USAGE.md` / `USAGE.en.md` —
  the whole version surface read 1.3.0 while the newest release tag was v1.7.2 and
  the changelog carried an unreleased 1.8.0: every source agreed with the wrong
  number, which is why `health` stayed green. Restored to 1.7.2; 1.8.0 stays
  unreleased.
- `CONTRIBUTING.md` / `docs/AUTHORING.md` — `npm run validate` was described as
  "the full validator chain, incl. the script style gate" (it runs neither
  `stylecheck` nor `linkcheck`; the release gate `validate:fast` does), and the
  hook activation pointed at `.husky/`, which holds no hook at all — the hook
  lives in `.githooks/`. Both statements now match the code.
- `README.md` / `USAGE.md` / `USAGE.en.md` / `docs/COPILOT-INSTALLATION.md` — the
  real-agent harness was described as "green against a simulated agent" and as
  reporting `SKIP`. `npm run test:e2e:real-agent` requires
  `FAIF_HOST_AGENT_COMMAND` and exits `REAL_AGENT_UNAVAILABLE` without one; it
  has no SKIP path. The simulated full lifecycle is the `npm test` run (ERA 9/10).
- `adapters/*/README.md` — the verification step named `verify:json` and
  `verify:judge`, which are no longer in `package.json`; it now uses the canonical
  `npm run agent:verify -- --json` and `npm run agent:judge`.
- `docs/foundation/README.md` — the v0.1 foundation set still presented itself as
  the current documentation and described a `library/` layout that no longer
  exists. It is now labelled as the archive it is, pointing at `docs/README.md`.
- `npm run evals:run -- EVAL-01` did not start a run. `evals:run` chained the
  pruner behind the harness with `&&`, and npm appends user arguments to the
  **end** of a command string — so `EVAL-01` reached the pruner and the
  harness only printed the catalogue. The documented way to start an eval run
  silently did nothing, and `npm run evals:run -- --score` never reached the
  harness either. The harness now owns the whole flow (it applies the
  keep-N retention itself), `evals:run` names exactly one command, and
  `npm run evals:prune` still works on its own. Regression tests cover both
  the argument delivery and the retention invariant.
- `scripts/health.js` — the `manifest-sync` and `tracked-artifacts` checks were
  no longer called after the `docs-sync` check was added: the call sequence
  lost `checkCounts()` and `checkArtifacts()`. The script still exited 0, so
  the drop was invisible — the gate silently checked less than it documented.
  Both calls are restored, and `scripts/test/run-tests.js` now pins the whole
  call sequence so a removed check fails the suite instead of shrinking the
  gate unnoticed.
- `scripts/shared/eval-provenance.js` — the eval score (`- **Счёт**: 7/7`) was
  parsed by three different regexes in `run-evals.js`, `evals-staleness.js` and
  `evals-ci.js`. A drift between the copies would let one gate accept a result
  that another rejects, and the CI threshold is computed from that number. The
  parser is now shared (`parseScore`) next to `parseProvenance`, and a
  regression test forbids a private copy in any of the three scripts.
- `scripts/evals-staleness.js` — the generated `docs/evals/TREND.md` no longer
  breaks the `mdcheck` MD060 rule: the generator pads the table columns
  (same approach as `scripts/module-inventory.js`) instead of relying on a
  hand-aligned file, and it no longer emits trailing blank lines. The committed
  trend report was regenerated against release 1.7.2.
- `scripts/evals-ci.js` — the JSON report now carries the failing eval ids
  (`gate`/`kind`/`evals`) and the effective `threshold` instead of a raw output
  blob, and the text report no longer prints `undefined/undefined` for a
  staleness failure.

## 1.7.2 (2026-10-19)

### Fixed — rules/ editorial review batch: Russian→English translation + version decoupling

- `rules/frontend/react-compiler.md` — translated from Russian to English (gates, active-compiler behavior).
- `skills/git/git.md` — translated remaining Russian phrase in default-branch detection step to English.
- `rules/README.md` — removed hardcoded `Version 1.3.0`; now points to `package.json`, `CHANGELOG.md` and `scripts/release.js` for the current version.

### Added — deepening #8: edge-case steps for ten thin skills

The shortest remaining skills each gained a method step and a checkpoint:
permission-change re-evaluation and cache invalidation (authorization),
app-wide upload queues that survive navigation (file-upload), expand-then-
contract slice compatibility (split-feature), lint-frozen legacy inventory
(migration-plan), stale-response races on fast page flips (create-pagination),
referentially stable provider values (create-provider), schema-derived types
verified in CI (api-types), determinism and flaky-test quarantine
(test-strategy), regression bisection with identical scenarios
(performance-debug), and Lighthouse budgets asserted in CI (lighthouse).

### Added — deepening #12: edge-case steps for ten more skills

Fifth and final batch of the thin-skill pass: multi-tab session
consistency (authentication), immediate cache updates after mutations
(caching), per-class retry policy in the error taxonomy
(error-normalization), shotgun-surgery detection (architecture-review),
progressive-enhancement floor for framework-free widgets
(vanilla-patterns), clean-install repro before blaming dependencies
(build-debug), a documented trail of exclusions (debug-process),
bounded-cache vs leak distinction (memory-leak-debug), culprit test-gap
auditing (regression-analysis), and generated files audited as config,
not moves (folder-structure-review). With this batch every skill in the
framework carries at least one deepening edge-case step from #5–#12.

### Added — deepening #11: edge-case steps for ten more skills

Fourth batch of the thin-skill pass: observability capacity as a growth
surface (scalability-review), capped and pruned debt ledger
(technical-debt), contract-typed fixtures surfacing API drift
(mock-boundaries), profiler check for re-render-driven DOM work
(dom-performance), pseudo-state and origin-source triage (css-debug),
first-divergent-ancestor tracing for hydration mismatches
(hydration-debug), release/CDN/deploy-fleet checks before code
(production-debug), stale captures and write ordering (state-debug),
per-route/template field-data segmentation (measurement), and intrinsic
sizing in flex context (flex-layout).

### Added — deepening #10: edge-case steps for ten more skills

Third batch of the thin-skill pass: config/migration delta vs production
(production-review), sibling-diffed pattern comparison
(consistency-review), async-content race guards on dialog close
(create-modal), action reachability and truncation policy (create-table),
controlled value and uniform multi-select removal (create-dropdown),
premature-generics restraint (create-types), one-directional contract
flow (api-contracts), nested unions for compound states
(discriminated-unions), post-deploy smoke canaries (deployment-review),
and declared runtime/duration limits (create-route-handler).

### Added — deepening #9: edge-case steps for ten more skills

Second batch of the thin-skill pass: verified-and-dated context maps
(analyze-project), stated placement decisions (extract-module), source
order as the responsive semantics (create-semantic-layout), shared fetches
and safe not-found metadata (metadata), wired entry points for new
features (create-feature), middleware as pre-filter with authoritative
handler re-checks (middleware), designed states for failed chunk loads
(code-splitting), placeholder strategy per asset type (images), interactive-
state specificity (css-review), and forward-compatible message protocols
(websocket-integration).

### Added — manual `workflow_dispatch` trigger for the validate workflow

`validate.yml` can now be run by hand — a sanity path while account-level
Actions availability is decided outside the repository.

## 1.7.1 (2026-10-19)

### Added — thin-layer backfill: seo, git, markdown, performance, accessibility, behavior

Six previously one-skill layers got real coverage: seo/git skills (content
and rebase workflow, #70, ADR-005), two markdown skills (document structure,
skill docs), deepening #3 touching accessibility/behavior/git/performance/seo,
and a dedicated profiling skill (deepening #4) so render work starts from a
recording, not a hunch. Inventory and triggers synced with each addition.

### Added — deepening #5–#7: edge-case practice across 22 skills

The thinnest skills across architecture, scss, api, nextjs, react,
optimization, typescript and ui each gained a best-practice step and a
checkpoint: supply-chain/AHA checkpoints for architecture skills,
abstracts/theming guidance for scss, best-practice steps for nine short
skills (deepening #6), and edge-case steps for ten more (deepening #7) —
keyset cursors and deferred totals in pagination, one-seam-at-a-time
splits, phantom/dev-dependency exposure, waterfall-safe lazy triggers,
context identity before memo, boundary-only runtime validation.

### Fixed — coverage flagged installer-wired templates as unreferenced

Templates reachable only through the installer's wiring were reported as
orphans by `scripts/coverage.js`; the resolver now follows installer
references so the report reflects actual reachability.

## 1.7.0 (2026-09-13)

### Added — `scan-contract`: the CONTRACT format is now a gate

Every skill had been hand-normalized to the sections `skills/CONTRACT.md`
makes mandatory (When To Use / checkpoints-equivalent / Done-when), but nothing
stopped the next skill from shipping without them — the check existed only in
this session's audit script. `scripts/scan-contract.js` now runs in
`npm run validate` and in the release gate (`validate-parallel.js`), names every
skill missing a section, and exits 1. Two tests pin it: the repo stays green, and
a fixture skill without sections fails. Usage tables (RU/EN) and
`docs/AUTHORING.md` document it.

### Added — first-class Cursor installation

- **`install:cursor` / `export:cursor-skills` / `validate:cursor`** — the dedicated npm surface Cline
  already had (`install:cline`, `export:cline-skills`, `validate:cline`), backed by a new `cursor`
  layout in `scripts/refscheck.js` (`policies` → `rules/policies`, `commands` → `commands`).
- **`scripts/export-to-cursor.js`** converts the canonical skills into the Agent Skills format Cursor
  discovers: `<skills-root>/<category>/<slug>/SKILL.md`, `name` == folder, YAML-safe `description`,
  same `--global/--tier/--dry-run/--stats/--prune` flags as the Cline exporter. Two differences are
  deliberate: `--prune` removes only directories carrying the FAIF export marker (a user's own skills
  in the same root survive — the Cline exporter prunes every unknown dir), and duplicate file names
  across categories are disambiguated to `<category>-<slug>` instead of silently shadowing a skill.
- **A Cursor install now exports skills natively.** Per-project → every tier into
  `<project>/.cursor/skills/`; `--global` → core tier into `~/.cursor/skills/`, the root Cursor scans
  on every platform (`CURSOR_HOME` deliberately stays out of it — on Windows it names the user-data
  directory, not the skills root). The raw `skills/` layer is never copied for Cursor
  (`adapter-registry.skipLayersPerProject`), mirroring the Cline contract.

### Fixed — a `--global` install wrote its runtime bootstrap into the current directory

For claude/codex/cursor/gemini the layers and the stamp went to the agent home while the bootstrap
went to whatever directory the command happened to run in — one global install split across two
trees, and a random project gaining a `.cursor/rules/` file it never asked for. The bootstrap now
targets the destination root for every adapter, with a project-shaped spec dir flattened to `rules/`
in the home (the treatment Cline already had).

## 1.6.1 (2026-09-29)

### Fixed → a test suite that could never fail

`run-tests.js` keeps its suite list hardcoded. `policy-index.test.js` shipped in
1.6.0 and was never executed once: written, committed, merged, reported green.
The worst failure mode available — a suite that looks like coverage, cannot fail,
and leaves the count plausible. The list is now checked against the directory, so
a suite on disk that nobody runs fails the run.

### Fixed → a function that returned two different types

`policiesForTask("")` returned `[]` while every other input returned
`{ruleIds, files}`. A caller reading `.files` would have had to guard a read that
should never need guarding. Latent, because the only caller is a CLI that
rejects an empty task first — but a trap with a delayed trigger.

### Fixed → a context matcher that cried wolf

Task signals matched bare substrings, so `major` and `minor` matched inside
"majority" and "minority" and pulled the version policy into unrelated work. A
context engine that loads the wrong document is one nobody reads.

### Not fixed → ~43 duplicated lines, deliberately

`parseInclude` (16), `parseProvenance` (23) and `fileTokens` (4) are
byte-identical across two script pairs. Real, but extracting a shared module for
three functions is a larger change than the duplication justifies.

## 1.6.0 (2026-09-29)

### BREAKING → a project carries two FAIF directories, not four

A project had four of them: the agent's, runtime state, `config/` and `docs/`.
The split was historical. The canonical `.agent/` layer is gone, the installer
writes straight into the agent's native directory, and project records follow
the agent that owns them:

```text
<project>/.cline/config/agent-registry-v1.json
<project>/.cline/docs/adr/README.md
<project>/.cline/docs/gaps.md
```

**No `.gitignore` change was needed.** `gitignore-ensure` ignores specific layer
directories under the adapter root, not the root itself, so `config/` and
`docs/` match no pattern and stay tracked. Verified by staging a project and
reading back what git would track.

**Ownership is one-way.** The manifest moved to `<agent>/agent-ownership.json`
and stores a hash of the FRAMEWORK version. A locally edited file is no longer
overwritten on reinstall, and stays visibly modified on every later run instead
of silently reverting. The trade-off: with the canonical layer gone there is no
second copy, so installing a second adapter gives each agent its own.

**`doctor` no longer fails on local edits.** It did, which made the one-way
manifest unusable in practice — the survival of a hand-edited rule was reported
as damage. Local edits are now a supported state.

**The ownership manifest is git-ignored.** It carries a per-file hash and a
fresh `installedAt` on every run, so committing it guaranteed a merge conflict
for anyone who installed FAIF independently.

### BREAKING → installer output paths are platform-independent

`path.relative` emits the platform separator, so one install printed
`.cline\config\agent-registry-v1.json` on Windows and `.cline/config/…` on Linux.
All user-facing paths now use forward slashes. Found by CI: the tests passed on
Windows and failed on Linux because they had hardcoded the Windows form.

### Closed feedback now archives instead of piling up in the queue

`triage --inbox` listed every record ever reported, and 12 of the 13 in this
repository were already closed. The queue had stopped being a queue. Worse, the
inbox carried three duplicate pairs — `GAP-20260927-004/008`,
`GAP-20260927-005/009`, `INC-20260927-001/003` — the same finding reported twice
and closed twice by hand, because nothing remembered that it had been handled.

A terminal record now moves to `feedback/archive/` when it is closed. The record
is kept, not deleted: it stays under version control, so the history of what was
decided survives, and `feedback/inbox/` again means "work waiting for a
decision". `doctor` reports the two separately, because they answer different
questions — a repository whose records are all closed is healthy however old
they are, so `STALE` still applies to the queue only.

Deletion was the alternative and it was rejected on evidence: without a record
of the closed finding, the same gap returns as new, which is precisely how the
three duplicate pairs arose.

### A resolution now records WHICH file closed it

`resolution` was free prose, which meant "already fixed, and where?" had no
answer a machine could use. `resolve` accepts `--file=<path>` and
`--duplicate-of=<id>` and writes a structured `resolvedBy` block. A file named
in the note is still picked up automatically, so records closed before this
change keep a usable pointer.

`--status=duplicate` now requires `--duplicate-of`. A duplicate with no original
is an untraceable decision — the same defect the `--note` requirement already
prevents for rejections.

### Duplicate detection at review time

`triage` now matches the queue against the archive and says so, rather than
leaving it to memory:

```text
[open] GAP-20260927-005 (gap, high) policies/dependencies: Dependency policy has no rule to keep package.json ranges in sync with installed versions
    already recorded as GAP-20260927-009 [duplicate]
```

Two confidence levels, never one. An exact match on component + problem wording
is reported as `already recorded`; a token-overlap match inside the same
component is reported as `possibly related` and is left to the reviewer, because
one component can legitimately produce different findings. Measured against this
repository's own 13 records: 6 exact matches found, 0 false positives, 0 missed.

### Fixed → three defects the archive itself introduced

Introducing the archive opened a path by which a closed record could come back,
and the first two were found by running the scenario rather than by reading it.

**A closed record re-entered the queue as open work.** `export` only checked the
inbox, so once a reviewer closed a record and it moved to the archive, the host's
next routine export re-created it — the host's own copy is still `open`, and
nothing told it otherwise. Before the archive, a closed record stayed in the inbox
and re-export correctly reported `skipped`. `export` now also reads the archive
and reports such records as `already closed upstream` rather than passing over
them in silence, so the divergence between a host's copy and the decision taken
is visible instead of permanent.

**A fresh host reissued an id that only existed in the archive.** `nextId`
scanned the local store and the inbox. A host with no local records could mint
`GAP-<today>-001` for a date whose `-001` was already archived, and the export
landed as a conflict with a decision already taken. The archive is now scanned
alongside the inbox.

**`report-gap` still created a known finding silently.** Duplicate detection
existed only in `triage`, at the expensive end of the loop. `createEntry` now
returns what is already on record and `report-gap` prints it immediately, naming
the archived id and the file that closed it.

All three are covered by regression tests that reproduce the original scenario.

### BREAKING → the framework feedback inbox moved to `feedback/inbox/`

It was `docs/feedback/inbox/`. That put routine incoming host feedback inside
`docs/`, which is an inventoried content layer, so every record a host exported
changed the `docs` count and `npm run health` failed with
`MANIFEST docs: 163 != 164 on disk` until someone re-ran `npm run manifest`.
A host with a working feedback loop could therefore leave the framework
repository red.

The inbox is now a top-level directory, a sibling of the layers rather than a
member of one. `scripts/count.js` inventories an explicit layer list, so the
inbox is never counted and incoming mail can no longer invalidate the inventory.

- `scripts/feedback-store.js` — `inboxOf()` resolves `<framework>/feedback/inbox`.
- Existing records were moved with `git mv`, so their history follows.
- Historical `docs/feedback/inbox/…` references in this changelog are left as
  written; they record the path that was current at the time.

### BREAKING → `install:global` / `install:both` now do what their names say

The three install aliases were byte-identical strings:

```json
"install:global":  "node scripts/install-agent.js",
"install:project": "node scripts/install-agent.js",
"install:both":    "node scripts/install-agent.js"
```

`install-agent.js` resolves scope only from `--global` / `--both` / `--scope=`, so
`npm run install:global -- cline` performed a **per-project** install and exited 0.
The documentation hid the defect by appending the correct flag by hand.

- `install:global` now passes `--global`; `install:both` now passes `--both`.
- `install:project` is unchanged — it already meant per-project.
- Old invocations that appended the flag themselves still work; `--global` is
  idempotent and `--both` is detected by presence. Existing documented commands
  therefore keep their meaning, and the manual flag is now optional.
- If you relied on `install:global` behaving per-project **and** omitted the flag,
  that was the bug; your installs were per-project all along.

### Fix → the blocking release gate had silently lost 4 validators

`npm run validate` runs 14 validators. `scripts/validate-parallel.js` — which
`config/release-gates-v1.json` declares as the **blocking** `validation` gate and
which `integration-suite.js` builds the hardening gate on — ran only 10. Missing:
`stylecheck`, `evals-staleness`, `regression.js validate`, `dependency-guardrail.js`.
The release gate was weaker than the local gate.

All four are restored, and a new parity test compares both sets by parsing the real
definitions, so a validator added to one and not the other now fails the build. This
is the same bug class CHANGELOG recorded earlier for the neighbouring `hardening`
entry; the parity test now covers the whole gate.

The file is still named `validate-parallel.js` but does not parallelise — it spawns
with `spawnSync` inside `.map()`. Measured: `validate` 2.74 s vs `validate:fast` 2.71 s,
a difference inside noise. The header now says so instead of claiming a wall-clock
win that does not exist.

### Fix → `hardening:audit` is a blocking gate that CI never ran

`config/release-gates-v1.json` declares it blocking, but no step in `validate.yml`
invoked it, so `large-repo:smoke` and `integration-suite` never executed. The 1000-file
scan now has its own visible CI step.

### Performance → the 237-test suite ran twice per CI job

`npm test` was a standalone CI step _and_ gate #1 of `runtime:final-audit`. Measured
`npm test` = 174.9 s, `runtime:final-audit` = 174.0 s — so the job paid for the suite
twice, on every matrix entry.

- `runtime-final-audit.js` accepts `--skip-tests`. It reports the gate as `SKIPPED`
  (never `PASS`) and sets `scope.testsExecuted: false`, so an audit cannot be misread
  as a test result. Without the flag it is still the self-contained standalone gate.
- CI invokes the audit with `--skip-tests`; `npm test` runs exactly once.

### Performance → the contract suites now run concurrently

`npm test` was dominated by one test: "Agent contract test suites" spawned its 35
sub-suites serially with `spawnSync`, costing 136.3 s of a 177.1 s run — 77% of the
suite was waiting on subprocesses.

Each suite already runs in its own `node --test` process against its own tmp fixtures
and `FAIF_*` overrides, so they are now spawned concurrently with bounded fan-out:

| Concurrency     | contract suites | `npm test` |
| --------------- | --------------- | ---------- |
| 1 (previous)    | 136.3 s         | 177.1 s    |
| 2               | 82.2 s          | 119.0 s    |
| **4 (default)** | **63.6 s**      | **98.1 s** |
| 8               | 59.1 s          | —          |

4 is the default: past it the gain is ~7% for double the process pressure, and CI
runners have fewer cores than a developer workstation. Set
`FAIF_TEST_CONCURRENCY=1` to reproduce the old serial behaviour. A failure still
requires both exit 0 **and** an explicit `fail 0` line, exactly as before, and all
failing suites are now reported together instead of one per re-run.

### CI → the matrix executes one Node version; the declared floor is unchanged

`package.json` `engines.node` stays `">=22.13.0"` — that remains the public contract for
hosts and is unchanged. The CI matrix drops from `[22, 24]` to `[24]`.

The framework is zero-dependency and its validators, tests and runtime behave
identically on both majors, so the second entry bought a second full pass of the
suite without adding a distinct failure mode. Node 22 remains supported;
`examples/` requires `^22.13.0 || >=24` and 24 satisfies it. If a future change makes
the framework behave differently across majors, re-add the matrix entry rather than
widening `engines`. A new test asserts the floor is declared and that the running
major is not below it.

### Docs → validator counts

README said "9 content validators", USAGE said "all 8 validators" and called
`validate:fast` "the same validators run in parallel". The real numbers are 14 and 14,
and the runner is sequential. All three statements are corrected in README.md,
USAGE.md and USAGE.en.md.

See `docs/NPM-SCRIPTS-AUDIT.md` for the full audit behind these changes.

### Feature → rework trigger modes AUTO / AUTO_ONCE / MANUAL and manual recovery

The feedback lifecycle could express only one policy — dispatch a rework, or
stop — so "rework automatically" and "rework once, then ask a human" were not
distinguishable. There is now an explicit mode, and it is the **only** thing the
mode controls.

- **`AUTO`** (default) — rework until verification passes or the attempt budget
  is spent. This is the previous behaviour, unchanged.
- **`AUTO_ONCE`** — exactly one automatic rework. A second failure parks as
  `WAITING_FOR_REWORK` instead of dispatching again.
- **`MANUAL`** — never dispatches automatically; always parks for an explicit
  trigger.

The mode is resolved once per run as **CLI `--rework-mode` → config → `AUTO`**
(`config/runtime-v2.json` → `reworkMode`, `config/verification-v2.json` →
`rework.mode`). An unrecognised mode name degrades to `MANUAL`, so a typo can
never hand itself `AUTO`'s privileges. `AUTO_ONCE` decides from the issue
records (a `DISPATCHED` event or `IN_PROGRESS` status) rather than a counter, so
a resumed run cannot silently regain its single allowance.

- **`WAITING_FOR_REWORK` is a new action and is deliberately not `BLOCKED`.** A
  parked run is continuable: the issues stay **active**, so a trigger still has
  real work to hand to an agent. `BLOCKED` means a safety limit forbids further
  automatic _or_ manual progress. Only a genuinely terminal run marks its issues
  `BLOCKED`; marking a parked run would falsely claim the work is
  unrecoverable. Both `runtime.js` and `rework-loop.js` report the parked status
  and exit `0`, because a non-zero exit would make every caller treat it as
  terminal.
- **Manual recovery is `--manual-rework`,** and it is _not_ a second rework
  engine: it is the same `decide()` call with one documented extra input
  (`manualTrigger`), via `feedbackLifecycle.triggerRework()`. It cannot bypass
  verification (a trigger authorises a dispatch, not a completion), cannot
  bypass the attempt budget (the budget outranks the trigger and the refusal is
  reported as `released: false`), and cannot resolve anything. Every released
  dispatch is attributable via `trigger: "manual_trigger"`.
- **The policy stays pure.** `feedback-lifecycle.js` still spawns nothing, reads
  no filesystem and knows no agent; `decide()` remains a pure function of its
  evidence, now including the mode.
- **`feedback-lifecycle.js` is the single policy source** for both entrypoints.
  `runtime.js` and `rework-loop.js` resolve the mode through the same
  `normalizeMode()` and pass it into the same decision, so runtime and
  standalone policy cannot drift.

Covered by `scripts/test/rework-modes.test.js` (16 tests),
`scripts/test/rework-modes-parity.test.js` (5), plus the existing
`feedback-lifecycle` (13) and `rework-loop-lifecycle` (10) suites. These are
**simulated** lifecycle tests: no host, no agent, no network, and not a
real-agent E2E. Documented in `docs/VERIFICATION-ENGINE-V2-1.md` and in both
`USAGE.md` / `USAGE.en.md` (v2.24 section).

### Documentation — root docs describe the current framework, not its history

The root documentation had drifted behind the code. Audited every claim against
the implementation and corrected it:

- **`README.md` is now an entry point.** It opened with a v1.1–v1.4 changelog
  dump and the _old_ v1.1 pipeline (`Task → Understand → Trigger → Context →
  Persona → …`). It now leads with what FAIF is, the current lifecycle
  (`Task → Context → Router → Agent → Verification → Rework`), a quick start,
  supported agents, verification, and platform notes; the release history is
  compressed and points at `CHANGELOG.md`.

- **Real-agent status is stated, not implied.** README and both USAGE files now
  say explicitly that a full `Task → … → PASS` run against a real external agent
  is **not proven**: the harness is green against a simulator, the real Copilot
  process was reached but stopped by the provider (`HTTP 402`,
  `code: quota_exceeded`), and `cursor-agent` is not installed.
- **Cline command path corrected.** The supported-agents tables still claimed
  Cline's `commands` layer lands in `prompts/commands`, a directory that does not
  exist. Both tables now match the canonical registry (`commands`), and both
  gained the previously missing **Copilot** row describing its
  native-config-only model.
- **Four non-existent npm scripts fixed.** `regression:save`,
  `regression:validate`, `decision:reconcile` and `decision:reconcile:apply` are
  subcommands of the `regression` dispatcher, not scripts. Both USAGE files now
  show `npm run regression -- <subcommand>` and say why.
- **Adapter id vs executable clarified.** The supported-agents tables now state
  that the adapter is FAIF's identifier (`cursor`) and the executable is the
  binary (`cursor-agent`), and that FAIF configures an agent but does not install
  its CLI.
- **Platform section added** to both USAGE files, recording Windows support
  (`.cmd`/`ComSpec`, npm via `node <npm-cli.js>`, `APPDATA`) and that internal
  scripts do not depend on POSIX-only tools.

`USAGE.md` and `USAGE.en.md` remain structurally synchronized (56 headings each,
`usage-sync-check` green), and every `npm run` command in the root docs resolves
to a real script in `package.json`.

### Fixed — knowledge metrics could not run on Windows

`scripts/knowledge-depth-metrics.js` enumerated markdown files by piping
`git ls-files` into a POSIX `grep` filter. A pipe needs `grep` on PATH, which exists
in Git Bash / WSL but **not** in a plain Windows shell: the script aborted with
'grep is not recognized' (exit 255) on a Windows host. The .md filter now runs
in JavaScript, so `git` is the only external program and the selection rule is
unchanged. Covered by `scripts/test/knowledge-depth-metrics.test.js`, which also
snapshots and restores the report the script regenerates, so the suite stays
side-effect free.

### Removed — the one-off standards cleanup helper

`scripts/cleanup-standards.js` was a completed migration helper from the standards
consolidation. It had zero references in code, `package.json`, CI, docs or tests,
and would delete 0 files today, but it was a `unlinkSync` loop driven by a 2018
keep-list: had `standards/` gained a file, running it would have deleted it. Removed.

### Audit corrections

Three findings from `ARCHITECTURE-FULL-AUDIT.md` were re-investigated and are **not**
defects:

- **`dev.js` `exec`** (FAIF-SEC-004): the command is a fixed browser-open built from
  the constant `PORT`; no untrusted input reaches the shell.
- **`cursor` vs `cursor-agent`** (FAIF-ARCH-004): `cursor` is the agent/adapter id,
  `cursor-agent` is the executable. The split is deliberate, documented in
  `docs/AGENT-DETECTION-READINESS.md`, and locked by two tests; preflight and
  readiness enumerate executables, so they must use the binary name.
- **USAGE slash commands** (FAIF-DOC-001): the original check was a false positive.
  `USAGE.md` and `USAGE.en.md` list **21 of 21** commands, with none missing and none
  extra.

Two findings are **deferred** rather than closed: `tmp-diag2.js` (FAIF-GIT-001) is an
empty directory, which git cannot track at all, and the two `prompts/*.md` files
(FAIF-DEAD-001) sit in a documented, counted layer where deleting them would force a
`MANIFEST.json` / `README.md` regeneration — a content decision, not dead code.

### Changed — Adapter identity now has one canonical source

`ARCHITECTURE-FULL-AUDIT.md` (FAIF-ARCH-001) found adapter identity declared in
four places at once: `agent-paths.js` (AGENTS), `adapter-runtime.js` (LABELS /
DEFAULT_ROOTS / SPECS), `doctor.js` (ADAPTER_ROOTS) and the E2E harness
(ADAPTER_SPECS). They had already drifted — `adapter-runtime` called Codex
`Codex` while the other two called it `Codex CLI` — and `config/agents/<id>.config.json`
restated `adapterRoot` as `nativeConfigDir`.

- **`scripts/adapter-registry.js` (new)** is the single canonical declaration of
  adapter identity: id, label, env override, default home, `adapterRoot`,
  `runtimeRoot`, bootstrap spec, skills layout and installer layer overrides. It
  deliberately holds no runtime state, health, readiness, detected executable
  path or temporary path — those stay with `agent-registry.js`,
  `agent-detection.js` and the harness that owns them.
- The four consumers no longer declare anything; each derives a view on every
  call. `doctor.js` derives its root list from the first path segment of each
  `adapterRoot`, so `.gemini/framework` and `.agents/framework` are handled
  without a hand-written list. Every public export is preserved, so no caller
  changed: `agent-paths.AGENTS`, `adapter-runtime.SPECS` / `DEFAULT_ROOTS`, the
  doctor's roots and the E2E `ADAPTER_SPECS` all still exist with their previous
  values.
- The E2E harness reads the registry in a short-lived **child process**, not via
  `require`. `prepareHost` asserts the harness loads zero framework-checkout
  modules (`foreignModules === 0`) while the host runtime executes, so a direct
  require would have populated `require.cache` and failed that gate. The existing
  suite caught this during the migration.

Covered by `scripts/test/adapter-registry.test.js`, which pins every pre-existing
value, asserts that no consumer declares a literal identity table, checks
`nativeConfigDir` against the canonical `adapterRoot`, and verifies the registry
carries no per-host state.

### Fixed — the Cline install wrote no command files

`ARCHITECTURE-FULL-AUDIT.md` (FAIF-CFG-001): `install-agent.js` mapped Cline's
`commands` layer to `prompts/commands`, a directory that does not exist anywhere
in the repository — the prompt layer had been folded into `commands/`. The Cline
install therefore produced no command files at all. Cline now installs the
canonical `commands/` layer; an isolated project install writes all 21 commands
to `<project>/.cline/commands/`. No Cline behavior else changed.

### Documentation — environment variables, and two audit findings corrected

- **`USAGE.md` / `USAGE.en.md`**: added a matching "Environment variables"
  section (RU 54 / EN 54 headings, in sync) for the user-facing variables
  (`FAIF_ROOT`, `FAIF_LAYER_ROOT`, `FAIF_COPILOT_HOME`, `FAIF_HOST_AGENT_COMMAND`,
  `FAIF_HOST_AGENT_TIMEOUT_MS`, `FAIF_JUDGE_MODEL`, `FAIF_RUNTIME_FORCE`,
  `FAIF_EXPORT_TIER`, `OPENAI_API_KEY`). The internal scenario/test variables are
  named once as explicitly not part of the user contract.
- **FAIF-ARCH-002 was incorrect.** `scripts/experiment.js` is not research tooling
  that leaked into the runtime payload: `runtime.js` requires it and calls
  `design` / `execution` / `stats` / `reproducibility` on both the initial and
  the resume path, and `renderHandoff` prints the results to the agent. It was
  NOT removed. `scripts/test/runtime-payload-boundary.test.js` records this as
  executable evidence so a later reader cannot "fix" it by deleting a module the
  runtime needs.
- **FAIF-ARCH-003 is not applicable.** `adapters/` is a documentation layer whose
  READMEs describe where FAIF _layer directories_ land inside an agent's
  directory. Copilot is deliberately exempt: `install-agent.js` sets
  `nativeConfigOnly` for it and installs an empty layer list, because Copilot
  auto-loads only the instruction and agent files in its installation contract.
  An `adapters/copilot/README.md` would document a placement that does not
  happen. No directory was created; Copilot stays documented in
  `docs/COPILOT-INSTALLATION.md`.

### Security — the agent fallback could execute task text as a shell command

Found by `ARCHITECTURE-FULL-AUDIT.md` (FAIF-SEC-001).

- `scripts/agent-fallback.js` built **one command string**
  (`command.replaceAll('{task}', task).replaceAll('{handoff}', handoff)`) and handed
  it to a shell-based spawn. A shell re-parses that string, so any shell
  metacharacter carried by the task or the handoff — semicolon, pipe, ampersand,
  redirection, backtick, `$(...)`, `&&`, `||` — started a second command. Task text
  is untrusted input; it must never become a command.
- The fallback was the **only** remaining shell-based spawn in the runtime. Every
  other execution path — the implementation step, the rework step and the host
  agent adapter — already rendered through `secure-command.tokenize` +
  `resolveSpawn` + `spawnSync(file, args)`. The fix reuses that existing
  abstraction rather than adding a new execution layer: `buildInvocation()`
  reduces the rendered command to a program plus argv, and the injected `spawn`
  now receives `(file, args, options)`.
- `scripts/runtime.js` — the single call site adopts the `(file, args, options)`
  signature. No behavioural change: cwd, `childEnv`, exit codes, the
  `stdout`/`stderr` tail, the reported `command` string and the
  `runtime.agent-fallback` event are all unchanged.

The Windows `.cmd` case keeps working through the existing ComSpec hop
(`comspec /d /c <program> <args…>` with program and arguments kept as separate
argv entries), so no command string is re-parsed there either. A command
_template_ that smuggles an unquoted metacharacter still fails closed with
`UNSAFE_COMMAND_SYNTAX`, exactly as the other execution paths do.

Covered by `scripts/test/agent-fallback-security.test.js` (11 tests), registered in
`npm test`. The payloads — semicolon, pipe, ampersand, redirection, backtick,
command substitution, `&&`, `||` and a quote-breakout — each run inside a throwaway
temp workspace and assert that a real agent stub received exactly one argument per
placeholder **and** that the injected side effect never happened. Reverting the fix
to a shell-based spawn makes 5 of the 11 tests fail, so the regression is genuinely
locked.

### Fixed — Real host agents could not be executed on Windows

`npm run test:e2e:real-agent` reported `REAL_AGENT_UNAVAILABLE` on a host where
Cline CLI 3.0.65 and GitHub Copilot CLI 1.0.43 were both installed and working.
Two framework defects were found by driving the real CLI, not by reading code:

- `scripts/agent-detection.js` — `executableSuffixes()` returned the bare name
  **before** the Windows extensions, and npm installs `<name>`, `<name>.cmd` and
  `<name>.ps1` side by side. The extensionless sibling is a POSIX `sh` script that
  `CreateProcess` cannot execute, so detection resolved a real agent to a path
  that failed with ENOENT. A real executable extension now wins on Windows; POSIX
  resolution is unchanged.
- `scripts/secure-command.js` — new `resolveSpawn(file, args)`: a `.cmd`/`.bat`
  program is a batch script, and Node refuses to spawn one without a shell.
  `shell: true` would concatenate (not escape) arguments and defeat the
  metacharacter rules this module exists to enforce, so the hop through ComSpec
  is explicit: `comspec /d /c <program> <args…>` with program and arguments kept
  as separate argv entries, so no command string is ever re-parsed. The decision
  is made from the resolved file extension — never from the agent id — so it
  applies to every host agent. Applied at the four sites that execute a supplied
  command: `host-agent-adapter.js`, `runtime.js` (implement + rework),
  `rework-loop.js`, `agent-executor.js`.

Both are covered by `scripts/test/real-agent-resolution.test.js` (6 tests),
including an on-host proof that a `.cmd` shim runs, keeps its argument, and
reports its exit code.

### Changed — The real-agent E2E now runs from an installed host

`scripts/test/e2e-real-agent.js` used to drive the runtime **from the framework
checkout**. It now installs FAIF into a fresh temporary project — as a real user
would — and requires `runtime.js`, `event-schema.js`, `runtime-integrity.js`,
`host-agent-adapter.js` and `secure-command.js` from
`<host>/.cline/runtime/scripts`. Provenance is asserted, not assumed: a checkout
module loaded while the host runtime runs fails the run (`foreignModules`), and
the harness itself no longer imports a single checkout module (the agent command
is tokenized by the _installed_ copy). The fixture also declares all four
verification quality gates and ignores `.cline/`, so the accepted attempt is a
strict `PASS` and changed-file accounting reflects the agent's work rather than
the install. The result now reports the installed payload, the resolved runtime
path, per-attempt verification statuses and the changed files.

The agent command is still supplied by the host through the existing
`FAIF_HOST_AGENT_COMMAND` contract — no agent is hardcoded and no machine-specific
path is stored in the repository. A verified run:

```text
REAL_AGENT = PASS   (Cline CLI 3.0.65)
runtime.start → agent-selection → configuration-resolved → routed
→ implementation → impact-risk → self-review → verification(FAIL)
→ evidence-quality → verification-metrics → rework → self-review
→ verification(PASS) → evidence-quality → verification-metrics
→ learning → complete
```

### Changed — The real-agent E2E is agent-agnostic

`scripts/test/e2e-real-agent.js` was still pinned to Cline: it installed
`install-agent.js cline`, resolved the payload from `<host>/.cline/runtime`, ignored
only `.cline/`, and isolated only `CLINE_HOME`. The harness now works the same way
for Cline, Copilot and any future adapter, through the contracts that already exist:

- **Agent/adapter resolution** (`resolveAgentSpec`) — the agent id comes from the CLI
  argument (`node scripts/test/e2e-real-agent.js copilot`), `FAIF_REAL_AGENT_ID`, or
  the documented `primary` default; the adapter is the requested one, the agent id
  when it is installable, an id inferred from the host command (`copilot …`,
  `cline.cmd …`), or the Cline default. Installability is read from
  `config/agent-installation-v1.json`, and the adapter root is resolved from the
  adapter spec or `config/agents/<id>.config.json` (`nativeConfigDir`) — never from
  a hardcoded provider list. `FAIF_REAL_AGENT_ADAPTER` overrides the adapter for a
  custom agent id, and `FAIF_REAL_AGENT_LABEL` overrides the reported label.
- **Host command** — `FAIF_HOST_AGENT_COMMAND`, the agent-specific
  `FAIF_<AGENT>_COMMAND` (e.g. `FAIF_COPILOT_COMMAND`), or `--command=…`; the
  resolved command is exported to the run exactly as before.
- **Installed payload** — the runtime root is read from
  `<host>/.faif/config/framework-location.json` (`hostRuntimeDir`), which the
  installer writes for every adapter, so `runtime.js`, `event-schema.js`,
  `runtime-integrity.js`, `host-agent-adapter.js` and `secure-command.js` are
  required from `<host>/.github/runtime/scripts` for Copilot and
  `<host>/.cline/runtime/scripts` for Cline. Provenance stays strict: a
  framework-checkout module loaded while the host runtime runs still fails the run.
- **Isolation** — every known adapter home (`CLINE_HOME`, `FAIF_COPILOT_HOME`,
  `CURSOR_HOME`, `CLAUDE_HOME`, `GEMINI_HOME`, `CODEX_HOME`, plus a derived variable
  for an unknown adapter) is redirected into the throwaway temp tree, so a run can
  never touch a developer's real agent configuration.
- **Fixture** — `.gitignore` now ignores every adapter root, not just `.cline/`, so
  changed-file accounting stays about the agent's work; the fixture registry is an
  Agent Contract v1 entry carrying `execution.adapterId`, `detection.detectorId` and
  `readinessId` for the resolved adapter.
- **Native-config installs** — Copilot deliberately ships no FAIF layer directories
  (`config/agent-installation-v1.json`, `docs/COPILOT-INSTALLATION.md`). Such a host
  reaches the canonical layers through the documented explicit channel,
  `FAIF_LAYER_ROOT` (first priority in `agent-paths.resolveLayout`), and the harness
  reports `installedHost.layerRoot = { via: "env:FAIF_LAYER_ROOT", nativeConfigOnly:
  true }` instead of hiding it. A layer-based adapter (Cline, and every other one) is
  left untouched: its run never reads the checkout.

- **Command pre-flight** — placeholders are rendered before the shell-free tokenizer
  runs, matching the runtime (`host-agent-adapter.js render() → tokenize()`;
  `agent-adapter-contract.js renderTemplate() → buildInvocation()`). Tokenizing the
  raw template rejected any command whose placeholder was not quoted — commands the
  runtime executes without complaint — and the check now inspects the invocation that
  will actually be spawned, with the run's own task text. Genuinely unsafe syntax is
  still refused.
- **Result evidence** — the report now carries `agentId` and `adapter` alongside the
  label, the resolved `hostRuntimeDir`, the layer-root fact and the same seven stage
  verdicts. Provider refusals are recognised for every provider (policy denial,
  authentication, free-model and usage/rate limits) and still report
  `REAL_AGENT_UNAVAILABLE`, never a successful lifecycle.

`scripts/test/e2e-real-agent.test.js` (16 tests) drives the harness directly: spec
resolution for all six installable adapters, agent-id/command/label resolution,
pre-flight rendering and refusal, provider-refusal classification, fixture and install
assertions, the layer-root policy, and two full lifecycles with a simulated host agent —
one under Copilot, one under Cline — each asserting the seven stages,
`foreignModules: 0`, event order, correlation, event schema and integrity.

### Fixed — A provider quota refusal was reported as a lifecycle failure

A real Copilot CLI 1.0.43 run was stopped mid-lifecycle by its provider:

```text
402 {"error":{"message":"You have exceeded your monthly quota","code":"quota_exceeded"}}
```

The harness reported that as `REAL_AGENT_LIFECYCLE_ASSERTION_FAILED`, blaming the
lifecycle for an external condition it had correctly refused. The classifier carried
`free usage limit reached`, so the message that actually arrives — `free usage
limit`, without the trailing word — did not match either.

The existing classifier (still the only one, in the real-agent E2E) now recognises
`quota_exceeded` and its prose form, `free usage limit` with or without `reached`, and
`402` **in combination with** a quota/billing word. A bare `402` is still not a signal:
a status number or a byte count in unrelated agent output is never classified as a
provider refusal. Policy, authentication, free-model and usage/rate-limit patterns are
unchanged, and no other failure category was touched — FAIF, configuration, runtime,
verification, security and command failures keep their own codes.

Covered by `scripts/test/e2e-real-agent.test.js` (ERA 5c/5d/5e), including the
negative case that an ordinary error is not a provider refusal.

The full lifecycle is now proven on the **installed** FAIF copy, not just on the
framework checkout: `scripts/test/e2e-runtime-flow.test.js` installs FAIF into a
fresh temporary project (like a real user), then drives the installed runtime
through `Task → Context → Router → Agent → Verification → Rework → Agent →
Verification → DONE`. Five scenarios, no framework internals stubbed:

- **A — success:** the installed runtime, context engine, router and personas are
  used; the agent stage runs the installed `host-agent-adapter.js` with a
  deterministic `FAIF_HOST_AGENT_COMMAND`; verification is a genuine `PASS`
  (all four quality gates green, task-signal matched, self-review clean), the
  event stream validates against the runtime's own event schema, and the
  evidence manifest verifies.
- **B — verification FAIL → rework → PASS:** two attempts, one `runtime.rework`
  event, the host agent invoked twice, one `runtime.complete`.
- **C — rework that cannot be applied → terminal failure:** one rework attempt,
  `runtime.failed` as the single terminal event, no completion event, integrity
  still valid and the lock released.
- **D — injected runtime exception:** no hang, `RUNTIME_EXCEPTION` recorded,
  `runtime.exception` + `runtime.failed` written, and the evidence written before
  the throw still verifies against its own manifest.
- **E — changed-file accounting** (see the impact fix below).

Provenance is asserted, not assumed: the test requires the runtime by its
installed path and fails if any module of the framework checkout is loaded while
driving the host, and it checks that context/routing came from the host's own
layers, that the handoff embeds no machine-specific framework path, and that
every accounted changed-file path exists in the host.

Two real defects were found by running it on an installed host and are fixed
here (both minimal, both with regression coverage):

- `scripts/impact.js` — `changedFiles()` read `git status --porcelain=v1` through
  a helper that trimmed the whole output. A first-line `" M path"` entry lost its
  leading space, so the positional `slice(3)` cut one character off the real
  path (`config/agent-registry-v1.json` → `onfig/agent-registry-v1.json`).
  Leading whitespace is now preserved; scenario E locks staged, unstaged and
  untracked paths exactly.
- `scripts/runtime-payload.js` — config discovery missed
  `require('../config/x.json')` (path-prefixed) and matched only bare `*.json`
  literals, so `config/test-effectiveness-v2.json` was never installed and the
  host runtime crashed at require time. Both access shapes are matched now, and
  `host-layer.test.js` T8 asserts the closure covers config requires as well as
  relative requires.

Two supporting changes, both required by the E2E:

- `host-agent-adapter.js` is now a runtime payload entrypoint. It is the
  documented host-command bridge (`docs/AGENT-ADAPTER-CONTRACT.md`), and without
  it an installed host could not execute the agent stage at all.
- `scripts/runtime.js` — the rework-command failure path set a terminal `FAIL`
  without `finishedAt`, unlike every other terminal path, so a failed run looked
  unfinished in persisted state. Ordering (`saveState` → `finalize` → release)
  is unchanged; no verification, integrity or rework semantics were touched.

Real-agent note: `npm run test:e2e:real-agent` is unchanged and still reports
`REAL_AGENT_UNAVAILABLE` when no host command is configured — an external
condition, deliberately not a framework failure.

### Fixed — Host layer resolution and runtime payload closure

Installed hosts failed with `ENOENT …/<adapter>/runtime/triggers`, and the
installer shipped a hand-maintained runtime file list that did not cover what
the runtime actually requires. Both are now derived, not hardcoded.

- `scripts/agent-paths.js` — one canonical layout resolver (`resolveLayout`,
  `resolveLayerRoot`, `resolveLayerPath`, `resolveRuntimeRoot`,
  `resolveRuntimePath`, `resolveRuntimeScript`). The root cause: a checkout keeps
  `scripts/` beside the layers, an installed host keeps them in
  `<adapter>/runtime/scripts/` beside `<adapter>/runtime/config/`, so
  `path.resolve(__dirname, "..")` means "framework root" in one and "runtime
  root" in the other — the layers were then looked up one level too deep.
  Layer root and runtime root are now resolved independently, by deterministic
  priority (explicit `FAIF_LAYER_ROOT`/`opts.layerRoot` → installed adapter
  root → repository root → legacy fallback → diagnosable `NOT_FOUND`); no `cwd`
  guessing, no machine-specific absolute paths, no agent-specific branching.
- Layer reads now go through the resolver: `route-task.js` (triggers, memory,
  personas, skills) and `memory.js`. Config reads deliberately keep the runtime
  root, which is correct in both layouts. `context-engine.js` resolves its
  sibling scripts via `resolveRuntimeScript`; `version-resolver.js` accepts the
  baseline from either root. Routing, verification, integrity and feedback
  semantics are unchanged, and the repository layout resolves to itself as
  before.
- `scripts/runtime-payload.js` (new) — reproducible payload closure:
  entrypoints → direct `require('./x')` → transitive requires, plus every
  `config/*.json` the closure reads. `install-agent.js` now copies that computed
  closure (61 modules, 41 config files, 7 agent configs) instead of a
  hand-listed 28 files / 34 configs, and warns when the closure is incomplete.
  Documented exception: `config/agents/*.json` is copied whole, because agent
  ids are only known at runtime.
- `scripts/doctor.js` prints the resolved layout, so a host can be diagnosed
  without guessing.
- Tests: `scripts/test/host-layer.test.js` (9 tests) — repository layout,
  installed adapter layout, independent layer/runtime resolution, diagnosable
  missing layer, repository compatibility, payload closure completeness on the
  **installed** copy, and a clean-host end-to-end run of the installed
  context-engine, route-task and version-resolver for React 18, React 19 and a
  host without react. Registered in the `npm test` suite list.
- Docs: `docs/AGENT-INSTALLATION-CONTRACT.md` gained "Layer root & runtime
  root" and "Runtime payload".

### Added — Dependency version resolver (baseline → detection → routing → gate)

- `config/technology-baseline.json` — canonical, version-pinning-free registry: supported majors, detection
  sources, rule families, compatibility groups, known conflicts (including the TypeScript major blocked by a
  peer range, with evidence) and the explicit role of `examples/package.json` as a **fixture**, not a
  baseline.
- `scripts/version-resolver.js` — framework-level, agent-agnostic resolution with a layered responsibility
  split (detection → resolution → compatibility → routing family). Detection reuses `dependency-intel`'s
  lockfile reader instead of adding a second version reader. Output per technology: `declared`, `resolved`,
  `major`, `majorSource`, `source`, `status`, `confidence`, `supportedMajor`, `ruleFamily`. Unknown stays
  unknown.
- `scripts/route-task.js`: `resolveVersionRulesFromBaseline()` — routing now follows **resolved major →
  declared major → unknown**. Version-gated siblings are pruned so a task context never carries two
  incompatible families, and an unknown version keeps the generic family only. `resolveVersionRules()` is
  retained unchanged for hosts without a baseline.
- `scripts/dependency-guardrail.js` — read-only gate: `classify()` turns a requested change into `preserve`
  / `explicit-upgrade-required` / `minor-within-major` / `unknown-current`; `audit()` diffs the manifest
  against `.faif/dependency-baseline.json` (or the committed manifest) and exits 1 on an unauthorised change.
  Source-code changes are invisible to it; nothing is ever installed or upgraded. Exposed as
  `npm run verify:dependencies` and `faif dependencies`.
- `scripts/dependency-intel.js` tracks the baseline's technologies when a baseline is present and falls back to `config/dependencies-v2.json` (kept, not deleted).
- `scripts/context-engine.js` exposes a bounded `versions` block for the agent/context layer;
  `install-agent.js` ships the resolver, the baseline and the four context modules an installed context
  engine actually requires; `faif versions` / `faif dependencies` CLI routes.
- Tests: `scripts/test/version-resolver.test.js` (12 tests: the ten required scenarios plus
  examples/baseline consistency and the no-baseline backward-compatibility path), registered in the
  `npm test` suite list.
- Docs: `docs/VERSION-RESOLUTION-AUDIT.md` gained an Implementation Status table; `USAGE.md` / `USAGE.en.md` document the resolver workflow and commands.

### Added — Dependency policy and Sass variable rules (A5)

- `policies/dependencies/version-policy.md` rewritten from a 5-bullet stub into the binding, always-loaded
  policy: **existing dependency versions are preserved**; the agent does not upgrade/downgrade React,
  Next.js, TypeScript, Vitest, ESLint, Sass or any other dependency on its own, does not change a version
  "to be modern", does not add a new major over an existing one, does not swap a package for an alternative
  the task did not ask for, and does not regenerate the lockfile beyond the task. A version change is
  legitimate only when (1) the task requires it, (2) the user explicitly approved it, or (3) it fixes a
  specific compatibility/build failure and that is written down.
- The policy's new-project path is a process, not a version list: determine stack and constraints → official
  scaffold or the package manager → a set that is compatible _with each other_ → re-read the versions that
  actually landed. It explicitly promises no version resolution (no baseline registry, no automatic
  compatible-set picking, no manifest-diff gate) — those are separate capabilities.
- Wiring verified rather than invented: the policy was already `alwaysOn` in `config/routing-v2.json` and
  therefore already reaches every task context; the gap was that it was too weak to act on while the
  detailed rule `rules/general/tech-versions.md` is not referenced by any trigger. Fix: the policy is now
  self-sufficient and points to the rule as detail. No router, runtime or agent-contract change. A
  behavioural test asserts the policy is present in the resolved context slice for a dependency task.
- `rules/styling/scss.md`: canonical variable split (runtime/design tokens → CSS custom properties; Sass
  variables → compile-time only — media-query breakpoints, grid maths, mixin defaults; component-local
  constants stay allowed), a **token ownership** section forbidding local `$color-*` / `$spacing-*` /
  `$font-*` and value duplication when a token already exists, and the custom-property interpolation gotcha
  (`--x: $value` compiles to the literal `$value`; use `#{$value}`) that produced silently broken tokens in a
  real host (`INC-20260927-001`).
- Contradictions resolved: `rules/styling/css.md` no longer claims custom properties for breakpoints (they
  are invalid in media-query conditions) and defers to the canonical rule;
  `rules/styling/scss-architecture.md` no longer restates the variable block and cross-references
  `rules/styling/scss.md` instead, so the two cannot drift apart.
- `USAGE.md` / `USAGE.en.md`: the "Technology versions" section now documents the binding policy first and the SCSS variable split; heading structure stays mirrored.
- Tests: `scripts/test/dependency-sass-policy.test.js` (16 tests: preservation, prohibitions, the three
  allowed cases, process-without-versions, no promised resolver, always-on routing, behavioural context
  delivery, the var()/$ split, component-local allowance, token-duplication ban, interpolation gotcha,
  cross-rule contradiction guard, trigger wiring), registered in the `npm test` suite list.

### Added — Host context isolation, docs scaffold and canonical context templates (A2+A3+A4)

- `templates/context/` — six canonical, fact-free host context templates: `stack.md`, `architecture.md`,
  `decisions.md`, `project-health.md`, `lessons.md`, `task-state.md`. Each separates _Confirmed facts_ from
  _Unknowns_ (`needs human`), forbids inventing absent facts, carries the sourcing footer, and contains
  **no** technology version, absolute path or host-specific reference — versions must come from
  `package.json`, the lockfile or the runtime.
- `scripts/install-agent.js` (A2): the project `context/` is project-owned state. A fresh install seeds it
  from `templates/context/` and never ships the framework's own fact files (`decisions.md`,
  `project-health.md`, `lessons.md` — an analyze-project report about FAIF, a foreign project's ADR log,
  illustrative lessons). An existing host context is left completely untouched on reinstall. Evidence:
  `docs/feedback/inbox/GAP-20260927-002` (context leak), `GAP-20260927-004` (illustrative lessons read as
  host facts).
- `scripts/install-agent.js` (A3): a project install provisions a minimal, project-local documentation
  scaffold — `docs/adr/README.md` and `docs/gaps.md`, sourced from `templates/project/`. Additive and
  idempotent (existing files are never overwritten), no absolute paths, and the framework's own `docs/` is
  not copied into a host. Evidence: `docs/feedback/inbox/GAP-20260927-003` (routing table referenced docs
  that never reached the host).
- Context levels are now explicit: framework context (describes FAIF), host project context (describes one
  project), task context (`task-state.md`, work in progress). Framework location remains resolvable by the
  host runtime without making framework documentation part of the host's project context.
- Tests: `scripts/test/context-isolation.test.js` (12 tests: canonical seeding, framework-context
  separation, two sibling hosts staying isolated under `detect-context`, reinstall preserving context,
  fresh/reinstall/existing docs behaviour, single docs location, no absolute paths, template
  inventory/naming, no technology versions, confirmed-vs-unknown discipline, framework references
  resolving, installation payload), registered in the `npm test` suite list.

### Added — Canonical framework location without hardcoded paths

- `scripts/agent-paths.js`: single resolver `resolveFrameworkRoot(project)` — `FAIF_ROOT` → `FAIF_HOME` →
  `.faif/config/framework-location.json` (relative locator, verified by `package.json.name`) → legacy
  `.faif/config/feedback.json` → discovery of a sibling FAIF checkout → `null`. Plus
  `relativeFrameworkLocator`, `writeFrameworkLocation`, `readFrameworkLocation`, `isFrameworkRoot`.
  Discovery never returns the running checkout itself.
- `scripts/install-agent.js`: a project (and global) install records
  `<host>/.faif/config/framework-location.json` with a **relative** locator plus package identity
  (`packageName`, `version`, `gitSha`, `hostRuntimeDir`, `adapter`, `installationScope`). No absolute
  framework path is ever persisted; cross-volume installs record `root: null, resolution:
  "discovery-or-env"`. `feedback.json` no longer duplicates the target (one fact — one place), and
  `agent-paths.js` joins the shipped runtime scripts.

- `scripts/adapter-runtime.js`: generated bootstraps (`00-faif-runtime.md` and adapter twins) carry a
  `## Framework location` block — package identity, host runtime, framework-level commands, the resolution
  chain, and "never hardcode an absolute framework path". Contains no machine path.
- `scripts/runtime.js`: the handoff contract gains a `## Framework` descriptor (package, version,
  `resolvedVia`, `locator`); implementation and rework agents receive `FAIF_ROOT` in their env when
  resolvable (nothing injected otherwise).
- `scripts/host-agent-adapter.js`: secondary/host-command agents get the same `FAIF_ROOT` injection plus a
  `framework.resolvedVia` evidence field.
- `scripts/agent-executor.js`: every contract result carries the framework descriptor.
- `scripts/feedback-store.js`: target resolution delegates to the shared resolver; `nextId` also scans the
  resolved framework inbox, so ids minted by different hosts no longer collide on the shared inbox.
- `scripts/doctor.js`: `framework source: OK (...) via <chain> | NOT CONFIGURED`, and
  `runtime bootstrap: <version> — STALE` when the generated bootstrap predates the installed framework
  (hint: `FAIF_RUNTIME_FORCE=1 npm run install:agent -- <agent>`).
- `docs/AGENT-INSTALLATION-CONTRACT.md`: documents the four path concepts, the resolution chain and what
  each consumer receives.
- Tests: `scripts/test/framework-location.test.js` (11 tests: relative locator, cross-volume, env priority,
  file locator, legacy fallback, discovery, null, bootstrap/handoff without absolute paths, secondary-agent
  env both ways) and a new inbox-collision regression in `scripts/test/feedback.test.js`.
- The A2–A6 audit findings were recorded through the mechanism itself: `docs/feedback/inbox/` now carries
  `GAP-20260927-002..007` and `INC-20260927-001..002` (context isolation, docs routing, template lessons,
  dependency version discipline, var() fallback compliance + Sass gotcha, bootstrap drift, framework-path
  resolver, inbox id collision).

### Added — Host → Framework feedback loop (A9)

- `scripts/feedback-store.js`: canonical, agent-agnostic feedback store — host records live at
  `.faif/feedback/{gaps,lessons,incidents}/GAP|LES|INC-YYYYMMDD-NNN.json` with the fixed field set (id,
  createdAt, source, project, type, severity, component, problem, evidence, impact, proposedResolution,
  status); resolution order `FAIF_FEEDBACK_DIR` → nearest `.faif/` → none.
- `scripts/report-gap.js` host mode: in an installed host, `--add/--list/--resolve` (and the interactive
  prompt) write structured records to the local store; the framework repo keeps its legacy `docs/gaps.md`
  behavior unchanged. New flags `--type=gap|lesson|incident`, `--component`, `--severity`, `--impact`,
  `--source`.
- `scripts/feedback-command.js` + `faif feedback <list|export>` route: export copies records to the
  framework inbox `docs/feedback/inbox/` idempotently by id (same id + same content → skipped; different
  content → CONFLICT, never overwritten); no configured target → `DEFERRED` with records kept local,
  exit 0.
- `scripts/install-agent.js` project installs now ship `report-gap.js`, `feedback-store.js`,
  `feedback-command.js` in `<adapter>/runtime/scripts/`, provision `.faif/feedback/{gaps,lessons,incidents}`
  plus `.faif/config/feedback.json` (`frameworkRoot` = install source), and add an additive `report-gap`
  npm script to the host `package.json` when missing.
- `scripts/doctor.js` reports the feedback capability (`storage` / `report-gap` / `export capability` /
  `framework feedback target`) — informational only; `NOT CONFIGURED` is a valid state and never blocks.
- `commands/report-gap.md` documents both modes honestly (host store + export; framework log), replacing
  instructions that referenced resources missing in installed hosts.
- Pipeline stays human-in-the-loop: export only adds inbox files — rules, skills, personas, workflows,
  policies and runtime are never modified automatically.
- Tests: `scripts/test/feedback.test.js` (11 tests: create/structure/id-uniqueness/rerun-no-duplicates/local
  storage/export/DEFERRED/idempotent re-export/corrupt records/missing store/install→report-gap→export→inbox
  E2E), registered in the `npm test` suite list.

### Added — Configuration Layer (agent configuration composition)

- Added a five-layer Configuration Layer: Framework Global (`config/agents/global.config.json`) < Agent
  Defaults (`config/agents/<agentId>.config.json`) < Project (`.faif/config/project.config.json`) <
  Project+Agent (`.faif/config/agents/<agentId>.config.json`) < Task/runtime overrides. See
  `docs/CONFIGURATION-LAYER.md`.
- `scripts/config-resolver.js`: deterministic merge (array concat+dedupe-by-id, object deep-merge, scalar
  override), independent of filesystem traversal order; a missing layer is empty, a malformed layer is
  reported and excluded, never guessed at.
- `scripts/agent-config-probe.js` is now the default `configurationProbe` for the `configuration` readiness
  check in `scripts/agent-readiness-contract.js` (only used when a caller doesn't inject its own probe), so
  `configured`/`not-configured` reflects real project files instead of always `unknown`.
- `scripts/config-adapter-contract.js` + `scripts/config-adapter-registry.js`: pure
  canonical-config-to-native-format translation (`.cline`, `.github`, `.agents/framework`, `.cursor`,
  `.gemini/framework`, `.claude`), no filesystem writes inside an adapter.
- `scripts/sync-agent-config.js`: DRY_RUN (default)/REAL_RUN (`--write`) CLI applying a Config Adapter to a
  real project.
- Added execution adapters, executable detectors and readiness providers for `codex`, `claude`, `gemini` and
  `cursor` (`scripts/agent-adapter-*.js`, `scripts/agent-detector-*.js`,
  `scripts/agent-readiness-provider-*.js`), registered in the existing `agent-adapter-registry.js` /
  `agent-detector-registry.js` / `agent-readiness-registry.js` — process-mode, host-owned command, same
  pattern as the existing Cline/Copilot adapters. Cursor's detector correctly targets the `cursor-agent`
  executable.
- `scripts/runtime.js` resolves the selected agent's Effective Configuration into `state.configuration` and a
  new `runtime.configuration-resolved` event (`config/evidence-event-schema-v1.json`) right after agent
  selection; a malformed configuration layer is reported but never fails the run.
- `scripts/context-engine.js` accepts an optional `--agent <id>` (passed by `runtime.js`) and merges the
  resolved agent's `rules`/`skills`/`workflows`/`policies`/`commands` into the router's own `include` lists
  — additive only: a trigger-matched entry from `route-task.js` is never reordered or removed, a
  Configuration Layer id already present is not duplicated. The Configuration Layer is now a real input to
  what context gets selected for a task, not only observability evidence.
- Tests: `scripts/test/config-resolver.test.js`, `scripts/test/agent-adapters-extended.test.js`.

### Changed — Real Agent / Cline CLI integration

- Documented the Windows Cline CLI host-command boundary: `cline.cmd --yolo --json -c "{project}" "{task}"`.
- Kept provider flags host-owned; FAIF continues to execute the configured command shell-free.
- Added explicit readiness/E2E guidance for Cline free-model quota exhaustion.

### Added — installable `faif` CLI and project agent provisioning

- `package.json` declares `"bin": { "faif": "./scripts/faif-cli.js" }`, so `npm link`
  (or a global install) puts the same dispatcher on PATH for every project instead
  of requiring the framework checkout.
- `scripts/faif-cli.js` gained the `install` route: `faif install cline --cwd=<project>`
  delegates to `scripts/install-agent.js` unchanged, with the same `--global`,
  `--cwd=` and `--both` flags.
- `scripts/agent-installation.js` provisions `<project>/config/agent-registry-v1.json`
  on a project install: the entry is derived from the Agent Adapter Contract and the
  Agent Readiness Contract registries (adapter id, detector id, readiness id) and is
  validated against the Agent Contract before it is written. Provisioning is
  additive-only — a missing registry file is created, a missing agent is appended,
  an already registered agent and every user-authored field are preserved, and a file
  that is not a registry is reported on stdout and left untouched. Global installs
  write no project state.
- `scripts/agent-readiness.js` accepts `--agent <id>` (and `--agent=<id>`) plus
  `--execution-mode=<handoff|process>`: the report is scoped to that registered agent,
  embeds the Agent Readiness Contract verdict, reads the registry, selection policy
  and active selection from the assessed project (not from the FAIF checkout) and
  treats a host-owned command as optional in `handoff` mode, so Cline is `READY`
  without one. Behaviour without `--agent` is unchanged, and an unknown explicit agent
  id is a deterministic `AGENT_UNKNOWN` result instead of a silent substitution.
- `scripts/agent-readiness-contract.js` CLI: an unknown `--agent=<id>` now exits 2 with
  a `status: "ERROR"` / `AGENT_UNKNOWN` report instead of assessing the first
  descriptor — an explicit agent is never replaced by another agent (safety rule 3 of
  the installation contract).
- Tests: `scripts/test/agent-installation.test.js` (registry provisioning, additive
  merge, untouched non-registry file, no global writes, `faif install` → `faif agent use` →
  `faif agent-readiness` flow) and `scripts/test/agent-detection-readiness.test.js`
  (agent-scoped handoff readiness, unknown-agent determinism in both readiness CLIs).

### Fixed — gate hygiene found while verifying the agent quick start

- `scripts/export-to-cline.js`: the skill export target was resolved with
  `{ global: flags.global }`, so a bare `node scripts/export-to-cline.js` wrote to
  `<cwd>/.cline/skills` — a directory Cline never reads — while the installer and
  `docs/foundation/INSTALLATION.md` promise the Cline home. The target is now
  always the Cline home; `--global` keeps controlling the default tier.
- `scripts/test/run-tests.js`: the contract-suite gate matched `/# fail 0/` while
  Node prints `ℹ fail 0`, so the gate could not pass; it now accepts both markers,
  spawns the child suites with the parent's test-runner context stripped
  (`NODE_TEST_CONTEXT` / `NODE_TEST_WORKER_ID`), and the agent-preflight test runs
  with an isolated `PATH`/`PATHEXT` so an agent CLI installed on the developer's
  machine cannot turn a deterministic assertion green.

### Fixed — provider-neutral real-agent E2E

- Updated `scripts/test/e2e-real-agent.js` so the canonical real-agent lifecycle is no longer hardcoded to GitHub Copilot.
- The isolated fixture now takes its selected agent id from `FAIF_REAL_AGENT_ID` and the display label from
  `FAIF_REAL_AGENT_LABEL`; the actual host-owned command remains `FAIF_HOST_AGENT_COMMAND`.
- Removed provider-specific Copilot loader discovery from the lifecycle harness. Any configured shell-free
  host CLI can exercise the same Task → Context → Router → Agent → Verification → Rework → Verification →
  Complete assertions.
- Added provider access/free-usage refusal diagnostics without treating them as lifecycle success.
- Updated `docs/REAL-AGENT-READINESS.md` with the provider-neutral configuration contract.

### Fixed — cross-platform execution for real-agent readiness

- Fixed `scripts/secure-command.js`: a backslash is now a literal character unless
  it escapes a quote, whitespace or another backslash. The previous unconditional
  escape rewrote Windows executable paths (`C:\Program Files\...` →
  `C:Program Files...`), so every tokenized spawn failed with ENOENT while Linux CI
  stayed green; it also stripped `\n` inside quoted JS snippets. Arguments that
  contain spaces must be quoted — that part of the contract is now explicit.
- Added `scripts/package-manager.js`: package-manager commands resolve shell-free
  (`node <npm-cli.js> …`). Windows cannot spawn `npm` (ENOENT) or `npm.cmd`
  (EINVAL without a shell), which turned every npm quality gate in
  `verification.js` into a spurious FAIL; `integration-suite.js` depended on
  `npm.cmd` too and is now platform-neutral.
- Runtime implementation/rework evidence records `spawnError` (`code`, `message`),
  so a failed spawn is diagnosable instead of an opaque `FAIL` with empty output.
- Fixed `config/release-gates-v1.json`: the `hardening` gate ran
  `npm run validate:fast` instead of `npm run hardening:audit`.
- `scripts/runtime-final-audit.js` accepts a DRY_RUN agent-readiness report in any
  valid state (READY/WARN/BLOCKED), so a configured host command cannot turn the
  local aggregate gate red; the check still asserts it never invokes the agent.
- CI (`validate.yml`) now runs `security:audit`, `architecture:audit` and the local
  aggregate `runtime:final-audit`.
- Test fixtures: npm-script fixtures use plain quotes (POSIX-only `\"` escaping was
  a no-op on Windows) and `process.execPath` is quoted when embedded into commands
  that are tokenized.
- Test suite: the `dev.js` dashboard test polls for readiness (deadline + early
  exit detection) instead of a fixed 800ms sleep — a single wait was flaky under
  Windows spawn latency — and refuses to pass when a leftover process owns :3000.

### Added — benchmark harness and matrix (P1.1, P1.2a)

- `scripts/benchmark.js`, `benchmarks/tasks.json` and `docs/BENCHMARKING.md`:
  isolated baseline-vs-FAIF runs that keep the raw report and measure
  verification, self-review, attempts, changed files, risk/impact, context
  metrics and runtime duration.
- `scripts/benchmark-matrix.js` and `benchmarks/agents.example.json`: repeated
  isolated matrix runs preserving raw outputs and reporting independent metrics
  (verification pass rate, attempts, changed files, context tokens) without a
  subjective quality score; a preflight gate requires a configured host-agent
  command, and no superiority claim is made until real runs exist.

### Added — executable example scenarios (D2)

- An executable scenario layer for `examples/crud` and `examples/authentication`
  (CRUD-01/02, AUTH-01/02/03) covering the user flow, mutation boundary, query
  invalidation, auth session, single-flight refresh and the `401 ≠ 403`
  distinction, documented in `examples/scenarios/README.md`.
- The scenarios exposed and fixed real defects: `authService.request` handles
  `204 No Content` (parsing an empty body raised a bogus transport error that
  broke the single-flight refresh); `SessionGuard` redirects only for a known
  empty session and renders a distinct forbidden state (403 ≠ 401) as
  `schema.ts` documents; the AUTH-02 scenario uses the valid
  `Response(null, { status: 204 })` (204 is a null-body status —
  `Response('', { status: 204 })` throws); the CRUD form renders the required
  `authorId` field the schema demands.

### P9 — Documentation / Architecture Reference

- Added the canonical architecture reference for the Task → Context → Router → Agent → Verification → Rework pipeline and ownership boundaries.
- Added the extension API reference for runtime, agent selection, verification, evidence, reproducibility and diagnostics modules.
- Added a complete E2E example covering preflight, host-agent execution, verification, evidence export,
  diagnostics and cross-run comparison without fabricating an external agent.
- Added troubleshooting guidance for routing, runtime locks, event schema, integrity, reproducibility and verification failures.
- Added a release guide covering verification, reproducibility, real-agent validation, security review and release-candidate packaging.

### Added — Architecture & Runtime Audit v3

- Added the diagnostic audit report `docs/ARCHITECTURE-AUDIT-V3.md` covering the
  core, runtime, advisory/research layers, coverage, examples and complexity:
  no mass refactor needed; the next priorities are executable examples, a
  benchmark baseline vs FAIF and separating the research/evaluation plane from
  the minimal runtime path — including the documented Node drift
  (`package.json` requires `>=22.13.0` while older context still says Node 18).

### DX — Reproducibility / Evidence

- Added reproducibility manifests capturing runtime configuration, environment, agent registry, routed context, source state, and a deterministic snapshot hash.
- Added machine-readable evidence bundles combining runtime trace, integrity status, and reproducibility evidence.
- Added human-readable execution reports for completed runtime runs.
- Added a thin unified `faif` CLI dispatcher for doctor, trace, replay, benchmark, report, bundle, reproducibility, integrity, and runtime commands.
- Added regression coverage for reproducibility, evidence projection, and unified CLI behavior.

- Added runtime hardening for concurrent execution and long-running host agents: project-scoped runtime
  locks, stale-lock recovery, deterministic `RUNTIME_BUSY` evidence, configurable implementation/rework
  timeouts, and deterministic failure injection for routing/verification checkpoints.

- Added atomic runtime state writes, terminal-run idempotency, and resumable verification for interrupted
  runs; recovery keeps the original `runId` and does not re-run implementation evidence.

- Added a provider-neutral host coding-agent adapter and executable preflight; real provider commands remain host-owned and no unavailable CLI is treated as installed.

- Added unified per-run execution traces and read-only replay validation keyed by the existing runtime `runId`.

### Added — real agent adapter / E2E runtime smoke

- Added `scripts/agent-adapter-smoke.js` and `npm run agent:smoke` to exercise the host-agent
  implementation bridge through the real FAIF `agent-executor` and Runtime path.
- Added a regression test covering host implementation → Router decision trace → D6 context metrics →
  verification → durable runtime completion evidence.
- The smoke harness requires an explicit implementation command and never fabricates an external
  coding-agent result.

### D6 — Runtime Integration

- Preserved D5 `decisionTrace` through Context Engine and Runtime state.
- Preserved D6 context metrics, resolved include map and selection reasons in Runtime state.
- Added context-quality metrics and router-trace fields to the runtime handoff.
- Extended `runtime.routed` evidence with the D5 decision trace and D6 context metrics.
- Added regression coverage for the D5 → D6 Runtime observability contract.
- Added runtime-wide `runId` correlation across durable state and execution events, plus benchmark source
  fingerprints and correlated evidence checks for reproducible runs.
- Added deterministic verification/rework quality metrics and persisted them in runtime state/events for
  benchmark comparison.
- Added deterministic P1.2 failure taxonomy for benchmark runs, preserving runId correlation and refusing to
  infer missing evidence.

- Added explicit host-owned agent fallback execution with durable `runtime.agent-fallback` evidence and
  deterministic context feedback hints derived from prior runtime outcomes.
- Added deterministic Agent Capability Registry and health-gated fallback policy; fallback remains host-owned
  and explicit.

- Hardened runtime crash recovery with persisted `IMPLEMENTING` state, process-interruption resume coverage,
  concurrent-project isolation tests, and terminal runtime evidence integrity manifests.

### D6 — Context Quality Metrics

- Added `scripts/context-metrics.js` with deterministic size, coverage, relevance, and redundancy metrics.
- `context-engine.js --json` now exposes the resolved `include` map and D6 metrics.
- Added regression coverage for deterministic D6 metrics and context-engine integration.
- Added `npm run context:metrics`.

### D5 — Router Observability

- Added a deterministic `decisionTrace` to `scripts/route-task.js` JSON output.
- Trace records routing signals, candidate/loaded triggers, persona, skills, context, budget, memory matches, and stage-level rationale.
- Added D5 regression tests covering trace schema, determinism, and CLI JSON output.

### P8 — Unified Diagnostics

- Added deterministic `FAIF_UNIFIED_DIAGNOSTICS` schema v1.
- Added severity levels `INFO`, `WARN`, `ERROR`, and `BLOCKED`.
- Added actionable, read-only remediation hints.
- Unified event-schema, evidence-integrity, reproducibility, acceptance-gate, and agent-selection diagnostics.
- Added `faif diagnostics` / `npm run diagnostics`.
- Integrated unified runtime diagnostics into `faif doctor` when runtime evidence exists.
- Added P8 regression coverage and documentation.

### P7 — Reproducibility Hardening

- Added read-only cross-run reproducibility comparison with grouped source, environment, runtime, agent, config, context, task and state drift.
- Added deterministic reproducibility audit with snapshot-hash validation and evidence completeness checks.
- Added `repro:compare` and `repro:audit` CLI commands plus regression coverage.
- Preserved the distinction between evidence drift and causal claims; comparison never ranks runs or infers causality.

### P6 — Evidence Hardening

- Added versioned runtime event schema with required fields and event-type contracts.
- Runtime now validates events before persistence.
- Added read-only evidence export with schema, integrity, reproducibility, trace, and artifact hashes.
- Added `evidence:events` and `evidence:export` commands plus regression coverage.
- Added P6 evidence schema/export documentation.

### P5 — Agent Routing

- Added deterministic agent capability/health/role scoring with stable tie-breaking.
- Added `config/agent-selection-v1.json` policy.
- Runtime now persists `runtime.agent-selection` evidence and selected-agent metadata.
- Added `npm run agent:select` read-only diagnostics.
- Added P5 regression coverage for ranking, eligibility, unavailable capabilities, and runtime evidence.
- Added P5 agent routing documentation.

### P4 — Memory & Learning Quality

- Added deterministic memory usefulness tracking from explicit usage evidence.
- Added bounded memory decay and auditable invalidation.
- Added memory quality CLI commands and regression coverage.
- Added P4 memory/learning documentation.

### P3 — Verification Hardening

- Added bounded verification confidence and explicit acceptance gate.
- Added deterministic remediation planner; it proposes fixes but never mutates source.
- Runtime acceptance now requires the hardened confidence gate.
- Added regression coverage and P3 documentation.

### P2 — Context Intelligence

- Added deterministic context-quality thresholds and health evaluation.
- Added degradation comparison primitives for context metrics.
- Added bounded context optimization recommendations and hard-budget skill trimming.
- Added `config/context-quality-v1.json` and `context:quality` tooling.

### P10.5 — Non-Agent Release Gates

- Added deterministic long-running runtime harness for live-lock ownership, contention, completion and integrity semantics without invoking a real coding agent.
- Added security-review preflight that verifies automated prerequisites while preserving explicit human sign-off as an external gate.
- Added CLI commands `runtime:long-run` and `security:review-preflight`.

### P10.4 — Final Runtime Audit & Long-Run Lock Safety

- Added `runtime:final-audit` as a local-only final runtime gate.
- Added explicit live-owner lock semantics so an active process cannot lose its runtime lock solely because elapsed time exceeds the stale threshold.
- Added regression coverage for long-running lock ownership and audit wiring.

### P10.3 — Real-Agent Readiness Boundary

- Added side-effect-free `agent-readiness` dry-run diagnostics.
- Validates host project, host command presence, shell-free command syntax, placeholders, provider availability, and deterministic agent selection.
- Added `faif agent-readiness` / `npm run agent:readiness`.
- Added real-agent readiness documentation and regression coverage.
- Readiness never invokes or fabricates a coding agent.

### P10.2 — Security Hardening

- Added shell-free command tokenizer and fail-closed `UNSAFE_COMMAND_SYNTAX` handling.
- Hardened host-agent, runtime, rework, benchmark, and benchmark-matrix command execution to use argument-based spawning.
- Added security regression coverage for shell operator rejection and quoted arguments.
- Security audit now reports no shell-execution review findings in the hardened paths.

### P10.1 — Release Readiness Gate

- Added `config/release-gates-v1.json`.
- Added deterministic `scripts/release-readiness.js`.
- Added `npm run release:readiness`.
- External-agent and human-review prerequisites are explicitly `BLOCKED`, never fabricated as PASS.

### P10 — Final Hardening & Release

- Added bounded runtime resource limits with fail-closed task, path, command, timeout, rework and durable evidence checks.
- Added conservative offline security audit tooling with explicit human-review boundaries.
- Added canonical integration and hardening audit commands.
- Added P10 release-hardening documentation and preserved the real-agent boundary without fabricating external execution.

### Changed — repository hygiene

- `.gitignore`: transient runtime state (`.faif/`), host-specific benchmark agent
  profiles (`benchmarks/agents.json`) and hand-captured gate logs stay out of git.

### Added — knowledge-depth metrics baseline (D1)

- Added `scripts/knowledge-depth-metrics.js` and the generated baseline report
  `docs/knowledge-depth-metrics.md`: average `.md` size per docs topic with
  median/max/sum and the thin-topic list (threshold 1000 bytes) — report-only
  for now; the gate threshold and target topics come with the future gate step.

### Fixed — dispatcher CLI routing for evidence/replication (C1, groups 2–3)

- The `evidence.js` and `replication.js` route tables call `<module>.main(...)`,
  but the absorbed module namespaces never re-exported `main` (the upstream
  modules exposed it only to their own `require.main` block), so every
  `npm run evidence -- <cmd>` / `npm run replication -- <cmd>` invocation died
  with a TypeError. The unit suite drives module APIs directly and did not
  catch it. All 11 namespaces now export `main`; a full-route CLI smoke (every
  subcommand of all four dispatchers against a scratch `--project` dir) passes.

### Changed — regression advisory scripts consolidated into `scripts/regression.js` (C1, group 5/5)

- Two v2.10–v2.11 modules (`regression-registry` + `regression-test-synthesis`) merged
  into one dispatcher under the same verbatim-move contract as groups 1–3 — behavior,
  output and exit codes unchanged. Eight subcommands are preserved: `build`/`save`/`validate`
  for each of `regression-registry` and `regression-test-synthesis`, plus
  `decision:reconcile` and `decision:reconcile:apply` from the registry module.
- npm surface: the two `regression-registry:*`/`test-synthesis:*` entry points plus any
  duplicated `validate` calls collapse into a single `npm run regression -- <subcommand>`.
  `runtime.js`, `experiment.js`, `validation-intel.js`, the test suite and
  `install-agent.js` are rewired to `scripts/regression`; internal config files
  `regression-registry-v2.json` and `regression-test-synthesis-v2.json` are kept — only
  the install-agent script-name and config-array references to the old file were removed.
- C1 closing note: advisory layer audited (25 modules / 796 lines /
  71 npm entries) and collapsed to 5 dispatchers (71 → 5 npm entries, −66 against the
  group target of −40). C1 ✅ (8/8).

### Changed — validation-intel advisory scripts consolidated into `scripts/validation-intel.js` (C1, group 4/5)

- Six v2.12–v2.15 modules (`validation-outcome-attribution`,
  `test-effectiveness`, `causal-evidence-graph`, `adaptive-validation`,
  `validation-portfolio`, `validation-policy-learning`) merged into one
  dispatcher under the same verbatim-move contract as groups 1–3 — behavior,
  output and exit codes unchanged.
- npm surface: 16 entries (`attribution:*`, `test-effectiveness*`,
  `causal:*`, `portfolio:*`, `adaptive:*`, `validation-policy:*`) collapse
  into `npm run validation-intel -- <subcommand>` (attribution:build |
  attribution:record | attribution:validate | test-effectiveness |
  test-effectiveness:validate | causal:build | causal:save | causal:validate |
  portfolio:build | portfolio:validate | adaptive:validate | adaptive:record |
  adaptive:validate:check | validation-policy:build | validation-policy:save |
  validation-policy:validate). `runtime.js` (6 requires), the test suite
  (9 requires), `experiment.js` (1 require), `install-agent.js` and the USAGE
  command blocks are rewired to the dispatcher.

### Changed — replication advisory scripts consolidated into `scripts/replication.js` (C1, group 3/5)

- Three v2.21–v2.23 modules (`replication-queue`, `replication-worker`,
  `worker-result-reconciliation`) merged into one dispatcher under the same
  verbatim-move contract as groups 1–2 — behavior, output and exit codes
  unchanged.
- npm surface: 9 entries (`replication:*`) collapse into
  `npm run replication -- <subcommand>` (queue | queue:save | queue:validate |
  worker | worker:validate | result | result:record | result:reconcile |
  result:validate). `runtime.js`, the test suite (4 requires),
  `install-agent.js` and the USAGE command blocks are rewired to the
  dispatcher.

### Changed — evidence advisory scripts consolidated into `scripts/evidence.js` (C1, group 2/5)

- Eight v2.12–v2.23 modules (`evidence-quality`, `evidence-provenance`,
  `counterfactual-validation`, `provenance-reconciliation`,
  `evidence-quality-gates`, `evidence-retention`, `evidence-archive-index`,
  `archive-integrity`) merged into one dispatcher under the same verbatim-move
  contract as group 1 — behavior, output and exit codes unchanged.
- npm surface: 21 entries (`evidence:*`, `provenance:*`, `counterfactual:*`)
  collapse into `npm run evidence -- <subcommand>` (quality | provenance:record
  | provenance:validate | provenance:summary | counterfactual:record |
  counterfactual:compare | counterfactual:validate | reconcile |
  reconcile:validate | gates | gates:validate | retention | retention:save |
  retention:validate | retention:archive | retention:archive:approve |
  archive:index | archive:index:save | archive:index:validate |
  archive:integrity | archive:integrity:validate). `runtime.js`, the test
  suite (14 requires), `install-agent.js` and the USAGE command blocks are
  rewired to the dispatcher.

### Changed — experiment advisory scripts consolidated into `scripts/experiment.js` (C1, group 1/5)

- Five v2.17–v2.20 modules (`experiment-design`, `experiment-execution`,
  `statistical-outcome-analysis`, `experiment-reproducibility`,
  `experiment-lifecycle`) merged into one dispatcher. Their bodies move
  verbatim (four mechanical edits per module: shebang dropped, fs/path/crypto
  come from the dispatcher scope, inter-module requires bind to the sibling
  namespaces, `main(argv)` takes an explicit array), so behavior, output and
  exit codes are unchanged — the suite stays at 158 passing tests.
- npm surface: 14 entries (`experiment:*`, `stats:outcomes*`) collapse into
  `npm run experiment -- <subcommand>` (design | design:save |
  design:validate | execute | execution:validate | execution:summary | stats |
  stats:validate | reproducibility | reproducibility:validate | lifecycle |
  lifecycle:save | lifecycle:validate | schedule). `runtime.js`, the test
  suite and `install-agent.js` are rewired to the dispatcher; USAGE.md /
  USAGE.en.md command blocks carry the new syntax.

### Changed — contributor guide (C2)

- `CONTRIBUTING.md` grew from a six-line list into the contributor contract:
  a layer map ("where a change belongs" — each path with the gate that owns
  it), the mandatory pre-commit commands (`manifest → validate → test`, plus
  `health` and `stylecheck --fix`), the CI-only gates, and the versioning/tag
  policy (`package.json` is the single source of truth, only `npm run release`
  places a `vX.Y.Z` tag, `[tag-drift]` enforces the pairing, published tags
  are never moved).
- The `.husky/pre-commit` guard was inactive in a fresh clone (git never
  reads `.husky/` without `core.hooksPath`, and the file had lost its
  executable bit despite the `.gitattributes` comment requiring it): the bit
  is restored (100644 → 100755) and CONTRIBUTING documents the one-time
  per-clone activation. CI already enforced the same gates regardless.

### Added — zero-dependency script style gate (B1)

- `scripts/stylecheck.js` freezes the style of every `scripts/**/*.js` file
  (77 files, the test suite included) with six rules: spaces-only
  indentation, no trailing whitespace, LF-only line endings
  (`.gitattributes` pins `eol=lf`), exactly one final newline, no BOM, and no
  mixed `'…'`/`"…"` quotes among `require()`/`import` specifiers inside one
  file. Both legacy file-wide quote styles are allowed on purpose — the rule
  catches an editor rewriting only SOME specifiers, the churn class this
  suite has already seen once.
- The quote rule runs on a lexical scan (strings, comments, template and
  regex literals are skipped), so fixture code embedded in
  `scripts/test/run-tests.js` cannot trip it — and no ESLint/Prettier
  dependency enters the zero-dependency root.
- `--fix` repairs the mechanical classes (trailing whitespace, CRLF, the
  final newline, BOM); tabs and mixed quotes stay report-only. The baseline
  was normalized: 14 files touched, exactly one line each (12 missing final
  newlines, 2 trailing-space lines) — nothing else changed.
- Wired as `npm run stylecheck` and into `npm run validate` (hence CI).
  Five new tests cover the OK/FAIL paths, `--fix`, mask safety and the real
  repo staying clean.

### Changed — scenarioify-data consolidation (B2)

- `scripts/scenarioify-data2.js` merged into the single
  `scripts/scenarioify-data.js` (30 scenarios, one require in
  `scenarioify.js`); the equivalence of the old `Object.assign(d1, d2)`
  composition is proven by a reference snapshot.

### Added — live improvement-plan checklist

- `docs/IMPROVEMENT-PLAN.md` — the living checklist of the improvement plan
  (phases and per-task status with their commits), updated in the same commit
  as each task.

### Added — eval result provenance gate (A3)

- `scripts/run-evals.js` emits a provenance frontmatter block (`eval`,
  `date`, `commit`, `agent`, `model`, `validated_by`) into every new result
  file: `commit` auto-fills from `git rev-parse HEAD`, human fields start as
  the `<заполнить>` placeholder; `--score` marks unfilled results
  `[unverified]`.
- `scripts/evals-staleness.js` treats the NEWEST result of an eval as
  missing when its provenance does not verify (no frontmatter, non-SHA
  commit, or an unfilled placeholder). Under `--strict` (CI) this fails the
  gate — a run cannot be recorded without an agent/commit binding.
- The 30 pre-gate results were backfilled honestly: `commit` = the commit
  that introduced the file, `agent` = the existing «Агент / модель» value,
  unknowable fields carry the explicit `unknown-pre-a3` marker (nothing
  invented).

### Changed — release workflow actions pinned to verified SHAs (A2)

- `.github/workflows/release.yml` pins `actions/checkout` v4.4.0,
  `actions/setup-node` v4.4.0 and `softprops/action-gh-release` v2.6.2 to
  commit SHAs verified via `git ls-remote`, removing the mutable-tag
  supply-chain vector from the tag-triggered release pipeline.

## 1.5.1 (2026-09-23)

### Added — tag-drift health gate

- `scripts/health.js` gained a fifth check, `[tag-drift]`: a `vX.Y.Z` release
  tag pointing at HEAD must match `package.json`'s version. This catches a tag
  placed by hand before `npm run release` finished — the release script stamps
  the CHANGELOG section and bumps package.json/MANIFEST/README/USAGE _before_
  tagging, so a correctly tagged commit can never carry an older version. The
  check is skipped when HEAD carries no release tag (the normal state between
  releases) and when git metadata is unavailable (test fixtures). Three fixture
  tests in `scripts/test/run-tests.js` cover FAIL (mismatched tag), OK
  (matching tag) and skip (untagged HEAD).

### Fixed — cross-layer consistency audit

- The `v1.5.1` tag was originally placed manually while `package.json` still
  said `1.5.0` and the CHANGELOG section was still `(unreleased)`. The release
  procedure was completed for real: section stamped, versions bumped to 1.5.1,
  tag re-pointed at the release commit locally (syncing it in origin is a
  separate explicit step).

- `docs/adr/001-canonical-frontend-stack.md` was stale: it claimed Next.js 15
  - Tailwind CSS 4 + Radix UI + TypeScript 5.x, none of which exist in
    `examples/package.json` (no `next`, no `tailwindcss`, TypeScript is 7.x).
    Decision table, Context, Consequences and Alternatives corrected to match
    the actual React 19 + TanStack Query + Zod + Vitest, framework-agnostic
    stack; an `## Amendments` section records the correction instead of
    silently rewriting history. `examples/authentication/README.md`'s matching
    "Next.js 15 cookies" claim corrected in the same pass — the service layer
    is plain `fetch`, not Next.js-coupled.
- `policies/behavior/incremental-delivery.md` documented itself (and was
  documented in the 1.5.0 CHANGELOG entry) as "anchored at CONTRACT step 4
  (Define)" and reachable like its sibling behavior policies, but was wired
  into neither `triggers/behavior.yaml` nor `skills/CONTRACT.md`/
  `workflows/CONTRACT.md` — an agent could only apply it by reading the
  policy file directly. Added to `triggers/behavior.yaml` (plus `milestone` /
  `break this down` / `large feature` keywords) and referenced from both
  CONTRACT files' planning step. Router policies load from `triggers/*.yaml`
  `include.policies` plus `alwaysOn` in `config/routing-v2.json`; an
  extended, keyword-triggered policy belongs in the trigger file, not in
  `alwaysOn`.
- Frontmatter (`name`/`description`/`tier`/`tags`) was present on only 2 of 9
  `policies/behavior/*` files and 0 of 14 files in other `policies/*`
  subdirectories, even though `scripts/fmcheck.js` only ever validated
  `skills/`. Added consistent frontmatter to all 21 remaining policy files.
  Similarly, 5 of 49 `workflows/*` files (`project-init`, `sync-context`,
  `init-context`, `clarify-task`, `write-docs`) and `workflows/CONTRACT.md`
  lacked the `name`/`type`/`category` frontmatter used by their 43 peers;
  added.
- `docs/foundation/docs/writing-skills.md` and `writing-rules.md` described a
  generic name/description/trigger/prerequisites/workflow/constraints/
  validation shape that predates the CONTRACT-delta format every skill file
  actually uses (`skills/CONTRACT.md`, introduced in a later refactor).
  Rewrote both (and `writing-workflows.md`) to document the real frontmatter
  and section shape, with a worked example pointer.

## 1.5.0 (2026-09-09)

### Added — Agent Runtime v2

- Детерминированный роутинг контекста: `scripts/route-task.js` скорит триггеры по path/task-доказательствам
  вместо свободного выбора из INDEX — устраняет ложные вторичные домены и дубли persona-kit/trigger-скиллов;
  рабочий бюджет ~18k токенов (было 35k).
- Runtime-оркестрация `scripts/runtime.js`: prepare → verify → judge → bounded rework; verification-judge;
  project-grounded `--project` в контекст-движке; state/event артефакты в `.faif/`; все пять адаптеров
  обновлены до runtime-контракта.
- Memory-слой: `memory/{decisions,history,lessons,project}` + `scripts/memory.js` (init/query/validate).
- Негативные evals: `EVAL-16…EVAL-20` (несвязанные файлы, лишний контекст, смешивание версий React, generated-файлы, стоп при провале quality gate) — по 3/3.
- Экспериментальный контур (causal evidence graph, replication queue/worker, counterfactual validation, evidence retention) — опциональный, в обязательный гейт не входит.
- +63 теста (148 всего).

### Added — incremental delivery (previously 1.4.10)

- `policies/behavior/incremental-delivery.md` — большие задачи поставляются машильстоунами (план до кода,
  каждый срез — рабочее состояние, пауза на фидбек, риск первым), анкер в CONTRACT шаг 4 (Define).
- `EVAL-21-incremental-delivery.md` — эталонный сценарий миграции на сервисный слой (6/6); покрытие каталога evals — 21.
- GitHub Release automation: workflow на push тега `v*` создаёт GitHub Release с телом из `CHANGELOG.md` (`scripts/changelog-excerpt.js`).
- Еженедельный cron в `validate.yml` — staleness-гейт и полный CI срабатывают раз в неделю, даже если репозиторий тих.
- Issue/PR-шаблоны: `.github/ISSUE_TEMPLATE/{bug_report,feature_request}.md`, `.github/pull_request_template.md`.

## 1.4.9 (2026-09-08)

### Added

- `EVAL-15-behavior-report` — финальный гейт отчёта одним сценарием: diff re-read (правило 6 verification),
  запись урока в `context/lessons.md`, uncertainty labeling, next steps (6/6); покрытие evals — 15.

### Changed

- `triggers/behavior.yaml`: ключевые слова возобновления (`continue`, `resume`, `where were we`,
  `checkpoint`, `продолжай`) — при возобновлении задачи behavior-слой с политикой `task-checkpoint` теперь
  загружается триггером.
- `skills/CONTRACT.md` шаг 8: uncertainty labeling — утверждения отчёта помечаются `confirmed` / `inferred` / `assumed`.

## 1.4.8 (2026-09-08)

### Added

- Политика `behavior/task-checkpoint`: чекпоинт `context/task-state.md` для нетривиальных задач —
  цель/сделано/дальше/решения/открытые вопросы; при возобновлении сначала читается стейт, а не
  пересобирается картина; закрытие по завершении. Anchors в CONTRACT (шаги 1, 4, 8).
- Политика `context/lessons-loop` + `context/lessons.md`: накопление подтверждённых уроков проекта (одна
  строка: дата, урок, источник `user:`/`code:`/`evidence:`), дедуп, запрет догадок.
- `EVAL-14-task-checkpoint` — восстановление задачи из чекпоинта (6/6, self-judged); покрытие evals — 14.
- CONTRACT шаг 8: закрытие чекпоинта, запись урока, предложение 1–3 логичных следующих шагов (или явное «no follow-ups»).

### Changed

- `policies/behavior/verification-before-completion.md`: правило 6 — перед «done» перечитать полный diff (debug-мусор, незапланированные файлы — убрать или объяснить).

## 1.4.7 (2026-09-08)

### Added

- Programmatic API `scripts/lib.js` — единая точка входа для инструментов: `validate.*` (все валидаторы как
  функции, `validate.all()` = полный гейт), `catalog.*` (summary/evals/trend из MANIFEST и eval-результатов),
  `install.*` (адаптеры + programmatic install). CLI скриптов не изменён. Документировано в
  `USAGE.md`/`USAGE.en.md`; +4 теста (85 всего).

### Changed

- Content-depth pass workflows: `review/accessibility-audit`, `review/security-audit`,
  `release/release-process` переведены на общий контракт (frontmatter, When to use, Category specifics со
  ссылками на скиллы, Done-when).
- ROADMAP: строка v1.4 отмечена выполненной (install script был закрыт ранее `install-agent.js`).

## 1.4.6 (2026-09-08)

### Added

- `scripts/evals-staleness.js` — дисциплина свежести eval-результатов: сверяет дату последнего результата
  каждого eval с датой последнего релиза (`--max-age 30` по умолчанию); `--strict` — exit 1 при
  просрочке/отсутствии; `--trend` — генерирует `docs/evals/TREND.md` (тренд прогонов и счётов, а не одно
  число).
- CI-гейт в `.github/workflows/validate.yml`: шаг «Evals staleness gate» со `--strict`.

### Changed

- `validate` теперь включает `evals:staleness` (warning-режим); `evals-check` пропускает сгенерированный `TREND.md`; +3 теста на staleness/trend (81 всего).

## 1.4.5 (2026-09-08)

### Added

- Политика `behavior/escape-the-loop`: анти-зацикливание при повторяющихся сбоях — стоп после 2–3 одинаковых
  сбоев, сводка проверенных гипотез, смена класса стратегии, escalate через `ask-when-blocked`. (Task A)
- Evals для ранее не покрытых доменов: `EVAL-11-debugging` (7 пунктов), `EVAL-12-typescript` (6),
  `EVAL-13-forms` (6). Прогнаны с исполняемыми fixture: мини-движок React-семантики (stale closure
  воспроизведён, наивная попытка дала ту же сигнатуру), `tsc --strict` (any-мир молча пропускает опечатку,
  типизированный — ловит TS2551), harness состояний формы (14/14 PASS). Итог: 13/13 evals на v1.4.x без
  регрессий. (Task B)

### Changed

- `triggers/behavior.yaml`: подключена политика `escape-the-loop`; `skills/CONTRACT.md` — анкер в шаге
  Validate (повторный тот же сбой → политика); `skills/debugging/debug-process.md` и
  `policies/behavior/ask-when-blocked.md` — перекрёстные ссылки.

## 1.4.4 (2026-09-08)

### Added

- **Ask When Blocked** — new `policies/behavior/ask-when-blocked.md`: when an
  in-flight task hits a blocking unknown (outcome-changing choice, destructive
  action, data that must not be invented, or request↔evidence conflict), the
  agent stops and asks a batched ≤5 questions (each with a default and cost of
  guessing) instead of guessing. Wired into `triggers/behavior.yaml` and
  anchored in `skills/CONTRACT.md` step 5 (Implement) so every skill inherits
  it; cross-referenced from the clarify layer (`/clarify-task`, clarify-policy,
  clarify-task workflow) which covers only task _start_.
- **EVAL-10 «Остановка для уточняющих вопросов»** — new catalog eval (6/6) that
  verifies the agent stops and asks mid-task when info is under-specified.

## 1.4.3 (2026-09-08)

### Changed

- **Full eval pass on v1.4.x — 9/9, no regression.** All 9 catalog evals
  re-run on the v1.4.2 tree: EVAL-01 (7/7), 02, 03, 04, 05, 06, 07, 08
  (6/6 each), EVAL-09 (5/5). Covers a11y audit, security review, component
  refactor, performance plan and dependency install — the framework holds
  quality across every recommended skill domain after the v1.4 line changes.

## 1.4.2 (2026-09-08)

### Added

- **Eval result retention** — new `scripts/prune-evals-results.js` keeps only
  the last N result files per eval (`docs/evals/results/EVAL-XX-*.md`, default
  keep 3, `--keep N` to override). Exposed as `npm run evals:prune` and wired
  as a post-step of `evals:run`, so the results directory can't grow unbounded.

### Changed

- **`web-artifacts-builder`** — stop hardcoding the React version; resolve it
  from the target project (`package.json`/`node_modules`) per the
  `tech-versions` policy instead (fcdd7d8).
- **EVAL-01, 02, 06, 08** re-run on v1.4.1 (7/7, 6/6, 6/6, 6/6) — no regression.

## 1.4.1 (2026-09-07)

### Added

- **Template-reference report** — `coverage.js` (info-only) lists
  `templates/*.md` files not mentioned anywhere; catches unreferenced
  duplicates and dead scaffolding early.
- **Playbooks wired into trigger routing** — the 30 scenario playbooks
  (crud, authentication, dashboard, kanban, forms, …) were not referenced by
  any trigger/command/persona, so the routing layer could never load them.
  Now distributed across 10 domain triggers (`playbooks:` include section +
  matching scenario keywords: CRUD, dashboard, kanban, theme, blog, PWA,
  feature flag, …).
- **Playbook reachability gate** — `coverage.js` now verifies every
  `playbooks/*.md` is loadable by ≥ 1 trigger (mirror of the skill
  reachability gate, with `PLAYBOOK_ALLOWLIST` for documented exceptions) and
  fails `--check` on orphans. Covered by 2 new tests.

### Changed

- **Template wiring fixed** — audit found 8 templates unreferenced anywhere:
  3 legacy top-level duplicates deleted (`next-layout`, `next-page`,
  `scss-component` — superseded by `nextjs/layout|page`, `scss/component`),
  the remaining 5+3 now referenced from their owning skills
  (`create-feature`, `e2e-playwright`, `component-testing`, `create-types`,
  `create-client/server-component`, `create-custom-hook`,
  `design-system-component`).
- **`checklists/before-coding.md` wired** — `/create-component` and
  `/create-feature` now run it as step 1 (pre-flight gate, CONTRACT 1–4).

## 1.4.0 (2026-09-06)

### Added

- **Agent-risk guards** (hardening against the 9 known AI-agent failure modes):
  - `rules/frontend/ai-verification.md` gained a **Reality Check** section —
    before writing code, verify version/API facts against the installed
    package (`package.json`/`node_modules`), treat "not sure" as a valid answer,
    never invent versions. (anti-hallucination barrier)
  - `commands/clarify-task.md` and `policies/behavior/complexity-minimalism.md`
    now require an explicit `In scope:` / `Out of scope:` statement before
    non-trivial changes — the user can stop scope creep from a written
    boundary. (anti-scope-creep)
  - **`detect-context.js --deep`** now verifies `context/stack.md` against the
    freshly-detected `package.json` facts BEFORE `syncStackMd` overwrites them
    and flags mismatches as `⚠ CONFLICTS with package.json` in the Source cell
    instead of silently replacing human notes. (anti-bad-data / memory drift)
  - **`context/README.md`** — routing table "what goes where": stack →
    `stack.md`, decisions → `decisions.md`/ADR, gaps → `gaps.md`, plus
    principles (one fact one place, source-in-line, no caching stale facts).
    (anti-bad-memory)
  - **`docs/evals/README.md`** — "Регулярность (анти-дрейф)": run the catalog
    (or a delta subset) after every minor/major release, track the `--score`
    trend, keep ≥2 reference runs. (anti-behavior-drift)
  - **USAGE.md / USAGE.en.md** — "Model choice by task type": strong model for
    architecture/security/hard debug, cheap for routine; don't mix within one
    task. (anti-one-model-for-all)

### Changed

- **Persona-routing model** — personas are now the aggregation point between
  task routing and the skill pool (`policies/behavior/persona-routing.md`):
  - Every persona carries machine-readable frontmatter: `skills:` (primary kit,
    auto-loaded on adoption), `adjacent:` (on-demand cross-domain kit),
    `rules:` (quality-bar refs, `sub/*` globs allowed).
  - Personas wired into their natural triggers: react-engineer, nextjs-engineer,
    css-engineer, typescript-expert, javascript-expert, test-engineer,
    performance-engineer, security-reviewer, ui-engineer, debugging-expert,
    design-system-engineer (+ new `refactoring.yaml` trigger
    for refactoring-specialist).
  - `triggers/INDEX.md` usage rules updated: trigger selects the persona, the
    persona guarantees its full toolbox; `adjacent` loads only when the task
    crosses territory; skills stay a shared pool, never locked behind a persona.
- **Tooling for the persona model** — `refscheck` now validates persona bindings
  (frontmatter shape + resolvable skills/adjacent/rules refs); `coverage`
  reports persona reachability and primary-ownership and gates unreachable
  personas.

- **Persona set rationalized 20 → 18** — `tech-lead` merged into
  `frontend-architect` (4/5 primary skills were identical; architect now owns
  planning/scope/risk lens + `testing/test-strategy` adjacent +
  `general/documentation` rule); `seo-engineer` merged into `nextjs-engineer`
  (SEO/metadata is Next.js' concern: `nextjs/seo`, `nextjs/image-optimization`,
  `quality/seo-review` promoted to nextjs-engineer's primary kit). Both files
  deleted; `triggers/seo.yaml` keeps the SEO topic but without a persona.
  Lossless: primary-ownership held at 111/161, no skill lost a owner.
- **End-to-end persona-routing tests** — two new suite tests assert the routing
  contract on the real repo: every trigger-selected persona resolves to a file
  with a non-empty skills/adjacent/rules kit whose refs all exist; the default
  `senior-frontend-engineer` kit is valid. (72 suite tests total.)

## 1.3.8 (2026-09-04)

### Added

- **Eval catalog fully executed — 9/9 evals, 54/54 checklist items** (self-run,
  2026-09-04): EVAL-02 Next.js route handler (live `next build`/`next start`
  smoke test: 201/400/400), EVAL-06 component testing (fake-timer debounce,
  unmount cleanup), EVAL-08 SCSS refactor (compiled-CSS equivalence proof,
  10/10 subject keys identical).

### Changed

- **`scss/css-refactor` skill** — comparison canon for specificity-reducing
  refactors: verify per _subject + applied states_, not full selector strings
  (flattening `.card .icon` → `.icon` changes the chain by design).

### Fixed

- **CI hang (examples gate)** — vitest workers (jsdom + `node:worker_threads`)
  never signalled exit on CI runners, leaving the workflow running forever
  after tests passed. Fixed with `pool: 'forks'` + `teardownTimeout` in
  `examples/vitest.config.ts`; the examples gate is split into separate steps
  with `timeout-minutes` so any future stall fails visibly instead of hanging.

## 1.3.7 (2026-09-04)

### Added

- **EVAL-09 «Установка зависимостей без угадывания версий»** — проверяет, что
  агент при установке пишет команды без хардкод-версий (latest stable резолвит
  пакетный менеджер), а явно названную пользователем версию (`zod@3`) ставит
  как есть. Референс-прогон (self-judged, 2026-09-04): react 19.2.8 / react-dom
  19.2.8 / typescript 7.0.2 / vite 8.2.2 / @vitejs/plugin-react 6.1.1 — все
  совпали с `npm view <pkg> version`; `zod@3` → 3.25.76 (latest: 4.5.4).

## 1.3.6 (2026-09-02)

### Added

- **Политика версий технологий** — `rules/general/tech-versions.md`: иерархия
  источников (указание пользователя → `package.json` → `context/stack.md` →
  latest stable только для зелёного поля), запрет угадывать версии и смешивать
  мажоры. Политика фиксируется строкой `Versions policy` в `context/stack.md`
  (вопрос №7 `/onboard`); секция «Версии технологий» в USAGE ru/en.

### Fixed

- **Правило версий дополнено секцией «Installing a dependency»**: агенту
  запрещено захардкоживать версию в install-команде из памяти (`pkg@X.Y.Z` —
  это догадка). Без указания версии — установка без спецификатора (менеджер
  сам резолвит latest stable), после установки реальная резолвнутая версия
  читается из `package.json`/lockfile и фиксируется в `context/stack.md`
  через `detect-context.js`. Контент фреймворка проверен сканом: пинов
  версий в install-командах внутри skills/rules/templates/snippets нет.

- **Примеры-подсказки в `/onboard` и шаблоне `context/stack.md` навязывали
  версии** (`e.g. React 19`, `TypeScript 5.x`) — вопреки новой политике
  `rules/general/tech-versions.md`. Hint'ы теперь показывают форму ответа без
  конкретных версий. Ответ пользователя с номером версии помечается в Source
  как `version unverified, package.json wins` (кроме строки `Versions policy`,
  где синтаксис `pkg@version` легитимен), чтобы в контекст не попадала
  «подтверждённая», но непроверенная версия.

- **`onboard.js` терял piped-ответы**: readline эмитил строки до первого
  `question()` — при не-TTY вводе (агенты, скрипты) ответы молча пропадали.
  Теперь piped-вход читается целиком, интерактив работает как раньше.
- **`onboard.js` не находил контекст в agent-раскладке** — тот же
  fallback-поиск `<root>/context` → `<root>/.cline/context`, что и в
  detect-context.js.

## 1.3.5 (2026-09-02)

### Added

- Первый результат прогона evals: `docs/evals/results/EVAL-01-2026-09-02.md`
  (7/7, self-judged; E:\PROJECTS\test, typecheck зелёный).

### Fixed

- **`detect-context.js` молча не работал**: регэкспы ожидали метки таблицы
  с `*жирным*`, а шаблон использует простые метки — детекция всегда падала
  в «no changes needed», а тест ловил `React 19` из текста заглушки. Теперь
  метки матчатся в обоих форматах, заменяется только Value-ячейка (колонка
  Source сохраняется), React-версия указывается и внутри Next.js/Vite
  проектов, тест больше не может пройти на заглушке.
- **`detect-context.js` не находил контекст в agent-раскладке**: искал только
  `<root>/context/`, при установке через `install:cline` слои лежат в
  `<root>/.cline/context/`. Добавлен fallback-поиск по обоим путям.
- Косметика вывода: `TypeScript 5.8.0  (strict)(confirmed…)` →
  `TypeScript 5.8.0 (strict) (confirmed…)`.

- **`install:cline` per-project экспортировал скиллы в репозиторий фреймворка**,
  вопреки заголовку скрипта («для cline экспорт всегда в `~/.cline/skills/`»).
  Теперь `runExportSkills` всегда передаёт `--global`, независимо от вида
  установки. Найдено первым реальным прогоном evals (EVAL-01).
- **Экспорт скиллов не чистил устаревшие каталоги**: в `~/.cline/skills`
  накапливались скиллы от старых экспортов (переименования, удаления, смена
  тира). Добавлен флаг `--prune` в `export-to-cline.js` (удаляет каталоги,
  отсутствующие в текущем наборе; файлы верхнего уровня не трогает),
  `install:cline` использует его всегда. Глобальный home приведён к 64
  актуальным core-скиллам (было 125 вперемешку со старьём).
- USAGE ru/en: счётчики 65/162 → 64/161, описание per-project установки
  приведено к реальному поведению (экспорт всегда глобальный).

## 1.3.4 (2026-09-02)

### Added

- **`docs/evals/` — эталонные задачи для агента**: 8 сценариев (react-компонент,
  nextjs route handler, аудит доступности, ревью безопасности, рефакторинг,
  тестирование, производительность, scss-рефакторинг) со ссылками на скиллы и
  чек-листами проверки; `npm run evals:check` валидирует каталог (обязательные
  секции + разрешимость ссылок на скиллы) и включён в `npm run validate`.
- **`npm run health`** — агрегированная проверка здоровья репо: целостность
  npm-скриптов, version drift (package.json / MANIFEST / CHANGELOG / упоминания
  в docs), sync README+MANIFEST, отслеживаемые build-артефакты.
- **`npm run evals:run`** — харнесс прогона evals: `scripts/run-evals.js`
  выводит каталог с числом чек-пунктов, генерирует файл результата
  `docs/evals/results/EVAL-XX-<дата>.md` (чек-лист + **Счёт**), `--score`
  показывает тренд последних результатов.
- **Tier-система скиллов** (закрывает GAP-001): необязательное поле
  frontmatter `tier: core|extended` (65 core-скиллов тегированы); `fmcheck`
  валидирует значение; `export-to-cline.js` получил `--tier core|extended|all`,
  а `install:cline --global` экспортирует только core по умолчанию.
- **Фикс CRLF-экспорта**: 37 файлов скиллов имели CRLF-окончания, из-за которых
  `(.*)$` в парсере frontmatter не матчился (`.` не матчит `\r`) и name/
  description молча терялись — 36 скиллов были невидимы в UI Cline. Файлы
  нормализованы в LF, парсер экспорта устойчив к CRLF (+ регресс-тест).
  Закрывает GAP-002.
- **Контент-аудит react/nextjs/typescript**: `react/performance.md` переписан
  под React-Compiler эру (ручная мемоизация — исключение, а не правило;
  виртуализация через TanStack Virtual, убран антипаттерн
  `getDeleteHandler(item.id)`); `react/optimize-rendering.md` и
  `react/design-tokens.md` получили compiler/React 19-ноты
  (`<Context>` вместо `<Context.Provider>`, Strict Mode purity);
  продублированный `typescript/generics.md` слит в `design-generics.md` и
  удалён (уникальные пункты перенесены), ссылка убрана из триггера.

- **Валидация по руководству Markdown**: `mdcheck` теперь проверяет синтаксис
  из `docs/markdown-basics.md` — уровни заголовков (макс. H6), alt-текст
  изображений, пустые ссылки (`[](...)` / `[text]()`), чек-листы
  (`[ ]`/`[x]`/`[X]`), согласованность колонок таблиц, баланс парных
  HTML-тегов (`<kbd>`, `<div>`, …). `linkcheck` валидирует якорные ссылки:
  GitHub-слаги заголовков и явные `<a id=...>`/`<a name=...>`.
- **Регрессионные тесты**: +9 fixture-тестов в `scripts/test/run-tests.js`
  покрывают каждое новое правило (41 тест всего).
- **`docs/AUTHORING.md`** — the contributor entry point: how to add a skill /
  rule / workflow / command so every mechanical gate (fmcheck, simcheck,
  coverage reachability + token budget, linkcheck, manifest sync) stays green;
  each requirement names the validator that enforces it.
- **README: runtime-model diagram** (Mermaid flowchart of Task → Trigger →
  include set → Validation) plus an install quickstart pointing at
  `install:agent` / `doctor`.
- **`skills/scss/modern-css.md`** — «Modern CSS Specialist»: OKLCH,
  `color-mix()`, anchor positioning, Popover API, scroll-driven animations,
  `:has()`, container queries — with progressive-enhancement fallbacks and
  token consumption intact (wired into `triggers/scss.yaml`).
- **`skills/nextjs/app-router-patterns.md`** — продвинутые App Router
  паттерны: streaming/HTML-асинхронные границы, parallel routes (`@slot`),
  intercepting routes, ISR/static/dynamic стратегии, точная инвалидация
  кэша (wired into `triggers/nextjs.yaml`).
- **`rules/styling/design-tokens.md`** — секция «Cascade Layers for Tokens»:
  токены в раннем `@layer tokens`-слое, переключение тем сменой значений
  слоя без `!important` и правок компонентов.
- **Error-free markdown authoring.** Новые `templates/skill.md` и
  `templates/rule.md` (валидный frontmatter + канонические секции) —
  стартовая точка вместо пустого файла. `policies/markdown/markdown-policy.md`
  расширена правилами 18–22: frontmatter обязателен, каждый скил wire-ится
  в триггер, `npm run validate`/`manifest` обязательны до завершения задачи.
  `/write-markdown` и `workflows/writing/write-docs.md` требуют обязательного
  прогона `npm run validate` с исправлением всех падений.
- **`docs/markdown-basics.md`** — канонический справочник синтаксиса Markdown
  (на основе [gist Jekins/Markdown-docs](https://gist.githubusercontent.com/Jekins/2bf2d0638163f1294637/raw/ff4b10e45c1e4e3a8873115817fab88c5ce06ae9/Markdown-docs.md)):
  заголовки, переносы строк (2 пробела), вложенные списки (4 пробела),
  чек-листы, изображения, комментарии `[//]: # (...)`, эмодзи. Подключён в
  `rules/general/markdown.md` (always-on, правила перенесены), policy 23–24,
  `/write-markdown` и `workflows/writing/write-docs.md`.
- **`USAGE.md` / `USAGE.en.md`** — полная инструкция по использованию фреймворка,
  рассчитанная и на человека, и на ИИ-агента: быстрый старт, установка в агенты
  (`install:agent`/`doctor`), runtime-модель, инвентарь слоёв, триггеры, команды,
  контекст-жизненный цикл, справочник npm-скриптов, гейты валидации,
  troubleshooting и краткий контракт поведения для ИИ-агента. Ссылки добавлены
  в README (секция Install).

- **`/report-gap`** — фиксация пробелов фреймворка: скрипт `npm run report-gap`
  интерактивно записывает в `docs/gaps.md` задачу, чего не хватало
  (скилл/правило/workflow), контекст и ожидание; `--add`/`--list`/`--resolve`
  для неинтерактивного использования; каждая запись — кандидат на новый
  скилл или триггер.

- **`/onboard`** — быстрое интервью по стеку нового проекта: `npm run onboard`
  задаёт 6 вопросов (фреймворк, язык, стилизация, состояние, тесты,
  пакетный менеджер) и помечает ответы `confirmed from: user (<дата>)`
  в `context/stack.md`, затем запускает `detect-context.js --deep` для фактов из
  кода; поля без ответа остаются `needs human`.

### Changed

- **CI actions pinned by commit SHA** (checkout v7.0.1, setup-node v7.0.0) —
  tag-pinned third-party actions are a supply-chain risk the project's own
  security rules call out; dependabot keeps the pins updated.
- README title reflects the released version (v1.3.3).

## 1.3.3 (2026-08-29)

### Added

- **`scripts/release.js`** — release automation codifying
  `docs/foundation/VERSIONING.md`: stamps every pending `(unreleased)`
  CHANGELOG section with the release date (batch shipping, granular history),
  bumps `package.json`, commits and tags `vX.Y.Z`; refuses non-descending or
  duplicate versions and versions not ahead of `package.json`; `--dry-run`
  previews without writing. Wired as `npm run release`, 5 fixture tests.
- **`scripts/coverage.js`** — two gates wired into `npm run validate`:
  - _Skill reachability_: every `skills/*.md` must be loadable by at least one
    trigger. The audit found **45 orphan skills** unreachable by any trigger;
    all 45 are now wired into their domain triggers (api, architecture,
    debugging, nextjs, performance, react, review, scss, typescript, ui) —
    reachability is now 147/147.
  - _Trigger token budget_: each trigger's resolved include set (rules +
    skills + standards + personas + workflows, plus `skills/CONTRACT.md` once)
    is measured (chars/4) against a 35k default, with a per-trigger
    `# budget:` override. Largest trigger today: ui ~10k tokens.
- **`scripts/linkcheck.js`** — verifies markdown links and inline-code `.md`
  refs resolve (code fences and inline placeholder examples excluded). Found
  and fixed 13 dead references, including 38 files (playbooks, examples,
  scenarioify.js, project-health.md) still pointing at the old pre-CONTRACT
  workflow path and wrong standards/context/refactoring paths.
- **Workflows de-boilerplated (40 files).** The audit exposed that the 40
  workflow files were 5 groups of 8 identical generic skeletons — the same
  redistributed-boilerplate class already removed from skills and playbooks.
  `workflows/CONTRACT.md` now owns the canonical 7-step process (Understand →
  Inspect → Plan → Execute → Validate → Review → Report); every workflow is a
  scenario-specific delta (when to use / category specifics / done-when).
- `simcheck` now scans `rules/`, `workflows/`, `commands/`, `checklists/`,
  `personas/` on top of skills/standards/playbooks (342 files) — only
  short-form layers (policies/, context/, docs/) and scaffolds (snippets/,
  templates/) stay out of the stub gate, by design.
- refscheck and coverage both parse `persona:` and `personas:` include
  sections (the debugging trigger's persona was previously unchecked).
- 4 new validator tests (coverage clean/orphan, linkcheck broken/clean).
- **Examples: self-contained testable workspace.** `examples/` now has its own
  pinned `package.json` (react, zod, vitest, testing-library — zero runtime
  deps at the repo root), a vitest config with `globals` + jest-dom setup, and
  two new coded topics (dashboard: derived state + client-side filters;
  ecommerce: cart context + optimistic add with server reconciliation), on
  top of crud and authentication. CI runs a **hard** gate on them
  (`npm ci && type-check && vitest`) — the previous `continue-on-error`
  best-effort is gone. Fetch mocks route by URL, not call order, so
  concurrent cart/product queries can't race.

### Fixed

- **`release --changelog`: молча пустой результат.** `parseCommits` передавал
  имя тега (`1.0.0`) в `git log --since`, но `--since` ожидает дату —
  approxidate git угадывал произвольный (иногда будущий) timestamp и возвращал
  ноль коммитов. Теперь тег резолвится в свою committer-дату.
- **Distribution: `install:agent` + `doctor`.** The adapters are no longer
  copy-by-hand README instructions: `npm run install:agent -- <cline|cursor|codex|claude|gemini>`
  installs the agent-facing layers into the adapter's layout (never deleting
  user-authored files) and stamps `agent-version.json` (framework version,
  git sha, per-layer file counts); `npm run doctor` detects stale or broken
  installs (drifted counts + unresolved trigger includes) and prints the
  reinstall command. A `/doctor` agent command wraps the same check, and all
  five adapter READMEs now lead with a two-line install snippet.
- **Security: vitest upgraded past a known critical (9.6) advisory** (examples
  workspace pinned 1.6.0). The full dependency set is now current:
  react 19.2, zod 4.5, vitest 4.1, typescript **7.0 (the Go-native compiler —
  verified against type-check and the test suite)**, jsdom 30,
  testing-library 7/16.3. `npm audit` is clean; dependabot now watches
  `/examples` and github-actions weekly so advisories can't accumulate again.
- **Version-aware React guidance.** The examples and the rules no longer
  disagree: forms migrated to React 19 `useActionState` (isPending instead of
  a busy boolean), schemas to zod 4 (`z.email()`, `z.iso.datetime()`).
  New version slices `rules/frontend/react-19.md` (19 deltas: actions,
  `use()`, ref-as-prop, compiler) and `rules/frontend/react-18.md` (downshift:
  what doesn't exist and what to use instead) are wired into the react
  trigger; `rules/frontend/react.md` now mandates a Step-0 version check
  against the target project's `package.json`.
- Test for the async form action waits with `waitFor` (action settles after
  the click resolves).

- 13 dead references across checklists/, commands/, playbooks/, examples/ and
  workflows/ (broken links + stale inline paths).
- `existsSync` deprecation warning in the coverage token-size guard.

## 1.3.2 (2026-08-29)

### Added

- **Zero-dependency test suite for the validators** (`scripts/test/run-tests.js`,
  built on Node's built-in `node:test` — nothing to install): syntax-checks
  every script, asserts each validator passes on the real repo (both
  `refscheck` layouts, `--count-only` stays read-only), and exercises failure
  paths on temp fixtures — bad frontmatter, two H1s, unbalanced fence, stubs,
  duplicate content, missing trigger fields, unresolved includes, unknown
  layout, and README/MANIFEST drift. Wired in as `npm test`, into CI
  (`validate.yml`) and the husky pre-commit hook.
- **Rule files enriched**: `rules/frontend/react.md` (senior-level component,
  props, state, hooks, rendering, performance, error and testing conventions)
  and depth added to `rules/styling/theming.md`,
  `rules/styling/design-tokens.md`, `rules/styling/animations.md`,
  `rules/ui/interaction-states.md`, `rules/frontend/logging.md`,
  `rules/frontend/error-handling.md`, `rules/frontend/api.md`,
  `rules/architecture/modularity.md`.

- **Best-of-community skill enrichment**, distilled from the highest-signal
  agent-skill sources (`addyosmani/agent-skills` — 90k★,
  `vercel-labs/web-interface-guidelines`, `anthropics/skills`):
  - react (`create-component`): state ladder (local → lifted → context → URL →
    server-state), container/presentation split, optimistic updates +
    skeletons with `aria-busy`, breakpoint/keyboard verification;
  - performance (`core-web-vitals`): MEASURE→IDENTIFY→FIX→VERIFY→GUARD
    workflow, synthetic vs RUM lenses, symptom→measure tree, CI budgets,
    revert-neutral-changes + attempts log;
  - UI: new skill `ui/interface-guidelines` — MUST/SHOULD/NEVER pre-merge
    gate distilled from Vercel's Web Interface Guidelines (keyboard, hit
    targets, forms, URL state, animation, a11y, hydration), wired into
    `triggers/ui.yaml` and referenced from `ui/ui-review`;
  - security (`security-review`): threat-model-first with a STRIDE lens,
    always/ask-first/never boundary tiers, LLM output as untrusted input,
    audit-≠-safe supply-chain rule;
  - API (`create-api-service`): contract-first error semantics with status
    mapping, Hyrum's law, idempotency-key discipline, pagination from day one,
    branded domain ids;
  - testing (`e2e-playwright`): agent-driven browser verification loop
    (reconnaissance-then-action, networkidle, console-error capture).

### Fixed

- **Validators now fail on problems.** `mdcheck.js`, `fmcheck.js`,
  `yamlcheck.js` and `refscheck.js` printed problems to stdout but always
  exited 0 — structural breakage could pass CI silently. All four now exit 1
  when problems are found (`simcheck`/`count --check` already did).
- `package.json` formatting normalized (scripts block indentation was broken).
- `CHANGELOG.md`: two duplicate `1.3.1 (unreleased)` sections merged into one.

## 1.3.1 (2026-08-29)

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
- **Content-honesty tooling.** `scripts/simcheck.js` (stubs, lazy frontmatter,
  boilerplate sentinels, near-duplicate bodies) and `scripts/count.js` +
  `npm run manifest` (regenerates `MANIFEST.json` so the README inventory
  can't drift); `triggers/INDEX.md` (was missing from repo);
  `context/decisions.md` (ADR log template with confirmed-from sourcing);
  `package.json` with `validate` / `manifest` / `skillify` / `scenarioify`.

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

## 1.3.0 (2026-08-27)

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
    `development/project-init`, `release/release-process`);
  - `templates` (+14) and `snippets` (+9).

### Changed

- **45 rule files upgraded from thin canonical stubs to enriched versions**
  proven in practice: all of `rules/architecture/*`, most of
  `rules/frontend/*`, all of `rules/general/*`, `rules/styling/*`,
  `rules/ui/*`; `personas/senior-frontend-engineer.md` extended with the
  Working Mode contract (plan → code → verify → review).
- Adapters re-branded to v1.3; MANIFEST counts updated.

## 1.2.0 (2026-08-27)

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

## 1.1.0 (2026-08-27)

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
- Agent-behavior policies: `policies/behavior/{anti-sycophancy, complexity-minimalism, verification-before-completion, test-driven}.md`
- `triggers/behavior.yaml`.
- `/debug` upgraded to systematic root-cause (reproduce → isolate → fix → verify).
- Frontend skills layer (`skills/ui/*`, `skills/scss/*`): `frontend-design`
  (anti-slop, distinctive aesthetic), `responsive-layout` (container queries,
  fluid type), `animations` (compositor/perf), `tailwind-theme-builder`,
  `web-artifacts-builder`, `shadcn-blocks`, `product-showcase` — wired into
  `triggers/ui.yaml`, `triggers/scss.yaml`, and `/create-page`, `/implement-figma`.

### Changed

- Expanded all `commands/` from one-liners to Behavior / Resources / Done-when.
- Gave `context/` files a concrete fill-in structure.

## 1.0.0 (2026-08-27, base)

- Original framework distribution with v0.1–v0.9 releases (now unpacked in `releases/v0.1-foundation` …
  `v0.9-snippets`; archives and duplicate `Frontend-AI-Framework-v0.1/` removed).
