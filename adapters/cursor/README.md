# Cursor Adapter — v2

Use the canonical framework through the v2.5 runtime model.

## Install

```bash
npm run install:cursor /path/to/your/project        # per-project: layers → <project>/.cursor/, skills → <project>/.cursor/skills/
npm run install:cursor -- --global                  # global: layers → $CURSOR_HOME, skills → ~/.cursor/skills/ (core tier)
npm run doctor /path/to/your/project/.cursor        # verify the install
```

## Mapping

- **Rules** → `.cursor/rules/*` (`.mdc`), scoped + always-on essentials.
- **Skills** → `.cursor/skills/<category>/<name>/SKILL.md` (Agent Skills standard) — auto-exported by
  the installer; `npm run export:cursor-skills` reruns it (`--global`, `--tier`, `--prune`, `--dry-run`).
- **Triggers** → path-aware activation (`.mdc` `globs`); `triggers/*.yaml` informs
  which files to activate per domain.
- **Personas** → agent roles (Cursor roles / command agents).
- **Commands** → reusable commands or prompts (`commands/*.md`).
- **Context** → project facts; `context/*.md` templates.

## Placement

```text
.cursor/
├── rules/                    # rules layer + 00-faif-runtime.mdc (alwaysApply)
├── skills/                   # Agent Skills export: <category>/<name>/SKILL.md
├── commands/ triggers/ …     # remaining layers, on demand
└── agent-version.json        # install stamp for `doctor`
```

## v2 runtime requirement

Before implementation, use the FAIF v2 routing/context flow:

```text
Task
→ Task Model
→ Repository Intelligence
→ Context Engine
→ Deterministic Router
→ Persona + relevant rules/skills
→ Implementation
→ Verification
→ Review
```

For a local FAIF checkout, the diagnostic commands are:

```bash
npm run repo-intel -- /path/to/project --json
npm run context:engine -- "your task" --path src/example.tsx --json
```

Do not load the whole framework. Treat `candidateTriggers` as discovery and `loadedTriggers` as the allowed default slice. Resolve project versions before loading
version-specific rules. Read project memory only when it is relevant to the current task.

## v2.5 executable runtime integration

The adapter MUST treat the runtime as the completion gate, not as optional documentation. The installer creates a compact host-native bootstrap and copies the executable
runtime subset into the adapter runtime directory. Before implementation, obtain the FAIF handoff; before reporting completion, run verification. For automated
integrations use:

```bash
node scripts/runtime.js --project /path/to/project --task="your task" --json
```

After the agent edits the project, run the same runtime with the configured implementation/rework bridge, or run `npm run agent:verify -- --json` followed by `npm run agent:judge`.
Never report DONE while deterministic verification is `FAIL`.

## Runtime model (same as framework)

Task → Task Model → Repository Intelligence → Context Engine → Router → Persona → Relevant Rules → Skill → Workflow → Implementation → Verification → Review → Memory

## Note

Prefer many small scoped `.mdc` rules over one giant file; reference canonical
content by path rather than copying it.
