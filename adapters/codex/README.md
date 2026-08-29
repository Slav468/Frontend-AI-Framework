# Codex Adapter — v1.3

Use the canonical framework through the v1.3 runtime model.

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

## Runtime model (same as framework)

Task → Trigger → Context → Persona → Relevant Rules → Skill → Workflow → Validation

## Note

Keep AGENTS.md compact; reference heavy files by path and read on demand — do not
embed the whole framework into AGENTS.md.
