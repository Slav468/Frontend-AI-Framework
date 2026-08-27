# Changelog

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
