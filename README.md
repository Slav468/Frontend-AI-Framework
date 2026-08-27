# Frontend AI Framework v1.3.0

## What's new in v1.3

- **Cline installation library backported** (~130 files): new top-level layers
  `checklists/` (pre-coding / commit / PR gates), `examples/` (7 scenario
  walkthroughs), `prompts/` (utility prompts); `rules/frontend` gained
  conditional-stack rules (`react-19`, `react-compiler`) and agent-conduct rules
  (`ai-behavior`, `ai-verification`); 25 new skills, 4 end-to-end workflows,
  14 templates and 9 snippets added.
- **Content upgraded**: the 45 rule files that had been enriched in practice
  during real usage (architecture, frontend, general, styling, ui) now carry
  the detailed in-repo versions instead of thin canonical stubs;
  `personas/senior-frontend-engineer` includes the Working Mode contract.
- Validators stay green: 151 skills with frontmatter, 454 md files, 89/89
  trigger includes resolve.

## What's new in v1.2

- **Canonical library unpacked to the repo root** — `rules/`, `standards/`,
  `personas/`, `skills/`, `workflows/`, `playbooks/`, `templates/`, `snippets/`
  are now first-class top-level layers; every `triggers/*.yaml` include
  resolves literally against them (verified: 89/89 refs).
- The `releases/v0.1–v0.9` archive is gone; original foundation documents were
  kept under `docs/foundation/` (`LICENSE`, `CONTRIBUTING.md`,
  `CODE_OF_CONDUCT.md` promoted to the repo root).
- Validators extended: `mdcheck.js` covers all 420 md files; `releases-mdcheck`
  retired with `releases/`.

## Architecture Upgrade

v1.1 adds:

- **Policies** — non-negotiable constraints (`policies/*`)
- **Triggers** — routing based on paths, keywords or task type (`triggers/*.yaml`)
- **Context** — project-specific facts (`context/*.md`), fill-in templates
- **Commands** — human-invoked task entry points (`commands/*.md`)

## Runtime model

```txt
Task
→ Understand / Clarify   (confirm goal, scope, acceptance — ask if unclear)
→ Trigger
→ Context
→ Persona
→ Relevant Rules
→ Skill
→ Workflow
→ Validation
```

> The **Understand/Clarify** step (via `/clarify-task`) ensures the task is
> understood before building. It also seeds/updates `context/` (`/init-context`
> for greenfield, `/sync-context` for existing repos).

## Layer inventory

| Layer      | Purpose                                               | Count      |
| ---------- | ----------------------------------------------------- | ---------- |
| policies/  | always-on, non-negotiable                             | 17 files   |
| triggers/  | topic routing (paths/keywords)                        | 17 yaml    |
| context/   | project facts (fill-in templates + sourcing)          | 8 files    |
| commands/  | `/`-style task entry points                           | 18 files   |
| rules/     | coding & process rules (enriched library)             | 51 files   |
| standards/ | verifiable quality standards                          | 52 files   |
| personas/  | expert-reviewer perspectives                          | 21 files   |
| skills/    | focused capability guides                             | 152 files  |
| workflows/ | repeatable processes                                  | 49 files   |
| playbooks/ | end-to-end scenario playbooks                         | 31 files   |
| templates/ | scaffolding templates                                 | 43 files   |
| snippets/  | drop-in code snippets                                 | 51 files   |
| checklists/| verification gates (coding / commit / PR / release)   | 11 files   |
| examples/  | scenario walkthroughs                                 | 7          |
| prompts/   | utility prompts                                       | 9 files    |
| docs/      | authoring guides + foundation docs                    | 20 files   |
| adapters/  | platform bridges (cli, cursor, codex, claude, gemini) | 5          |

## Agent behavior

`policies/behavior/*` shape general agent conduct (beyond frontend specifics):

- **anti-sycophancy** — never just agree; verify and push back with evidence.
- **complexity-minimalism** — smallest maintainable solution; avoid over-engineering.
- **verification-before-completion** — never claim "done" on assumption; show evidence.
- **test-driven** — write tests first where the project's test setup supports it.

`triggers/behavior.yaml` activates these when a request is about process,
planning, simplicity, testing, or correctness. `/debug` follows a systematic
root-cause cycle (reproduce → isolate → fix → verify).

## Frontend skills layer

`skills/ui/*` and `skills/scss/*` extend the canonical library skills (merged
from v0.5) with techniques inspired by the best community skills:

- **frontend-design** — choose a distinctive aesthetic direction before code and
  avoid generic "AI slop" (palette, type, signature element, copy).
- **responsive-layout** — modern adaptive layouts: container queries, fluid
  typography (`clamp()`), CSS Grid auto-fit, mobile-first breakpoints.
- **animations** — animation performance: compositor-only properties, avoiding
  layout thrashing, scroll-linked motion, blur-filter costs, reduced motion.
- **tailwind-theme-builder** — token-driven Tailwind theming (v4 `@theme` / v3
  config), dark mode, no token drift.
- **web-artifacts-builder** — assemble multi-file React+Tailwind+shadcn artifacts
  and bundle to a single HTML.
- **shadcn-blocks** — reuse accessible component/section blocks over rebuilding.
- **product-showcase** — present a product clearly (hero, proof, pricing, CTA).

These are wired into `triggers/ui.yaml` and `triggers/scss.yaml` and referenced by
`/create-page` and `/implement-figma`.

## Triggers

`triggers/*.yaml` map a `match` (paths + keywords) to the `include` set of
rules/skills/standards/personas/workflows to load. This is how the framework
stays dynamic — load only the relevant slice per task.

## Commands ↔ wiring

Each `commands/*.md` lists the policies/triggers/context/skills it activates and
a "Done-when" gate. Examples: `/create-component`, `/create-feature`,
`/review-code`, `/security-audit`, `/a11y-audit`, `/prepare-release`.

## Context lifecycle

`context/` is a sourced, verifiable set of project facts, not a place to guess:

- **Greenfield** (`/init-context`) — agent asks a short, high-impact set of
  questions and records the answers; what is not stated stays `needs human`.
- **Existing repo** (`/sync-context`) — agent extracts facts from code/configs
  (`package.json`, configs, structure, services) and tags each `confirmed from:`.
- **Per task** (`/clarify-task`) — agent asks only the unclear, high-impact
  questions to confirm goal/scope/acceptance before building, and can update
  `context/` from the answers.

Two policies keep this honest: `policies/context/context-truthfulness.md`
(never fabricate facts; mark `confirmed from:` / `needs human`) and
`policies/context/clarify-policy.md` (ask only what matters, ≤5, one batch,
don't interrogate).

## Adapters

`adapters/*/README.md` translate the same runtime model to each CLI (Cline,
Cursor, Codex, Claude Code, Gemini CLI) as a compact always-on file + on-demand
loading.
