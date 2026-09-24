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
