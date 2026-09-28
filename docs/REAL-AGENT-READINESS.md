# Real Agent Readiness

FAIF can validate the host-side real-agent boundary without invoking a coding agent.

## Command

```bash
npm run agent:readiness -- --project=/path/to/project
```

or:

```bash
node scripts/faif-cli.js agent-readiness --project=/path/to/project
```

Scope the report to one registered agent with `--agent <id>` (or `--agent=<id>`),
optionally pinning the execution mode with `--execution-mode=<handoff|process>`:

```bash
node scripts/agent-readiness.js --project=/path/to/project --agent cline
```

The default report answers the host-boundary question and stays `BLOCKED` while no
host-owned command is configured — that is by design. With `--agent` the report is
scoped to that agent, reads the registry, the selection policy and the active
selection from the assessed project, embeds the Agent Readiness Contract verdict
and treats a host-owned command as optional in `handoff` mode, so an IDE host
agent such as Cline is `READY` without one. An unknown explicit agent id is
reported as `AGENT_UNKNOWN`; it is never replaced by another agent.

## What it checks

- project path exists and is a directory;
- `FAIF_HOST_AGENT_COMMAND` or explicit `--command` is configured;
- command syntax passes FAIF's shell-free tokenizer;
- `{task}`, `{project}`, and `{handoff}` placeholders are reported;
- deterministic agent selection has an eligible implementation agent;
- known host provider executables are detected when available;
- with `--agent <id>`: the agent is registered in the assessed project, its
  adapter and execution mode resolve, and the Agent Readiness Contract verdict
  (`readinessId`, `status`, `ready`, blockers, warnings) is attached to the report.

## Safety contract

Readiness is **DRY_RUN**. It does not invoke the coding agent, modify the target project, or create runtime evidence. A `READY` result means the host boundary is syntactically/configurationally ready; it is not evidence that a real agent successfully completed a task.

Recommended host command shape:

```text
<agent-cli> --task "{task}" --project "{project}" --handoff "{handoff}"
```

The exact CLI flags are provider-owned. FAIF does not assume a provider-specific API.

## Real Agent Full Lifecycle E2E

The separate external-agent scenario is:

```text
Task → Context → Router → Real Agent → Verification FAIL
→ Rework → Real Agent → Verification PASS → Lifecycle Complete
```

Run it with any real host-owned coding-agent CLI configured through the existing host-agent mechanism. The harness is agent-agnostic: the **agent id** comes from the
first CLI argument (`node scripts/test/e2e-real-agent.js copilot`), `--agent=<id>`, or
`FAIF_REAL_AGENT_ID` (default: `primary`), and the **adapter** is the requested
`FAIF_REAL_AGENT_ADAPTER`, the agent id itself when it is installable, an id inferred
from the host command (`copilot …`, `cline.cmd …`), or the Cline default. Installability
is read from `config/agent-installation-v1.json`, so a newly added adapter needs no
harness change. The **host command** is `FAIF_HOST_AGENT_COMMAND`, the agent-specific
`FAIF_<AGENT>_COMMAND` (e.g. `FAIF_COPILOT_COMMAND`), or `--command=…`.

Cline:

```powershell
$env:FAIF_REAL_AGENT_ID = 'cline'
$env:FAIF_REAL_AGENT_LABEL = 'Cline'
$env:FAIF_HOST_AGENT_COMMAND = 'cline.cmd --yolo --json -c "{project}" "{task}"'
npm run agent:readiness -- --project=$PWD
npm run test:e2e:real-agent
```

GitHub Copilot:

```powershell
node scripts/test/e2e-real-agent.js copilot --command='copilot -p "{task}"'
```

### Windows + Cline CLI

For the Windows Cline CLI, use the host-owned `cline.cmd` entry point. `-c "{project}"` scopes the agent to the target workspace and `--yolo --json` makes the invocation unattended and machine-readable. The `{task}` placeholder is the only required FAIF payload; `{project}` is included so the Cline working directory is explicit. FAIF executes this command with `shell: false` and does not construct or inject provider-specific flags beyond the command supplied by the host.

Cline documents one-shot/headless execution and `--auto-approve`/`--yolo` for unattended runs. Use this only against a disposable or dedicated target workspace because unattended Cline can edit files and run commands. citeturn0search0turn0search1

If the Cline free-model quota is exhausted, readiness can still be `READY`; the real E2E will stop at the provider boundary and report the provider usage-limit refusal rather than falsely passing the lifecycle.

The command is provider-owned; FAIF only tokenizes and executes it shell-free. The test runs in an isolated temporary Git workspace. The first agent attempt is instructed to create an artifact that fails the fixture verification; the second attempt receives the persisted FAIF verification evidence through the rework workspace and must repair the artifact. The harness asserts the actual artifact, runtime state, event order, correlation IDs, event schema, and integrity manifest. `REAL_AGENT_UNAVAILABLE` is an explicit failure diagnostic when the CLI or host command is unavailable; it is never reported as a successful lifecycle.

### What the harness installs

FAIF is installed into the temporary host exactly as a user would install it for the
selected adapter (`node scripts/install-agent.js <adapter> --cwd=<host>`), and the
runtime under test is the installed payload: its root is read from
`<host>/.faif/config/framework-location.json` (`hostRuntimeDir`), so Copilot runs from
`<host>/.github/runtime/scripts` and Cline from `<host>/.cline/runtime/scripts`. Every
known adapter home (`CLINE_HOME`, `FAIF_COPILOT_HOME`, `CURSOR_HOME`, `CLAUDE_HOME`,
`GEMINI_HOME`, `CODEX_HOME`) is redirected into the throwaway temp tree, every adapter
root is git-ignored (so changed-file accounting reflects the agent's work, not the
install), and the fixture registry is an Agent Contract v1 entry with
`execution.adapterId` for the resolved adapter. A single framework-checkout module
loaded while the host runtime runs fails the run (`foreignModules`).

A native-config-only adapter — Copilot, by its installation contract — installs no
FAIF layer directories, so the harness supplies the canonical layers through the
documented explicit channel, `FAIF_LAYER_ROOT`, and reports it as
`installedHost.layerRoot = { via: "env:FAIF_LAYER_ROOT", nativeConfigOnly: true }`.
A layer-based adapter resolves its own layers and is never pointed at the checkout.

Pre-flight checks the invocation that will actually be spawned: `{task}`, `{project}`
and `{handoff}` are rendered before the shell-free tokenizer runs, exactly as the
runtime renders them (`host-agent-adapter.js` → `agent-adapter-contract.js`), and
unsafe shell syntax is still refused.

The report names the agent id, the adapter, the resolved `hostRuntimeDir`, the
layer-root fact and the per-attempt verification statuses. `REAL_AGENT_UNAVAILABLE` is
reported for a provider policy, authentication, free-model, quota or usage/rate-limit
refusal on any provider — never as a successful lifecycle. An exhausted quota is
recognised from the provider's own refusal, e.g. HTTP `402` with `quota_exceeded`; a
bare `402` in unrelated agent output is not treated as a refusal. An external provider
condition is therefore never reported as a framework or lifecycle failure.

Canonical runtime event names are used as implemented by FAIF: `runtime.start`, `runtime.agent-selection`, `runtime.routed`, `runtime.implementation`, `runtime.verification`, `runtime.rework`, repeated `runtime.verification`, and `runtime.complete`. No parallel lifecycle or mock-agent success path is used.

## Failure-path integrity finalization

Status: **PASS**

Terminal failure evidence now follows the same integrity contract as successful completion:

```text
runtime.failed → integrity manifest finalized → runtime integrity verified
```

The deterministic failure-path regression covers initial verification failure, a controlled non-zero rework-agent exit, persisted `runtime.failed`, valid event schema, terminal event ordering, and SHA-256 hashes matching the final state and event files. This regression uses a local fake agent only; the separate `test:e2e:real-agent` command remains the real external-agent boundary through `FAIF_HOST_AGENT_COMMAND`.
