# Agent Detection and Readiness Contracts

FAIF never guesses whether a coding agent can be used: **detection** answers one narrow question (does the agent technically exist on this host?) and **readiness**
answers the only question a caller needs before execution (can the selected agent be used for this project right now?). This document defines both provider-neutral
boundaries: **Agent Detection Contract v1** and **Agent Readiness Contract v1**.

Implementation: `scripts/agent-detection.js` (detection contract), `scripts/agent-detector-registry.js` (built-in detector catalog), `scripts/agent-detector-cline.js`,
`scripts/agent-detector-copilot.js`, `scripts/agent-detector-codex.js`, `scripts/agent-detector-claude.js`, `scripts/agent-detector-gemini.js` and
`scripts/agent-detector-cursor.js` (provider detectors), `scripts/agent-readiness-contract.js` (readiness contract), `scripts/agent-readiness-registry.js` (built-in
provider catalog) and `scripts/agent-readiness-provider-generic.js`, `scripts/agent-readiness-provider-cline.js`, `scripts/agent-readiness-provider-copilot.js`,
`scripts/agent-readiness-provider-codex.js`, `scripts/agent-readiness-provider-claude.js`, `scripts/agent-readiness-provider-gemini.js`,
`scripts/agent-readiness-provider-cursor.js` (readiness providers). See also `docs/CONFIGURATION-LAYER.md` for how the `configuration` check gets its default answer.
Tests: `scripts/test/agent-detection-readiness.test.js`, `scripts/test/agent-adapters-extended.test.js`.

## Four contracts, four namespaces

The contracts must not be merged; each answers exactly one question and keeps its own version constant:

| Contract                   | Question                                           | Version constant               | Module                                  |
| -------------------------- | -------------------------------------------------- | ------------------------------ | --------------------------------------- |
| Agent Contract             | What an agent is                                   | `CONTRACT_VERSION`             | `scripts/agent-contract.js`             |
| Agent Adapter Contract     | How an agent is executed                           | `ADAPTER_CONTRACT_VERSION`     | `scripts/agent-adapter-contract.js`     |
| Agent Detection Contract   | Whether an agent technically exists here           | `DETECTION_CONTRACT_VERSION`   | `scripts/agent-detection.js`            |
| Agent Readiness Contract   | Whether the selected agent can be used right now   | `READINESS_CONTRACT_VERSION`   | `scripts/agent-readiness-contract.js`   |

All four currently use numeric version `1`, but they are separate constants in separate modules. The join points are single descriptor fields:

```text
descriptor.detection.detectorId
        |
        v
agent-detector-registry.js  (createRegistry / resolve / forDescriptor)
        |
        v
detector implementation  (executable:<name> generic | cline | copilot-cli | codex | claude | gemini | cursor)

descriptor.health.readinessId
        |
        v
agent-readiness-registry.js  (createRegistry / resolve / forDescriptor)
        |
        v
readiness provider  (agent-readiness | cline-readiness | copilot-readiness | codex-readiness | claude-readiness | gemini-readiness | cursor-readiness)
```

## Detection Contract

A detector reports host facts only. Detection never selects an agent, never changes the active selection, never falls back, never installs anything, never writes
configuration and never invokes the agent.

### Result shape

Every detector result passes through `normalizeDetectionResult()` and comes back normalized:

```text
{ contractVersion, agentId, detectorId, status, installed, available,
  executable, version, source, commandConfigured, checkedAt, details, problems }
```

| Field         | Values                                                         | Meaning                                          |
| ------------- | -------------------------------------------------------------- | ------------------------------------------------ |
| `status`      | `AVAILABLE` \| `NOT_INSTALLED` \| `NOT_AVAILABLE` \| `ERROR`   | derived by the contract, never by a detector     |
| `source`      | `executable` \| `loader` \| `configuration` \| `none`          | how availability was established                 |
| `installed`   | boolean                                                        | an entry point (executable or loader) exists     |
| `available`   | boolean                                                        | `status === "AVAILABLE"`                         |
| `problems`    | `[{ code, message }]`                                          | detector errors only; never environment echoes   |

Status derivation is deterministic and lives in the contract: an explicit `error` yields `ERROR`; a disabled descriptor yields `NOT_AVAILABLE`; `available` yields
`AVAILABLE`; `installed` or a partial install yields `NOT_AVAILABLE`; anything else yields `NOT_INSTALLED`. A detector that reports `installed` without an explicit
`available` flag is treated as installed-and-usable; an explicit boolean always wins.

A configured loader path that no longer exists is a **partial installation** (`NOT_AVAILABLE`, `details.reason = "LOADER_PATH_MISSING`") — a different state from "never
installed", because the host configured this agent and the entry point disappeared.

### Security model

- Executable lookup is shell-free: PATH entries resolve with `fs` only — no `where`, no `command -v`, no spawn, no `shell: true`.
- A detector does not run the agent; `deps.versionProbe` is the only optional, host-injected way to obtain a version string.
- A detector never reads or stores credentials and never echoes the environment; detection only reads the filesystem (`exists`/`stat`/`access`).
- Host injection points (`deps.executableProbe`, `deps.env`, `deps.pathValue`) exist for fixtures and legacy callers; production callers get the fs-only lookup.

### Built-in detectors

| Detector id           | Agent       | Candidates                                | Loader                       |
| --------------------- | ----------- | ----------------------------------------- | ---------------------------- |
| `executable:cline`    | `cline`     | `cline`                                   | —                            |
| `copilot-cli`         | `copilot`   | `copilot`, `copilot.cmd`, `copilot.exe`   | `FAIF_COPILOT_LOADER_PATH`   |
| `executable:codex`    | `codex`     | `codex`                                   | —                            |
| `executable:claude`   | `claude`    | `claude`                                  | —                            |
| `executable:gemini`   | `gemini`    | `gemini`                                  | —                            |
| `executable:cursor`   | `cursor`    | `cursor-agent`                            | —                            |

Any unregistered `executable:<name>` id resolves to the generic shell-free executable detector, so a future agent needs only a descriptor; any other id fails
deterministically with `DETECTOR_UNKNOWN`.

### Adapter hints

An adapter may declare a `detection` hint (candidate names, loader environment variable). Hints are advisory metadata handed to the detector by
`agent-detector-registry.js`; the Detection Contract never depends on the Adapter Contract and detection never executes the adapter.

## Readiness Contract

Readiness composes the Detection Contract result, the resolved adapter, the host-owned command, project configuration status, authentication status and policy status. It
runs in **`DRY_RUN` mode only**: readiness never invokes the agent, never selects an agent, never performs fallback, never installs anything and never writes selection,
configuration or project state.

### Result shape

```text
{ contractVersion, mode: "DRY_RUN", invokesAgent: false, agentId, readinessId,
  status, ready, project, selection, detection, adapterId, executionMode,
  checks, blockers, warnings, effects, nextAction, durationMs }
```

| Field        | Values                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| `status`     | `READY` \| `WARN` \| `NOT_READY` \| `AUTH_REQUIRED` \| `BLOCKED` \| `ERROR`                                        |
| `ready`      | `true` when `blockers` is empty and `status` is not `ERROR`                                                        |
| `blockers`   | `[{ checkId, code, message, source, severity }]`, severity: `BLOCKER` \| `AUTH_REQUIRED` \| `NOT_READY`            |
| `warnings`   | `[{ checkId, code, message, source, severity: "WARNING" }]`                                                        |
| `effects`    | always `{ mutatesSelection: false, fallbackAttempted: false, installsAgent: false, writesConfiguration: false }`   |

Status precedence: `ERROR` > `BLOCKED` > `AUTH_REQUIRED` > `NOT_READY` > `WARN` > `READY`. `ready` therefore means "no blockers"; `WARN` is ready-with-warnings, and
consumers that need strictness should read `status`.

Normalization is one-way: a provider that reports `FAIL` with a `WARNING` severity is upgraded to `BLOCKER` — a provider can never downgrade a failure to an advisory.

### Base checks

Every provider runs the same provider-neutral checks (`agent-registered`, `agent-enabled`, `project`, `detection`, `selection`, `adapter`, `execution-mode`, `invocation`,
`command-placeholders`, `configuration`, `authentication`, `policy`) and may add provider-specific extras (`copilot-loader` for Copilot).

Key semantics:

- **selection** is a read-only snapshot: a different active agent produces a warning (`AGENT_NOT_SELECTED`), never a substitution and never a state write.
- **invocation** requires a host-owned command in `process` mode; `handoff` mode needs no command (Cline is an IDE host agent).
- **authentication** is only ever a declared or host-reported status; readiness never probes credentials, never spawns a login and never stores a token.
- **policy** comes from the host input or `agent-registry.canUse`; a denied policy blocks readiness and never triggers a fallback.
- A provider failure or a detection `ERROR` degrades the whole report to `status: "ERROR"` with a normalized check — readiness is a diagnostic boundary and always returns
  a result instead of crashing.

### Built-in readiness providers

| Readiness id          | Agent                   | Extra notes                                                                                                             |
| --------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `agent-readiness`     | `*` (generic default)   | provider-neutral base checks                                                                                            |
| `cline-readiness`     | `cline`                 | handoff-first: no command required for host-agent readiness                                                             |
| `copilot-readiness`   | `copilot`               | process-mode: requires a host command; surfaces `copilot-loader` diagnostics from detection                             |
| `codex-readiness`     | `codex`                 | process-mode: requires a host command (`FAIF_CODEX_COMMAND` or `FAIF_HOST_AGENT_COMMAND`)                               |
| `claude-readiness`    | `claude`                | process-mode: requires a host command (`FAIF_CLAUDE_COMMAND` or `FAIF_HOST_AGENT_COMMAND`)                              |
| `gemini-readiness`    | `gemini`                | process-mode: requires a host command (`FAIF_GEMINI_COMMAND` or `FAIF_HOST_AGENT_COMMAND`)                              |
| `cursor-readiness`    | `cursor`                | process-mode (`cursor-agent` CLI): requires a host command (`FAIF_CURSOR_AGENT_COMMAND` or `FAIF_HOST_AGENT_COMMAND`)   |

A descriptor without an explicit `health.readinessId` resolves to `agent-readiness`, so every agent has a deterministic provider without a provider-name branch in core.

## Compatibility wrappers

- `scripts/agent-preflight.js` keeps its legacy JSON output (`schemaVersion`, `configuredHostCommand`, `candidates`) but delegates executable lookup to the Detection
  Contract — the hardcoded `where`/`command -v` probes are gone.
- `scripts/agent-readiness.js` keeps the legacy readiness report used by `faif agent-readiness` and `runtime-final-audit.js`; new consumers should prefer
  `scripts/agent-readiness-contract.js`.

## What detection and readiness must not do

Detection and readiness never:

- select an agent or change the active selection;
- perform fallback or retry another agent;
- install, update or remove an agent;
- read or write global/project configuration or selection state;
- invoke the agent, spawn a login or execute the configured host command;
- read or store credentials, or echo the environment;
- spawn through a shell (`shell: true`) or resolve executables through a shell.

## Adding a provider

1. Add a detector: create `scripts/agent-detector-<provider>.js` with `contract.createExecutableDetector({...})` and register it in `scripts/agent-detector-registry.js`.
2. Add a readiness provider if the provider needs extra checks: create `scripts/agent-readiness-provider-<provider>.js` from `createGenericReadinessProvider({
  extraChecks: [...] })` and register it in `scripts/agent-readiness-registry.js`.
3. Point the descriptor at both ids (`detection.detectorId`, `health.readinessId`) via the registry projection in `scripts/agent-contract.js`.
4. Add a resolve/detect/assess test in `scripts/test/agent-detection-readiness.test.js`.

Core stays provider-neutral: no `if (cline)` / `if (copilot)` branch belongs in `agent-detection.js` or `agent-readiness-contract.js`.

## Validation

```bash
node --test scripts/test/agent-detection-readiness.test.js
node scripts/agent-detector-registry.js   # built-in detector catalog
node scripts/agent-readiness-registry.js  # built-in readiness providers
node scripts/agent-detection.js --project=.          # detect every registered agent
node scripts/agent-readiness-contract.js --project=. # assess the active agent (DRY_RUN)
npm test
npm run validate:fast
```
