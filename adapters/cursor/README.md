# Cursor Adapter — v1.3

Use the canonical framework through the v1.3 runtime model.

## Install

```bash
npm run install:agent -- cursor /path/to/your/project
npm run doctor /path/to/your/project/.cursor
```

## Mapping

- **Rules** → `.cursor/rules/*` (`.mdc`), scoped + always-on essentials.
- **Triggers** → path-aware activation (`.mdc` `globs`); `triggers/*.yaml` informs
  which files to activate per domain.
- **Personas** → agent roles (Cursor roles / command agents).
- **Commands** → reusable commands or prompts (`commands/*.md`).
- **Context** → project facts; `context/*.md` templates.

## Placement

```text
.cursor/
└── rules/
    ├── 00-core.mdc          # policies + always-on
    └── (domain).mdc         # scoped/triggered rules
```

## Runtime model (same as framework)

Task → Trigger → Context → Persona → Relevant Rules → Skill → Workflow → Validation

## Note

Prefer many small scoped `.mdc` rules over one giant file; reference canonical
content by path rather than copying it.
