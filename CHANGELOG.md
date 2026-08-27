# Changelog

## 1.1.0

### Added

- Policies layer (`policies/*`) — 10 non-negotiable constraint files.
- Triggers layer (`triggers/*.yaml`) — 14 topic routers (api, nextjs, react,
  review, scss, testing, typescript, ui, **performance, security, accessibility,
  forms, git, seo**).
- Context layer (`context/*.md`) — 8 fill-in templates for project facts.
- Commands layer (`commands/*.md`) — 12 expanded `/`-style task entry points.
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
