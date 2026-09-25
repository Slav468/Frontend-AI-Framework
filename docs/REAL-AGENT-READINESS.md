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

## What it checks

- project path exists and is a directory;
- `FAIF_HOST_AGENT_COMMAND` or explicit `--command` is configured;
- command syntax passes FAIF's shell-free tokenizer;
- `{task}`, `{project}`, and `{handoff}` placeholders are reported;
- deterministic agent selection has an eligible implementation agent;
- known host provider executables are detected when available.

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

Run it with the real GitHub Copilot CLI configured through the existing host-agent mechanism:

```powershell
$env:FAIF_HOST_AGENT_COMMAND = 'node C:/Users/serge/AppData/Roaming/npm/node_modules/@github/copilot/npm-loader.js -p "{task}" --allow-all-tools -s'
npm run test:e2e:real-agent
```

The test runs in an isolated temporary Git workspace. The first Copilot attempt is instructed to create an artifact that fails the fixture verification; the second attempt receives the persisted FAIF verification evidence through the rework workspace and must repair the artifact. The harness asserts the actual artifact, runtime state, event order, correlation IDs, event schema, and integrity manifest. `REAL_AGENT_UNAVAILABLE` is an explicit failure diagnostic when the CLI or host command is unavailable; it is never reported as a successful lifecycle.

Canonical runtime event names are used as implemented by FAIF: `runtime.start`, `runtime.agent-selection`, `runtime.routed`, `runtime.implementation`, `runtime.verification`, `runtime.rework`, repeated `runtime.verification`, and `runtime.complete`. No parallel lifecycle or mock-agent success path is used.

## Failure-path integrity finalization

Status: **PASS**

Terminal failure evidence now follows the same integrity contract as successful completion:

```text
runtime.failed → integrity manifest finalized → runtime integrity verified
```

The deterministic failure-path regression covers initial verification failure, a controlled non-zero rework-agent exit, persisted `runtime.failed`, valid event schema, terminal event ordering, and SHA-256 hashes matching the final state and event files. This regression uses a local fake agent only; the separate `test:e2e:real-agent` command remains the real GitHub Copilot CLI boundary through `FAIF_HOST_AGENT_COMMAND`.
