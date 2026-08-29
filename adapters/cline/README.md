# Cline Adapter — v1.3

Use the canonical framework through the v1.3 runtime model.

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

## Runtime model (same as framework)

Task → Trigger → Context → Persona → Relevant Rules → Skill → Workflow → Validation
