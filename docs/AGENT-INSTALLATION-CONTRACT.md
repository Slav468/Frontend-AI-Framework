# Agent Installation Contract v1

FAIF has two installation scopes and they serve different purposes.

```text
Global agent home
  └─ mandatory daily-use FAIF Core

Project
  └─ project-specific FAIF configuration + native project integration
```

The installation contract is declared in `config/agent-installation-v1.json`.
The implementation is `scripts/install-agent.js` and the validation module is
`scripts/agent-installation.js`.

## Global scope

Global installation is the baseline that should be available whenever the
agent is used. It contains only the framework-owned layers required for daily
operation and the **core** skill tier.

The global skill tier is intentionally fixed to `core`. Extended skills are
not installed globally by default because they are task-specific and would
unnecessarily enlarge the agent's everyday catalog.

## Project scope

Project installation adds the project's FAIF integration and local
configuration. The canonical configuration lives under:

```text
<project>/.faif/config/project.config.json
<project>/.faif/config/agents/<agent>.config.json
```

Project configuration extends global configuration. It does not require a
copy of the global core skill set.

For agents that support project-local native skills, the project skill tier is
`all`. Cline is different: its native Skills directory is global-only, so a
Cline project install never mutates `~/.cline/skills`. Project-specific Cline
skills remain canonical FAIF context and are selected by the runtime/config
adapter instead.

## Project agent registry

A project install also provisions `<project>/.cline/config/agent-registry-v1.json`,
because both selection and readiness read agents from the project. The registry
lives inside the agent's own directory, so a project carries exactly two FAIF
folders — the agent's and the runtime state — with nothing FAIF-owned in the
project root:

```text
faif agent list / faif agent use <agent>   -> <project>/.cline/config/agent-registry-v1.json
readiness `agent-registered` check         -> the same registry
```

The registry stays in version control for the granular Copilot adapter (its
derivation skips project-owned paths and records). Blanket-root adapters ignore
their root outright, so their copy of the registry is covered by the root rule —
the accepted cost spelled out in gitignore-ensure's header. The ownership manifest beside it
(`<project>/.cline/agent-ownership.json`) is ignored, because it carries a
per-file hash and a fresh `installedAt` on every run and would otherwise conflict
for everyone who installed FAIF independently.

The entry is derived from the Agent Adapter Contract and the Agent Readiness
Contract registries (adapter id, detector id, readiness id) and is validated
against the Agent Contract before it is written, so a project never receives an
entry FAIF's own contracts would reject. Provisioning is additive:

| Registry state            | Installer behaviour                                                               |
| ------------------------- | --------------------------------------------------------------------------------- |
| missing                   | created with the installed agent as `primary` and `fallbackPolicy.enabled: false` |
| present, agent missing    | the agent entry is appended; every existing field and entry is preserved          |
| present, agent registered | left unchanged (a reinstall rewrites nothing)                                     |
| present, not a registry   | reported on stdout and left untouched — nothing is guessed at                     |

Global installs never write project state.

## Precedence

The effective configuration is composed deterministically as:

```text
framework < agent-defaults < project < project-agent < task
```

Installation scope is separate from configuration precedence. Installation
puts the required material where an agent can consume it; ConfigResolver
controls which configuration values are effective for a particular project
and task.

## Commands

From the FAIF repository:

```bash
# Global baseline only — core skills.
npm run install:global -- cline

# Project integration only.
npm run install:project -- cline --cwd="/path/to/project"

# Both in one operation.
npm run install:both -- cline --cwd="/path/to/project"
```

Equivalent direct command:

```bash
node scripts/install-agent.js cline --cwd="/path/to/project" --both
```

Every command above installs the **full** host, which is the default. A host that
needs only the mandatory core installs the **lite** profile instead — same command
plus `--mode=lite` (60 scripts instead of 66). See `docs/LITE-HOST-INSTALL.md`.

The same scopes are available through the linked `faif` CLI, which accepts the
identical flags and works from any directory (`npm link` in the FAIF repository
exposes the `faif` executable declared by `bin` in `package.json`):

```bash
faif install cline --global
faif install cline --cwd="/path/to/project"
faif install cline --cwd="/path/to/project" --both
faif agent use cline --project="/path/to/project"
```

The installer is idempotent and preserves user-authored native files outside
FAIF-owned paths.

## Verification

Validate the installation contract without touching an agent home:

```bash
node scripts/agent-installation.js
```

Inspect effective project configuration:

```bash
node scripts/config-resolver.js --project="/path/to/project" --agent=cline
```

Preview native configuration without writing:

```bash
node scripts/sync-agent-config.js --project="/path/to/project" --agent=cline
```

## Safety rules

1. Global installation defaults to `core` skills.
2. Project installation never silently changes global Cline skills.
3. An explicit agent selection is never replaced by another agent as a
   fallback.
4. Native agent layout is adapter-owned; runtime code consumes the canonical
   FAIF configuration contract.
5. Global and project installs are independently repeatable and verifiable.
6. A project install never persists an absolute framework path. It records a
   relative locator plus package identity in
   `<project>/.faif/config/framework-location.json`; hosts stay portable and a
   relocated project is handled by the resolver chain, not by a stale value.
7. The project `context/` is project-owned state. A fresh install seeds it from
   `templates/context/`; framework context files that describe FAIF itself or
   another project (`decisions.md`, `project-health.md`, `lessons.md`) are never
   seeded, and an existing host context is never overwritten by a reinstall.
8. Host documentation is a project-local entity. A project install creates a
   minimal scaffold (`docs/adr/README.md`, `docs/gaps.md`) and never copies the
   framework's `docs/`; existing files are preserved.

## Framework location & path resolution

A host has three distinct paths, and they are not interchangeable:

| Path         | Meaning                                         | Resolution                                                                                         |
| ------------ | ----------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| agent home   | where the agent adapter is installed            | `agent-paths.resolveAgentHome` — env `<AGENT>_HOME` → platform default → `<project>/<adapterRoot>` |
| host runtime | the installed FAIF copy the agent executes from | `<project>/<adapterRoot>/runtime` (relative, self-locating)                                        |
| project root | where `.faif/` state lives                      | `--project` / `process.cwd()`                                                                      |

The **canonical FAIF source** (the framework checkout) is a fourth, optional
path — needed only for framework-level operations (feedback export, doctor on
the source, updates). It is resolved by exactly one function,
`agent-paths.resolveFrameworkRoot(project)`, in this order:

1. `FAIF_ROOT` env — explicit override (developer / CI);
2. `FAIF_HOME` env — legacy alias;
3. `<project>/.faif/config/framework-location.json` — relative locator, verified
   by `package.json.name === "frontend-ai-framework"`;
4. `<project>/.faif/config/feedback.json` — legacy locator (pre-location hosts);
5. discovery — a sibling of the project whose `package.json` is FAIF;
6. `null` → `NOT CONFIGURED`; framework-level commands report `DEFERRED` and
   keep data local.

## Layer root & runtime root

Runtime **content** and framework **layers** live in different directories once
FAIF is installed, so they get two independent roots — resolved by one function
(`agent-paths.resolveLayout`), never by `path.resolve(__dirname, "..")`:

| Layout     | runtime root (`scripts/`, `config/`) | layer root (`triggers/`, `rules/`, `personas/`, `skills/`, `policies/`) |
| ---------- | ------------------------------------ | ----------------------------------------------------------------------- |
| repository | `<framework>`                        | `<framework>`                                                           |
| installed  | `<adapter>/runtime`                  | `<adapter>`                                                             |

The layer root is chosen by deterministic priority — explicit configuration
(`FAIF_LAYER_ROOT` or `opts.layerRoot`) → the installed adapter root (parent of
the runtime root) → the repository root → a legacy fallback → `NOT FOUND` with a
diagnostic string. No `cwd` guessing, no absolute machine paths, no
"similar-looking" directory search. APIs: `resolveLayerRoot`,
`resolveLayerPath`, `resolveRuntimeRoot`, `resolveRuntimePath`,
`resolveRuntimeScript`.

This is why an installed host reads its layers from `<adapter>/triggers` and
never from `<adapter>/runtime/triggers`; `doctor.js` prints the resolved layout.

### Runtime payload

An installed host ships the **transitive closure** of the runtime entrypoints
(`scripts/runtime-payload.js`): entrypoints → direct `require('./x')` → their
requires, plus every `config/*.json` the closure reads. Resolution is
agent-agnostic; the entrypoint list is the capability contract, the payload is
computed from it, and an incomplete closure is reported at install time instead
of producing a half-working host. Documented exception: `config/agents/*.json`
is copied whole, because agent ids are resolved at runtime.

What each consumer gets:

- **agent instructions** (`00-faif-runtime.md` and adapter twins) — package
  identity, the host runtime path and the resolution rules; never a machine path;
- **handoff / execution contract** — a `framework` descriptor
  (`package`, `version`, `resolvedVia`, `locator`), no absolute path;
- **secondary agents** (implementation, rework, host-command) — `FAIF_ROOT` in
  the spawned env when resolvable, nothing injected when not;
- **`doctor.js`** — `framework source: OK (...) via <chain>` plus a
  `runtime bootstrap: <version> — STALE` hint when the generated host bootstrap
  predates the installed framework (regenerate with
  `FAIF_RUNTIME_FORCE=1 npm run install:agent -- <agent>`).

See also `feedback/inbox/` (host feedback routed into human review) and
`commands/report-gap.md`.
