# Codex Adapter — v2

Use the canonical framework through the v2.5 runtime model.

## Install

```bash
npm run install:agent -- codex /path/to/your/project
npm run doctor /path/to/your/project/.agents/framework
```

Reference the installed layers from `AGENTS.md` by path (on-demand reading);
the installer never touches `AGENTS.md` itself.

## Mapping

- **Triggers** → `AGENTS.md` (auto-loaded); use `triggers/*.yaml` to select
  rules/skills for a task by path/keywords.
- **Context** → project facts; `context/*.md` fill-in templates.
- **Policies** → always-on guidance from `policies/*`.
- **Commands** → `/` commands → `commands/*.md` prompts.
- **Skills/Workflows** → loaded on demand per task.

## Placement

```text
AGENTS.md                  # compact runtime model + link to framework
# (optional) .github/AGENTS.md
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

## Skill export (Agent Skills)

Native `SKILL.md` skills for Codex (Agents) are exported from the framework's
`skills/` layer into `<project>/.agents/skills/<name>/SKILL.md`:

```bash
npm run export:agent-skills -- --project /path/to/your/project
```

- Default tier: `core`. Use `--tier extended` or `--tier all` to include more.
- `--prune` removes only skill dirs written by this exporter (FAIF marker);
  user-placed skills are never touched.
- The export is idempotent: re-running produces no diff.

## Note

Keep AGENTS.md compact; reference heavy files by path and read on demand — do not
embed the whole framework into AGENTS.md.
