# Configuration Layer

FAIF composes the configuration handed to an AI agent from several layers instead of one flat file, so a framework-wide default, a project's own conventions and one
agent's specific needs can all coexist without editing each other. This document defines that boundary: **Configuration Layer v1**.

Implementation: `scripts/config-resolver.js` (ConfigResolver contract), `config/agents/*.config.json` (framework-level layers), `scripts/agent-config-probe.js` (the
bridge into readiness), `scripts/config-adapter-contract.js` and `scripts/config-adapter-registry.js` (canonical config to native agent format),
`scripts/sync-agent-config.js` (the CLI that applies an adapter to a real project). Tests: `scripts/test/config-resolver.test.js`.

## Why the Configuration Layer exists

Before this layer existed, `resolveConfiguration()` in `scripts/agent-readiness-contract.js` had an extension point (`options.configurationProbe`) but nothing implemented
it by default, so the `configuration` readiness check always reported `unknown` for a real agent unless a caller injected its own probe. That was not a bug in the honesty
sense — FAIF never fabricates `configured: true` — but it also never gave a real answer, because nothing on disk was actually being read. Separately, a project had no
supported way to say "use these extra rules for every agent" or "Cline specifically should also load this skill" without editing framework files directly.

The Configuration Layer solves both: it gives FAIF a single, deterministic place to ask "what is this agent's effective configuration, in this project, for this task?",
and it gives `resolveConfiguration()` a real default answer, still agent-agnostic.

## The five layers

```text
Framework Global Configuration      config/agents/global.config.json
        v
Agent Global Configuration          config/agents/<agentId>.config.json
        v
Project Configuration               <project>/.faif/config/project.config.json
        v
Project + Agent Configuration       <project>/.faif/config/agents/<agentId>.config.json
        v
Task / Runtime Context              task.config (in-memory; no file)
        v
Effective Agent Context             the merged result ConfigResolver returns
        v
Agent Adapter                       scripts/config-adapter-*.js -> native format
        v
Cline / Copilot / Codex / Cursor / Gemini / ...
```

| Layer            | Scope                      | Location                                              | Example                                                |
| ---------------- | -------------------------- | ----------------------------------------------------- | ------------------------------------------------------ |
| Framework Global | every agent, every project | `config/agents/global.config.json` (this repo)        | baseline rules, safety policies, verification defaults |
| Agent Global     | one agent, every project   | `config/agents/<agentId>.config.json` (this repo)     | Cline defaults to `handoff` execution mode             |
| Project          | every agent, one project   | `<project>/.faif/config/project.config.json`          | this project's architecture conventions                |
| Project + Agent  | one agent, one project     | `<project>/.faif/config/agents/<agentId>.config.json` | extra Copilot-only rules for this project              |
| Task / Runtime   | one invocation             | `task.config` passed to `resolve()`                   | a one-off override for a single run                    |

A missing layer is not an error: it resolves to an empty, `present: false` layer. A layer that exists but is not valid JSON, or is not a JSON object, is reported as an
error and contributes nothing to the merge — ConfigResolver never guesses at a malformed layer's intent.

## Precedence

Precedence is fixed and never depends on filesystem traversal order:

```text
Framework defaults < Agent defaults < Project config < Project+Agent config < Task/runtime overrides
```

Concretely: `framework < agent-defaults < project < project-agent < task`. A more specific layer overrides only the keys it actually sets; it does not blank out sibling
keys set by a less specific layer.

## Merge semantics

Because "merge" is otherwise ambiguous, ConfigResolver documents and tests one rule, applied uniformly to every top-level key (including keys this module has never heard
of, so the layer is not limited to a fixed field list):

- **Arrays** (e.g. `rules`, `skills`, `workflows`, `policies`, `commands`) are concatenated across layers in the fixed precedence order, then de-duplicated: an item with
  an `id` field is keyed by that id, everything else by deep value equality. On a duplicate key, the later layer's value wins, but the position of the first occurrence is
  kept — this is what makes the merge deterministic regardless of which layer happened to exist on disk first.
- **Plain objects** (e.g. `agentSettings`, `runtimeSettings`, `verification`) are deep-merged key by key; a later layer overrides only the scalar keys it sets.
- **Scalars** (string / number / boolean / null) are replaced outright by the later layer.

`scripts/config-resolver.js` exposes `mergeArrays` and `mergeObjects` directly so this behavior can be unit-tested independently of file I/O (see
`scripts/test/config-resolver.test.js`).

## Documented fields (extensible, not exhaustive)

A configuration layer file is a JSON object. The fields FAIF's own tooling understands today:

```json
{
    "rules": [{ "id": "rules/security" }],
    "skills": [{ "id": "skills/testing/unit" }],
    "workflows": [{ "id": "workflows/development/create-feature" }],
    "policies": [{ "id": "policies/security/security-policy" }],
    "commands": [{ "id": "commands/create-component" }],
    "verification": { "requireBeforeCompletion": true },
    "agentSettings": { "defaultExecutionMode": "handoff" },
    "runtimeSettings": { "maxReworkAttempts": 2 }
}
```

Any other top-level key merges with the same array/object/scalar rule; ConfigResolver does not reject unknown keys. This keeps the foundation small while allowing a
project or a future adapter to introduce its own fields without a ConfigResolver change.

## ConfigResolver

`scripts/config-resolver.js` exports:

```js
const resolver = require('./scripts/config-resolver');
const result = resolver.resolve({ project, agentId, task, frameworkRoot });
```

`resolve()` reads the five layers, validates each independently, merges them deterministically and returns:

```json
{
    "configLayerVersion": 1,
    "project": "...",
    "agentId": "cline",
    "layers": [
        { "layer": "framework", "path": "...", "present": true, "valid": true, "errors": [] },
        "..."
    ],
    "effective": { "...": "..." },
    "provenance": { "rules": ["framework", "project"] },
    "errors": [],
    "status": "OK"
}
```

`provenance` records, per top-level key, which layers actually contributed a value to it — useful for explaining why an effective setting has the value it has. `status`
is `"INVALID"` (not a thrown exception) when any layer failed to parse; `errors` lists every layer error with its `layer`, `path`, `code` and `message`. Resolution never
throws for a missing or malformed layer — it always returns a result, which is what lets `agent-config-probe.js` give an honest `configured` / `not-configured` /
`unknown` verdict instead of crashing readiness.

## Wiring into readiness (no core-runtime agent branching)

`scripts/agent-config-probe.js` is the bridge between ConfigResolver and the `configuration` check in `scripts/agent-readiness-contract.js`:

```text
Agent Discovery -> Agent Configuration -> Config Resolver -> Agent Adapter -> Host Command -> Readiness
```

`resolveConfiguration()` in the readiness contract still honors an explicitly injected `options.configurationProbe` (tests and hosts can still supply their own), and
falls back to `agent-config-probe.defaultConfigurationProbe` only when none is given. The default probe resolves the agent's effective configuration and reports:

- `"configured"` when a `project` or `project-agent` layer is actually present on disk;
- `"not-configured"` when neither is present;
- `"unknown"` when a layer that does exist failed to parse — never a fabricated verdict either way.

Nothing in this path contains an `if (agentId === "cline")` branch: every agent is resolved through the same five layers and the same probe. Core Runtime only ever sees
the `configuration` check's `PASS` / `WARN` / `FAIL` outcome.

## Agent Adapter: canonical config to native format

A Config Adapter turns the canonical `effective` configuration into one agent's native files. It never touches the filesystem itself:

```js
const configAdapters = require('./scripts/config-adapter-registry');
const adapter = configAdapters.createRegistry().resolve('cline');
const native = adapter.toNative(effectiveConfig);
// native = { targetDir: ".cline", files: [{ relativePath, content }, ...] }
```

`scripts/config-adapter-contract.js` provides `createGenericConfigAdapter(options)`, a factory good enough for any agent whose native format is "a markdown instructions
file plus a settings file in one directory". Built-in instances (`scripts/config-adapter-registry.js`) exist for every agent this framework knows about, using the same
native directories already established by `scripts/agent-paths.js`:

| Agent     | Native directory    | Rules file                | Settings file        |
| --------- | ------------------- | ------------------------- | -------------------- |
| `cline`   | `.cline`            | `faif.rules.md`           | `faif.settings.json` |
| `copilot` | `.github`           | `copilot-instructions.md` | _(none — see below)_ |
| `codex`   | `.agents/framework` | `faif.rules.md`           | `faif.settings.json` |
| `cursor`  | `.cursor`           | `faif.rules.md`           | `faif.settings.json` |
| `gemini`  | `.gemini/framework` | `faif.rules.md`           | `faif.settings.json` |
| `claude`  | `.claude`           | `faif.rules.md`           | `faif.settings.json` |

**Copilot has no settings file in its contract.** It therefore uses a dedicated adapter (`scripts/config-adapter-copilot.js`) that emits only
`.github/copilot-instructions.md` — the single file Copilot actually auto-loads. This entry previously declared a `faif.copilot.settings.json` file; no such mechanism
exists in the Copilot CLI, and writing it proved nothing about discovery, so it was removed rather than kept as fictional support. See
[COPILOT-INSTALLATION.md](COPILOT-INSTALLATION.md) for the full evidence-based contract.

`codex`, `cursor`, `gemini` and `claude` now have a Config Adapter, an execution adapter and a detector, wired the same way as `cline` and `copilot` (see
`docs/AGENT-ADAPTER-CONTRACT.md` and `docs/AGENT-DETECTION-READINESS.md`). Each is a process-mode agent invoked through a host-owned command (its own
`FAIF_<AGENT>_COMMAND` env var, falling back to `FAIF_HOST_AGENT_COMMAND`); Cursor's detector specifically looks for the `cursor-agent` executable, not `cursor`. None of
this required a Core Runtime change.

### Applying an adapter to a real project: `scripts/sync-agent-config.js`

```bash
node scripts/sync-agent-config.js --project=/path/to/project --agent=cline
node scripts/sync-agent-config.js --project=/path/to/project --agent=cline --write
```

Without `--write` this is a **DRY_RUN**: it resolves the effective configuration, renders the native files and reports what it would write, without touching the project.
With `--write` it is a **REAL_RUN**: it creates the target directory if needed and writes the rendered files. This mirrors the `DRY_RUN` / `REAL_RUN` distinction already
used by `scripts/agent-readiness.js` and `scripts/runtime.js` — FAIF does not simulate a successful write when asked only to preview one.

## How to add project-wide rules

Create `.faif/config/project.config.json` in the consuming project:

```json
{
    "rules": [{ "id": "rules/architecture" }],
    "verification": { "requireBeforeCompletion": true }
}
```

This applies to every agent used in that project, on top of the Framework Global and Agent Global layers.

## How to add settings for one agent in one project

Create `.faif/config/agents/<agentId>.config.json`, for example `.faif/config/agents/copilot.config.json`:

```json
{
    "skills": [{ "id": "skills/react/hooks" }],
    "agentSettings": { "defaultExecutionMode": "process" }
}
```

Once this file exists, `scripts/agent-config-probe.js` reports this agent's `configuration` readiness check as `"configured"` for this project.

## How to add a new agent

1. Add `config/agents/<agentId>.config.json` in this repo (Agent Global Configuration) — even an empty `{}` is valid; it documents that the layer exists.
2. Register a Config Adapter in `scripts/config-adapter-registry.js`, reusing `createGenericConfigAdapter` unless the agent's native format needs a structurally different
   renderer (in which case implement the same `{ contractVersion, agentId, nativeConfigDir, toNative(effectiveConfig) }` shape by hand).
3. For real execution (not just configuration sync), also implement an Execution Adapter (`docs/AGENT-ADAPTER-CONTRACT.md`) and a detector, and register them in
   `scripts/agent-adapter-registry.js` / `scripts/agent-detector-registry.js`. None of this requires a change to `scripts/agent-readiness-contract.js`,
   `scripts/config-resolver.js` or any other Core Runtime module — the whole point of the layer is that adding an agent is additive.

## Wiring into the Task Runtime

`scripts/runtime.js` resolves the selected agent's Effective Configuration right after agent selection, additively:

```js
state.configuration = require('./config-resolver').resolve({
    project: root,
    agentId: selection.selected.id,
    task: { config: opts.taskConfig || null },
});
```

This is recorded on `state.configuration` (persisted in `.faif/runtime-state.json`) and as a `runtime.configuration-resolved` event
(`config/evidence-event-schema-v1.json`, required fields `agentId` and `status`), alongside the existing `runtime.agent-selection` event. A malformed layer never fails
the run: `state.configuration.status` becomes `"INVALID"` with the layer errors attached, and the run proceeds — the same fail-soft behavior ConfigResolver itself
guarantees.

Beyond evidence, `scripts/context-engine.js` now accepts an optional `--agent <id>` flag (`runtime.js` passes it once an agent is selected). When present, the router's
own `include` lists (`rules`, `skills`, `workflows`, `policies`, `commands` — matched by `route-task.js` triggers) are merged with the same agent's `effective`
configuration from ConfigResolver: an id from the Configuration Layer that is not already present is appended, a trigger-matched id already in the list is never touched
or reordered, and the additions are recorded on `context.configuration.added` plus a `Configuration Layer (project/agent config)` reason for each one. An unresolvable or
absent `agentId` still resolves the framework and project layers (`agentId: null`), so a project-wide configuration layer applies even before an agent is selected. A
malformed configuration layer is reported on `context.configuration.errors` and contributes nothing to `include` — it never silently drops or corrupts what the router
already matched.

## What this phase deliberately does not do

- It does not migrate `rules/`, `skills/` and `workflows/` content into the Configuration Layer's JSON files — those directories remain the canonical content; a
  configuration layer only references them by `id`.
- All six agents (`cline`, `copilot`, `codex`, `claude`, `gemini`, `cursor`) now have an execution adapter, a detector and a readiness provider (see
  `docs/AGENT-ADAPTER-CONTRACT.md`), in addition to the Config Adapter every agent already had.
- It does not attempt a real, networked invocation of a coding agent from this environment. `scripts/sync-agent-config.js` REAL_RUN writes real files to a real project;
  it does not spawn an agent process. That remains the job of the existing Agent Adapter Contract execution path (`scripts/agent-adapter-contract.js` `executeAdapter`).
- `route-task.js` itself is unchanged: trigger matching (paths, keywords) still decides what a task's own context looks like. The Configuration Layer only appends to what
  the router already selected, in `context-engine.js`, after trigger matching runs — it cannot remove or reorder a trigger-matched entry, and it cannot introduce a new
  trigger.
