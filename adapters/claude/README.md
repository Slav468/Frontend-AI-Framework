# Claude Code Adapter — v1.3

Use the canonical framework through the v1.3 runtime model.

## Install

```bash
npm run install:agent -- claude /path/to/your/project
npm run doctor /path/to/your/project/.claude
```

## Mapping

- **Triggers** → Claude Code rule files (`CLAUDE.md` + `.claude/rules/`); use
  `triggers/*.yaml` to decide which rules/skills/prompt to load for a task.
- **Context** → project facts in `.claude/` (or referenced); `context/*.md` as
  the fill-in templates.
- **Policies** → always-on rules; keep `policies/*` loaded as non-negotiables.
- **Commands** → reusable `/` commands or prompts (`commands/*.md`).
- **Personas/Skills/Workflows** → `skills/`, `workflows/` consumed on demand.

## Placement

```text
CLAUDE.md                    # compact: runtime model + link to this framework
.claude/
├── rules/                   # policies + always-on
└── (on demand) skills/, workflows/
```

## Runtime model (same as framework)

Task → Trigger → Context → Persona → Relevant Rules → Skill → Workflow → Validation
