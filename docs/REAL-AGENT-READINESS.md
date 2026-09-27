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

Run it with any real host-owned coding-agent CLI configured through the existing host-agent mechanism. The agent id used by the isolated fixture is controlled by `FAIF_REAL_AGENT_ID` (default: `primary`):

```powershell
$env:FAIF_REAL_AGENT_ID = 'cline'
$env:FAIF_REAL_AGENT_LABEL = 'Cline'
$env:FAIF_HOST_AGENT_COMMAND = 'cline.cmd --yolo --json -c "{project}" "{task}"'
npm run agent:readiness -- --project=$PWD
npm run test:e2e:real-agent
```

### Windows + Cline CLI

For the Windows Cline CLI, use the host-owned `cline.cmd` entry point. `-c "{project}"` scopes the agent to the target workspace and `--yolo --json` makes the invocation unattended and machine-readable. The `{task}` placeholder is the only required FAIF payload; `{project}` is included so the Cline working directory is explicit. FAIF executes this command with `shell: false` and does not construct or inject provider-specific flags beyond the command supplied by the host.

Cline documents one-shot/headless execution and `--auto-approve`/`--yolo` for unattended runs. Use this only against a disposable or dedicated target workspace because unattended Cline can edit files and run commands. citeturn0search0turn0search1

If the Cline free-model quota is exhausted, readiness can still be `READY`; the real E2E will stop at the provider boundary and report the provider usage-limit refusal rather than falsely passing the lifecycle.

The command is provider-owned; FAIF only tokenizes and executes it shell-free. The test runs in an isolated temporary Git workspace. The first agent attempt is instructed to create an artifact that fails the fixture verification; the second attempt receives the persisted FAIF verification evidence through the rework workspace and must repair the artifact. The harness asserts the actual artifact, runtime state, event order, correlation IDs, event schema, and integrity manifest. `REAL_AGENT_UNAVAILABLE` is an explicit failure diagnostic when the CLI or host command is unavailable; it is never reported as a successful lifecycle.

Canonical runtime event names are used as implemented by FAIF: `runtime.start`, `runtime.agent-selection`, `runtime.routed`, `runtime.implementation`, `runtime.verification`, `runtime.rework`, repeated `runtime.verification`, and `runtime.complete`. No parallel lifecycle or mock-agent success path is used.

## Failure-path integrity finalization

Status: **PASS**

Terminal failure evidence now follows the same integrity contract as successful completion:

```text
runtime.failed → integrity manifest finalized → runtime integrity verified
```

The deterministic failure-path regression covers initial verification failure, a controlled non-zero rework-agent exit, persisted `runtime.failed`, valid event schema, terminal event ordering, and SHA-256 hashes matching the final state and event files. This regression uses a local fake agent only; the separate `test:e2e:real-agent` command remains the real external-agent boundary through `FAIF_HOST_AGENT_COMMAND`.
