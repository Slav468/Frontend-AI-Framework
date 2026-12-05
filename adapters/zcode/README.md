# ZCode Adapter — v1

Use the canonical framework through the FAIF runtime model.

## Install

```bash
npm run install:zcode                              # global: layers → ~/.zcode/, skills → ~/.zcode/skills/ (core tier)
npm run install:agent -- zcode /path/to/project    # per-project: layers → <project>/.zcode/, skills → <project>/.zcode/skills/
npm run doctor /path/to/project/.zcode             # verify the install
```

Installing needs no dependency: every script runs on plain Node.js.

## Mapping

- **Rules/Policies** → `AGENTS.md` bootstrap (create-if-absent) + layers under
  `.zcode/` (`rules/policies/`, …). ZCode auto-loads `AGENTS.md` — the
  workspace file from the project root (searched upward from cwd) and the
  user default `~/.zcode/AGENTS.md`.
- **Skills** → `.zcode/skills/<name>/SKILL.md` (Agent Skills standard, **flat**
  layout, auto-exported by `scripts/export-to-zcode.js`;
  `npm run export:zcode-skills` reruns it).
- **Commands** → `commands/*.md` (ZCode slash commands use the same format).
- **Triggers** → skill descriptions drive activation; `triggers/*.yaml` informs
  which slice to load per domain.
- **Personas / Context** → `.zcode/` layers, consumed on demand by the runtime.

## Bootstrap safety (AGENTS.md)

ZCode — like Codex — uses `AGENTS.md` as its native instruction file, and many
repositories carry hand-written deploy-safety rules there. The bootstrap step
is therefore **create-if-absent**: a pre-existing `AGENTS.md` is never
modified; the installer reports it as skipped and prints the manual-merge
note. `FAIF_RUNTIME_FORCE=1` overrides (explicit opt-in, as for every adapter).

## Placement

```text
<project>/
├── AGENTS.md                  # FAIF runtime bootstrap (created if absent)
└── .zcode/
    ├── rules/                 # policies layer
    ├── skills/                # Agent Skills export: <name>/SKILL.md (flat)
    ├── commands/ triggers/ …  # remaining layers, on demand
    ├── runtime/               # shipped runtime closure
    └── agent-version.json     # install stamp for `doctor`
```

Global install mirrors this into the ZCode home (`~/.zcode` by default,
`ZCODE_HOME` overrides): `~/.zcode/AGENTS.md` (create-if-absent) and
`~/.zcode/skills/` with the **core** tier (`FAIF_EXPORT_TIER` overrides).

## Scope precedence warning

ZCode discovers skills at user scope first (`~/.zcode/skills`,
`~/.agents/skills`), then workspace scope (`<project>/.zcode/skills`,
`<project>/.agents/skills`); the **first** same-named skill wins. A global
FAIF export therefore shadows a workspace library skill with the same slug
(e.g. `ai-seo`). If your projects ship their own skill libraries, prefer
`--tier core` for global exports, or prune by slug:

```bash
npm run export:zcode-skills                       # project target: <cwd>/.zcode/skills, all tiers
node scripts/export-to-zcode.js --global          # ~/.zcode/skills, core tier only
node scripts/export-to-zcode.js --global --prune  # also drop stale FAIF exports
```

## Safety contract

- Foreign skills in the same skills root are never overwritten (`faif-export:`
  marker decides ownership); `--prune` deletes only FAIF-marked dirs.
- Layer files are hash-manifested (`agent-ownership.json`): a file you edited
  on disk is preserved on reinstall.
- `doctor` verifies layer counts against the stamp, reports drift, and compares
  the skills export with the framework's catalog by name: a catalog skill the
  export is missing, or an exported skill the framework no longer has, is
  drift (exit 1). The stamp records the export (`skillsTarget`,
  `skillsExported`, `skillsMarked`). A skill of yours in the same root is left
  out of the comparison — only `faif-export:`-marked units are the
  framework's.
- `doctor` also names the skills that a global ZCode export shadows in this
  project (informational; see the precedence warning above).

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

For a local FAIF checkout, the diagnostic commands are the same as for every
adapter (see the framework README: `/analyze-project`, `/clarify-task`,
`npm run doctor`).
