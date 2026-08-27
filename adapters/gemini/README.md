# Gemini CLI Adapter — v1.3

Use the canonical framework through the v1.3 runtime model.

## Mapping

- **Triggers** → `GEMINI.md` (project root); use `triggers/*.yaml` to select
  rules/skills for a task by path/keywords.
- **Context** → project facts; `context/*.md` fill-in templates.
- **Policies** → always-on guidance from `policies/*`.
- **Commands** → `/` commands → `commands/*.md` prompts.
- **Skills/Workflows** → loaded on demand per task.

## Placement

```text
GEMINI.md                  # compact runtime model + link to framework
.gemini/                   # (optional) context + policies
```

## Runtime model (same as framework)

Task → Trigger → Context → Persona → Relevant Rules → Skill → Workflow → Validation

## Note

Gemini CLI reads the compact file at start; reference heavy files by path and
load on demand — do not embed the whole framework.
