# Agent Adapter Contract

FAIF core never talks to a coding agent directly. It prepares routing, context, risk, constraints and verification evidence, then hands an execution request to a
**provider adapter** that owns the provider-specific invocation. This document defines that boundary: **Agent Adapter Contract v1**.

Implementation: `scripts/agent-adapter-contract.js` (contract), `scripts/agent-adapter-registry.js` (built-in catalog), `scripts/agent-adapter-cline.js`,
`scripts/agent-adapter-copilot.js`, `scripts/agent-adapter-codex.js`, `scripts/agent-adapter-claude.js`, `scripts/agent-adapter-gemini.js`,
`scripts/agent-adapter-cursor.js` and `scripts/agent-adapter-process-command.js` (adapters). Tests: `scripts/test/agent-adapter-contract.test.js`,
`scripts/test/agent-adapters-extended.test.js`.

## Why the adapter contract exists

Before the boundary existed, provider execution knowledge was spread across the repository:

- `scripts/runtime.js` inlined tokenization, `spawnSync`, timeouts and `ETIMEDOUT` handling for `--implement-command` / `--rework-command`;
- `scripts/host-agent-adapter.js` implemented its own variant of the same process contract;
- `scripts/agent-fallback.js` executed commands through a shell;
- `scripts/test/e2e-real-agent.js` carried Copilot-specific loader discovery and CLI text inspection.

The adapter contract consolidates the execution boundary so FAIF core can stay provider-neutral:

- core never parses provider-specific stdout, stderr or error text;
- core never constructs provider commands, arguments or environments;
- core never needs an `if (cline)` / `if (copilot)` / `if (cursor)` branch.

This phase formalizes the boundary. Migrating existing callers (runtime, executor, fallback, installer) onto it is deliberate follow-up work, not a requirement of v1.

## Two contracts, two namespaces

The Agent Contract and the Agent Adapter Contract are different contracts and must not be merged:

- **Agent Contract** (`scripts/agent-contract.js`, `CONTRACT_VERSION`) describes an agent: identity, capabilities, and references to its detector, adapter, installer,
  configuration and health entry points.
- **Agent Adapter Contract** (`scripts/agent-adapter-contract.js`, `ADAPTER_CONTRACT_VERSION`) describes how to execute an agent: input validation, process policy,
  normalized result, error classes and adapter resolution.

Both currently use numeric version `1`, but they are separate constants in separate modules. The join point is a single descriptor field:

```text
descriptor.execution.adapterId
        |
        v
agent-adapter-registry.js  (createRegistry / resolve / forDescriptor)
        |
        v
adapter implementation  (cline | copilot | codex | claude | gemini | cursor | process-command)
```

## Responsibility split

- **Agent Descriptor** — describes an agent (identity, capabilities, references). Owner: `scripts/agent-contract.js`.
- **Agent Adapter** — knows _how_ to execute an agent: command/argument construction, environment policy, cwd policy, timeout policy, stdout/stderr translation, provider
  error classification. Owner: `scripts/agent-adapter-*.js`.
- **Detection** — answers whether an agent executable exists on this host. Owner: `scripts/agent-preflight.js`; adapters may expose a `detection` hint, but detection
  never selects.
- **Readiness** — answers whether a configured command can be attempted (DRY_RUN, side-effect-free). Owner: `scripts/agent-readiness.js`.
- **Installer** — installs, updates and diagnoses agent artifacts. Owner: `scripts/install-agent.js` and the Cline-specific modules.
- **Configuration** — manages global and project configuration. Separate from execution.
- **Selection** — chooses the active agent for a project. Owner: `scripts/agent-selection.js` and `scripts/active-agent.js`.
- **Runtime** — owns the lifecycle (routing → context → implementation → verification → rework). Owner: `scripts/runtime.js`.
- **Verification / Judge / Rework** — own quality decisions. Never owned by an adapter.

## Execution input

Every execution goes through `executeAdapter(adapter, input, deps)`. The input is validated before any process starts; malformed input throws `ADAPTER_INPUT_INVALID` and
never reaches the adapter.

Required fields:

- `agentId` — non-empty agent id (from the descriptor / project selection).
- `project` — absolute or relative project root.
- `task` — task text (a string; may be empty for adapter-level checks).

Optional fields:

- `handoff` — handoff text passed to the command template.
- `cwd` — explicit working directory (defaults to `project`; cwd policy is `project`).
- `command` — host-owned command template with `{task}` / `{project}` / `{handoff}` placeholders.
- `environment` — extra environment variables as a string map (overlaid on the inherited host environment; never echoed back in the result).
- `timeoutMs` — positive bounded timeout (default 30 minutes).
- `cancellation` — `{ requested: boolean, reason?: string }`; a request that is already set is honored before any process starts.
- `executionMode` — `auto` | `process` | `handoff` (defaults to the adapter's declared mode).

### Command resolution

A `command` template holds a **logical, agent-agnostic command** — `cline`,
`copilot` — never an OS-specific path. Resolution to an executable happens in the
spawn layer (`secure-command.js` → `resolveSpawn`), and the two are separate
concerns: detection answers _whether_ an executable exists, execution decides _how_
to start it.

- **POSIX** — the command is used as given. No extension is appended.
- **Windows** — a bare command name is resolved through `PATH`/`PATHEXT` using the
  detection contract's own lookup (`agent-detection.js` → `findExecutable`), which
  consults real executable extensions before the extensionless sibling; a resolved
  `.cmd`/`.bat` is then started through `ComSpec` with the program and arguments kept
  as separate argv entries. A name that already carries a path or an extension is
  used exactly as given, and is never doubled.
- A command that resolves to nothing is handed to the OS unchanged, so a missing
  executable still fails with the platform's own error rather than a false success.

This matters because an npm global directory on Windows holds `cline` — a POSIX
`sh` shim that `CreateProcess` cannot execute — next to `cline.cmd`; spawning the
bare name alone failed with `ENOENT` even though the CLI was installed and working.

```json
{
    "agentId": "copilot",
    "project": "/path/to/project",
    "task": "Fix the login redirect",
    "handoff": "# Handoff ...",
    "command": "\"<host-agent-exe>\" --task \"{task}\" --project \"{project}\"",
    "timeoutMs": 600000,
    "executionMode": "process"
}
```

## Execution result

`executeAdapter` returns a single normalized envelope. Provider-specific output never leaves the adapter unparsed: stdout/stderr are captured and tail-normalized, the
exit code is normalized, and the failure is classified.

```json
{
    "adapterContractVersion": 1,
    "adapterId": "copilot",
    "agentId": "copilot",
    "executionMode": "process",
    "status": "PASS | FAIL | TIMEOUT | CANCELLED | HANDOFF | UNAVAILABLE",
    "success": true,
    "exitCode": 0,
    "signal": null,
    "timedOut": false,
    "cancelled": false,
    "durationMs": 1234,
    "stdout": "...",
    "stderr": "...",
    "command": "rendered host command or null for handoff",
    "errorClass": null,
    "error": null
}
```

Status semantics:

- `PASS` — the process ran and exited 0.
- `FAIL` — the provider ran and returned a non-zero exit code.
- `TIMEOUT` — the bounded timeout was exceeded.
- `CANCELLED` — a cancellation was requested before execution started.
- `HANDOFF` — the adapter delegated implementation to the host (IDE agent); nothing was spawned.
- `UNAVAILABLE` — the invocation never started: missing command, missing executable, missing cwd or rejected command syntax.

`success` is true only for `PASS` and `HANDOFF`. `stdout` and `stderr` are always strings (tail-limited to 12000 characters by default). The result never contains the
environment, credentials or machine paths that the adapter did not put into the command itself.

## Error classes

`errorClass` is `null` on success and one of the following otherwise:

- `NOT_INSTALLED` — the executable is absent on this host (spawn `ENOENT`).
- `NOT_AVAILABLE` — the executable exists but cannot be used (spawn `EACCES` / `EPERM`).
- `AUTHENTICATION` — the provider reported a policy denial or a missing session. FAIF classifies the known refusal patterns (for example "Access denied by policy
  settings") and never retries into a different identity.
- `CONFIGURATION` — no command is configured (`ADAPTER_COMMAND_MISSING`) or the execution cwd does not exist (`PROJECT_MISSING`).
- `INVALID_ARGUMENT` — the rendered command is rejected by the shell-free tokenizer (`UNSAFE_COMMAND_SYNTAX`) or the input is malformed.
- `TIMEOUT` — the bounded timeout was exceeded.
- `CANCELLED` — cancellation was requested before execution.
- `PROCESS_FAILURE` — the process layer failed without a more specific class (spawn failure, no exit code).
- `PROVIDER_FAILURE` — the provider CLI ran and exited non-zero.

## Versioning

- `ADAPTER_CONTRACT_VERSION = 1`; `SUPPORTED_ADAPTER_CONTRACT_VERSIONS = [1]`.
- An adapter declares `contractVersion`; `validateAdapter` reports `UNSUPPORTED_ADAPTER_CONTRACT_VERSION` for anything else, and registration rejects the adapter with
  `ADAPTER_INVALID`.
- The numeric version is intentionally independent from the Agent Contract version. A new adapter contract version may bump adapters without touching descriptors, and
  vice versa.
- Normalized results carry `adapterContractVersion`, so persisted evidence can be read by contract version.

## Registry and resolution

`scripts/agent-adapter-registry.js` is the composition root. It binds adapter ids to implementations and resolves the adapter for a descriptor:

```js
const registry = require('./agent-adapter-registry').createRegistry();
const adapter = registry.forDescriptor(descriptor); // descriptor.execution.adapterId → implementation
```

Built-in ids: `process-command` (default; `agent-contract.js` falls back to it), `cline`, `copilot`, `codex`, `claude`, `gemini`, `cursor`. Resolution is deterministic:

- unknown id → `ADAPTER_UNKNOWN`;
- missing/blank id → `ADAPTER_ID_MISSING`;
- duplicate registration → `ADAPTER_DUPLICATE`;
- invalid adapter → `ADAPTER_INVALID`.

Projects and tests can inject adapters without touching core: `createRegistry([{ ...base, adapterId: 'fixture-adapter' }])`.

## Security boundary

- **Shell-free execution only.** Command templates are tokenized by `scripts/secure-command.js` and spawned without a shell. `shell` is not a legal process policy:
  `validateAdapter` rejects it with `ADAPTER_PROCESS_POLICY_UNSAFE`, so shell execution cannot spread through the contract.
- **No re-expansion of user text.** Placeholder substitution is single-pass: a task that contains the text `{project}` stays literal and can never expand into a second
  argument.
- **No credentials in contracts.** Adapters and descriptors never store tokens, machine paths or secrets; the environment overlay from the execution input is used for the
  process and never written back into results or evidence.
- **Bounded output.** stdout/stderr are tail-limited; results never embed unbounded provider logs.
- **Pre-existing shell usage is debt, not policy.** `scripts/agent-fallback.js` still executes through a shell (recorded as an architectural issue in the audit
  documents). It is out of scope for this phase and is deliberately not ported into the adapter contract.

## Timeout, cancellation and streaming policy

- Timeout is bounded per execution (`timeoutMs`, default 30 minutes) and normalized to `TIMEOUT`.
- Cancellation in v1 is pre-execution: `cancellation.requested` is honored before any process starts and returns `CANCELLED`. Adapters declare `capabilities.cancellation
= false` when they cannot interrupt an in-flight process (the current `spawnSync`-based adapters cannot).
- Streaming is not part of v1 (`capabilities.streaming = false`); results are captured, not streamed.

## Cline adapter

Cline is an IDE host agent, so its default mode is `handoff`: FAIF prepares the handoff and the host implements.

```js
// scripts/agent-adapter-cline.js (excerpt)
module.exports = contract.createProcessCommandAdapter({
    adapterId: 'cline',
    agentId: 'cline',
    executionMode: 'handoff',
    executionModes: ['handoff', 'process'],
    command: (input) => input.command || null,
    detection: { detectorId: 'executable:cline', executableCandidates: ['cline'] },
});
```

Handoff execution returns `status: "HANDOFF"`, `success: true`, `exitCode: null` and spawns nothing. Setting `executionMode: "process"` plus a host-owned `command` runs
the CLI path through the same shell-free contract.

## Copilot adapter

```js
// scripts/agent-adapter-copilot.js (excerpt)
module.exports = contract.createProcessCommandAdapter({
    adapterId: 'copilot',
    agentId: 'copilot',
    executionMode: 'process',
    command: (input, deps) =>
        input.command || (deps.env || process.env).FAIF_HOST_AGENT_COMMAND || null,
});
```

The non-interactive command template is host-owned (`FAIF_HOST_AGENT_COMMAND` or an explicit `input.command`), matching the existing host-command boundary in [Real Agent
Readiness](REAL-AGENT-READINESS.md). FAIF never invents provider flags. Policy denials and authentication failures are classified as `AUTHENTICATION` and never retried.

## Adding a future Cursor adapter

1. Create `scripts/agent-adapter-cursor.js` with `createProcessCommandAdapter({ adapterId: 'cursor', agentId: 'cursor', ... })` — supply a `command` resolver for the
   host-owned Cursor CLI template.
2. Register it in `scripts/agent-adapter-registry.js` (`builtinAdapters()` and `BUILTIN_ADAPTER_IDS`).
3. Point the Cursor descriptor at it (`execution: { adapterId: 'cursor' }`).
4. Add a resolve/execute test in `scripts/test/agent-adapter-contract.test.js`.
5. Change nothing in routing, context, verification, rework or runtime.

## What an adapter must not do

An adapter never:

- installs, updates or removes an agent;
- selects an agent or changes the active selection;
- performs fallback (failures are returned, not retried into another agent);
- reads or writes project/global configuration;
- knows the runtime lifecycle, creates rework, or runs verification;
- decides whether verification passed;
- persists credentials or echoes the environment;
- spawns through a shell or concatenates unquoted user input into a command line.

## Validation

```bash
node --test scripts/test/agent-adapter-contract.test.js
node scripts/agent-adapter-registry.js   # built-in adapter catalog
npm test
npm run validate:fast
```

- `UNKNOWN` — reserved fallback; adapters should map to a specific class instead.
