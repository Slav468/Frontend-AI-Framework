# Cline Adapter — v2

Use the canonical framework through the v2.5 runtime model.

## Install

```bash
npm run install:agent -- cline /path/to/your/project   # or run it inside the project
npm run doctor /path/to/your/project/.cline            # verify the install
```

## Mapping

- **Triggers** → Cline rule files (`.cline/rules/*`); use `triggers/*.yaml` to
  decide which rules/skills to load for a task (path/keyword aware).
- **Context** → project facts; `context/*.md` as fill-in templates.
- **Policies** → always-on rules (`.cline/rules/`), keep `policies/*` loaded.
- **Commands** → Cline commands / slash prompts (`commands/*.md`).
- **Personas/Skills/Workflows** → consumed on demand per task.

## Placement

```text
<project>/.cline/
├── CLAUDE.md              # compact runtime model + link to this framework
├── rules/                 # policies + always-on essentials
└── (on demand) skills/, workflows/, playbooks/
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
