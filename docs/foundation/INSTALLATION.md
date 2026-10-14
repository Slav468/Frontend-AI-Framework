# Installation

The framework is distributed as reusable library content plus agent adapters.
Installation is done with `scripts/install-agent.js` — it copies the agent-facing
layers (policies, rules, skills, standards, personas, workflows, playbooks,
checklists, commands, triggers, context) into the adapter's layout.

The installer overwrites framework-owned paths but never deletes files it does
not own, so user-authored rules survive an upgrade.

## Quick start

```bash
# per-project install (layers into <project>/.cline/ + skills exported to ~/.cline/skills/)
npm run install:cline

# global install (all layers into ~/.cline/)
npm run install:cline -- --global

# per-project install for Cursor (layers into <project>/.cursor/ + skills into <project>/.cursor/skills/)
npm run install:cursor

# global install for Cursor (layers into $CURSOR_HOME, skills into ~/.cursor/skills/)
npm run install:cursor -- --global

# other agents, per-project
npm run install:agent -- claude /path/to/project
npm run install:agent -- codex   /path/to/project
npm run install:agent -- gemini  /path/to/project
```

## Install modes

| Mode        | Command                              | Destination                                                             |
| ----------- | ------------------------------------ | ----------------------------------------------------------------------- |
| Per-project | `npm run install:cline`              | `<project>/.cline/` (rules, workflows, etc. — isolated per project)     |
| Global      | `npm run install:cline -- --global`  | `~/.cline/` (one copy shared by all projects)                           |
| Per-project | `npm run install:cursor`             | `<project>/.cursor/` + skills exported into `<project>/.cursor/skills/` |
| Global      | `npm run install:cursor -- --global` | layers → `$CURSOR_HOME`, skills → `~/.cursor/skills/` (core tier)       |

For Cline, skills are always exported to the global home
(`~/.cline/skills/<name>/SKILL.md`) because the Cline UI reads skills from
there only — regardless of whether the layers went per-project or global.

For Cursor, the installer exports skills in the native Agent Skills format
(`<skills-root>/<category>/<name>/SKILL.md`): every tier into the project's
own `.cursor/skills/` on a per-project install, the core tier into
`~/.cursor/skills/` on a global install. The skills target follows
`~/.cursor/skills` on every platform — `CURSOR_HOME` names the user-data
directory (the Windows default is `%APPDATA%/Cursor`), which is not where
Cursor scans for skills.

## Destination resolution priority

`scripts/agent-paths.js` resolves each agent's home in this order:

1. CLI flag (`--global` → agent home; positional `targetDir` → project dir)
2. Environment variable (see table below)
3. Platform default (`~/.<agent>` or `%APPDATA%/<Agent>` on Windows)

### Environment variables

| Agent       | Variable      | Default (all platforms) |
| ----------- | ------------- | ----------------------- |
| Cline       | `CLINE_HOME`  | `~/.cline`              |
| Claude Code | `CLAUDE_HOME` | `~/.claude`             |
| Cursor      | `CURSOR_HOME` | `%APPDATA%/Cursor`      |
| Codex CLI   | `CODEX_HOME`  | `~/.agents/codex`       |
| Gemini CLI  | `GEMINI_HOME` | `~/.gemini`             |

Example: `CLINE_HOME=D:/tools/my-cline npm run install:cline -- --global`

## Exporting skills to the Cline UI

Cline shows skills from `~/.cline/skills/<name>/SKILL.md`. The framework's
162 skills live as categorized `.md` files; `export-to-cline.js` converts them:

```bash
npm run export:cline-skills              # default target (global cline home)
npm run export:cline-skills -- --dry-run # preview without writing
npm run export:cline-skills -- --stats   # breakdown by category
```

`npm run install:cline` runs the export automatically after copying layers.

## Exporting skills to Cursor

Cursor discovers Agent Skills — an open standard (`agentskills.io`) — from
`<project>/.cursor/skills/**/<name>/SKILL.md` and `~/.cursor/skills/`,
walking the root recursively, so category folders group related skills. The
framework's skills live as categorized `.md` files; `export-to-cursor.js`
converts them:

```bash
npm run export:cursor-skills               # all skills → ~/.cursor/skills/
npm run export:cursor-skills -- --dry-run  # preview without writing
npm run export:cursor-skills -- --global   # core tier only
npm run export:cursor-skills -- --prune    # also drop stale FAIF exports
```

`npm run install:cursor` runs the export automatically (project → all tiers
into `<project>/.cursor/skills/`, global → core tier into `~/.cursor/skills/`).
`--prune` only removes skill dirs carrying the FAIF export marker — skills you
wrote yourself in the same root are never touched.

## Verifying an install

```bash
node scripts/doctor.js /path/to/installed/root
```

Doctor checks the version stamp (`agent-version.json`), detects drift against
the current MANIFEST and flags stale or broken installs.
