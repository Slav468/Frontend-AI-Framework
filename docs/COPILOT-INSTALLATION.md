# Copilot Installation Contract

**Agent descriptor → Installer → Configuration → Readiness** for GitHub Copilot.

Implementation: `scripts/agent-install-copilot.js` (the contract), `scripts/install-agent.js`
(the installer entry point), `scripts/agent-paths.js` (path resolution),
`scripts/config-adapter-copilot.js` (the Configuration Layer renderer),
`scripts/agent-readiness-provider-copilot.js` (readiness),
`scripts/doctor.js` (verification). Tests: `scripts/test/copilot-installation.test.js`.

## Why this contract is explicit

A file in `.github/` is not evidence that Copilot reads it. Every path below is backed by
a documented Copilot location or by the installed CLI itself — never by a folder name or a
file extension.

### Evidence

1. **GitHub Docs — "Support for different types of custom instructions"**
   (<https://docs.github.com/en/copilot/reference/custom-instructions-support>).
   For **Copilot CLI** it lists exactly these auto-loaded instruction sources:

   | Type                  | Path                                                                                 |
   | --------------------- | ------------------------------------------------------------------------------------ |
   | 📦 Repository-wide    | `.github/copilot-instructions.md`                                                    |
   | 📂 Path-specific      | `.github/instructions/**/*.instructions.md` (git root & cwd)                         |
   | 🤖 Agent instructions | `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` (git root & cwd)                               |
   | 👤 Personal           | `~/.copilot/copilot-instructions.md`, `~/.copilot/instructions/**/*.instructions.md` |

2. **The installed Copilot CLI** (`@github/copilot` 1.0.43, `app.js`) enumerates the same
   locations in its own help output, and states for skills:

   > Project: `.github/skills/`, `.agents/skills/`, or `.claude/skills/`
   > Personal: `~/.copilot/skills/`, `~/.agents/skills/`, or `~/.claude/skills/`

   It also exposes `copilot init` ("Initialize Copilot instructions") and
   `--no-custom-instructions` ("Disable loading of custom instructions from `AGENTS.md`
   and related files"), and its agent picker offers "Project (.github/agents/)" and
   "User (~/.copilot/agents/)" — confirming that a custom agent is **selected explicitly**.

3. **The live user directory** (`~/.copilot`) contains `instructions/*.instructions.md`,
   `agents/*.agent.md` and `skills/<name>/SKILL.md`, matching those paths.

### What is deliberately NOT written

| Path                                                           | Why not                                                                                                                                                 |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.github/faif.copilot.settings.json`                           | **Removed.** This file was previously declared by `config-adapter-registry.js`. No such mechanism exists in the Copilot CLI; writing it proved nothing. |
| `~/.copilot/config.json`                                       | The CLI manages it automatically ("This file is managed automatically").                                                                                |
| `~/.copilot/settings.json`                                     | The user's own Copilot settings. Not FAIF's to write.                                                                                                   |
| `.github/policies/`, `.github/rules/`, `.github/standards/`, … | FAIF _layer_ directories. Copilot never reads them; copying them would be fabricated support.                                                           |
| `.github/prompts/`, `.github/chatmodes/`                       | IDE features with no CLI discovery path (`0` occurrences in the CLI bundle).                                                                            |

## The contract

`globalLayers` / `projectLayers` in `config/agent-installation-v1.json` are **empty** for
Copilot, with `nativeConfig: true`: Copilot is installed through the artifact contract
below, not through FAIF layer directories.

### Global — `~/.copilot/` (override: `FAIF_COPILOT_HOME`)

| Artifact                | Path                      | Format                                      | Discovery                            | Auto-loaded |
| ----------------------- | ------------------------- | ------------------------------------------- | ------------------------------------ | ----------- |
| `personal-instructions` | `copilot-instructions.md` | markdown                                    | `~/.copilot/copilot-instructions.md` | ✅          |
| `global-skills`         | `skills/faif/SKILL.md`    | markdown + `name`/`description` frontmatter | `~/.copilot/skills/`                 | ✅          |

### Project — `<project>/.github/`

| Artifact               | Path                                        | Format                                      | Discovery                                    | Auto-loaded |
| ---------------------- | ------------------------------------------- | ------------------------------------------- | -------------------------------------------- | ----------- |
| `repo-instructions`    | `.github/copilot-instructions.md`           | markdown                                    | repository-wide instructions                 | ✅          |
| `project-instructions` | `.github/instructions/faif.instructions.md` | markdown + frontmatter with `applyTo`       | `.github/instructions/**/*.instructions.md`  | ✅          |
| `project-skills`       | `.github/skills/faif/SKILL.md`              | markdown + `name`/`description` frontmatter | `.github/skills/`                            | ✅          |
| `faif-agent`           | `.github/agents/faif.agent.md`              | markdown + `name`/`description` frontmatter | **not auto-loaded** — `copilot --agent faif` | ❌          |

The two instruction files are separate on purpose: `.github/copilot-instructions.md` is the
file Copilot treats as _the_ repository-wide instructions and is frequently hand-authored,
so FAIF treats it as **create-if-absent**. The FAIF-owned documents live in
`.github/instructions/faif.instructions.md`, which FAIF fully owns and may update.

### Levels never mix

A global install writes only `~/.copilot/**` and never creates a project tree; a project
install writes only `<project>/.github/**` and never touches the Copilot home. The two
artifact sets are asserted to be disjoint. A project install stays anchored to the project
even when `FAIF_COPILOT_HOME` is set in the environment.

## Verification

`inspect()` in `scripts/agent-install-copilot.js` is the single source of truth. The
installer, `doctor` and readiness all call it — they can never disagree about what is
installed. It reports four states, kept distinct on purpose:

| State             | Meaning                                     | `doctor`         | readiness                                |
| ----------------- | ------------------------------------------- | ---------------- | ---------------------------------------- |
| `NOT_INSTALLED`   | no FAIF Copilot configuration at this level | `DRIFT DETECTED` | `FAIL` — `COPILOT_CONFIGURATION_MISSING` |
| `PARTIAL`         | some artifacts missing                      | `DRIFT DETECTED` | `FAIL` — `COPILOT_CONFIGURATION_PARTIAL` |
| `FOREIGN_CONTENT` | files exist but are hand-written            | `DRIFT DETECTED` | `FAIL` — `COPILOT_CONFIGURATION_FOREIGN` |
| `INSTALLED`       | all artifacts present and FAIF-managed      | `OK`             | `PASS`                                   |

On top of that, `autoLoadedConfirmed` is `true` only when every **auto-loaded** artifact
exists, is FAIF-managed and is non-empty. An installation that is present but whose
auto-loaded files are empty is reported as `WARN` /
`COPILOT_CONFIGURATION_NOT_CONFIRMED` — installed, but **not confirmed as discoverable**.

A missing configuration therefore never yields `READY`.

## Ownership and idempotency

Every file FAIF writes carries `faif-managed: copilot-installation-contract-v1`. A file
without that marker is a human's file and is **never overwritten** — the installer reports
`skipped-foreign` and keeps going. Reinstalling is idempotent: byte-identical content is
left untouched, so `doctor` stays green across a reinstall.

## Scope

FAIF never authenticates, never invokes Copilot during installation or verification, and
never claims a custom agent is auto-loaded when it is not. A real-agent end-to-end check is
a separate smoke test (`npm run test:e2e:real-agent`) that requires a host command
(`FAIF_HOST_AGENT_COMMAND` or `--command=`); when no agent is available it exits non-zero
with `REAL_AGENT_UNAVAILABLE`, which is never reported as a passing verification.

## Validation

```bash
node --test scripts/test/copilot-installation.test.js
node scripts/agent-install-copilot.js --project   # inspect the current project
node scripts/install-agent.js copilot             # install into the current project
node scripts/install-agent.js copilot --global    # install into ~/.copilot
node scripts/doctor.js .github                   # verify the install
npm test
npm run validate
```
