# FAIF Baseline vs FAIF Benchmark

## Purpose

Measure whether FAIF changes coding-agent outcomes rather than assuming that additional framework layers improve quality.

The benchmark keeps the task, source project, and acceptance criteria fixed while changing only the agent setup.

```text
same task + same project
        |
   +----+----+
   |         |
Baseline    FAIF
   |         |
   +----+----+
        |
   comparable metrics
```

## Benchmark set

`benchmarks/tasks.json` contains the initial five executable frontend tasks derived from the CRUD and authentication examples.

## Metrics

The harness records, when available:

- verification status;
- self-review status;
- attempts / repair iterations;
- changed-file count and list;
- risk and impact;
- selected context count;
- estimated context tokens for FAIF;
- task routing metadata;
- runtime duration;
- recurring regression count.

Do not collapse these into a subjective quality score. Keep raw evidence and compare dimensions independently.

## Running a plan

```bash
npm run benchmark
```

The default plan creates an output directory but does not execute an agent.

## Running a measured benchmark

Supply commands for the two agent configurations. Commands may use:

- `{task}` — benchmark task text;
- `{project}` — isolated benchmark project directory;
- `{result}` — expected FAIF runtime state path.

Example shape:

```bash
node scripts/benchmark.js --execute \
  --baseline-command="YOUR_BASELINE_AGENT_COMMAND" \
  --faif-command="YOUR_FAIF_AGENT_COMMAND"
```

The harness copies every task project into isolated run directories before execution, so baseline and FAIF do not mutate the same working tree.

## Interpretation

A benchmark result is useful only when:

1. both variants receive the same task;
2. both variants start from equivalent source state;
3. acceptance checks are deterministic;
4. failures caused by the environment are separated from agent failures;
5. raw reports are retained.

Do not claim that FAIF is better from a single run. Use repeated runs and report the raw observations.

## Matrix preflight

Before an execution run, validate that both real agent commands are configured and expose the required `{task}` and `{project}` placeholders:

```bash
npm run benchmark:matrix:check -- --agents=benchmarks/agents.json --repetitions=3
```

Without an explicit `--agents` the profile resolves in a fixed order — first
existing file wins:

1. `benchmarks/agents.json` — host-specific real commands (gitignored);
2. `benchmarks/agents.stub.json` — the committed dry-run plumbing profile;
3. `benchmarks/agents.example.json` — a placeholder template, which keeps the
   preflight failing so a template is never mistaken for a configured benchmark.

So a bare `npm run benchmark:matrix:check` in a fresh checkout passes against
the stub (and says so), while a real benchmark still requires a configured
`benchmarks/agents.json`. The report records which profile was used in
`agentsProfile.source` (`host`, `stub`, `example` or `explicit`), and an
`--execute` run against the stub prints a not-reportable warning.

The matrix runner copies each manifest project into every isolated run directory before invoking the agent. FAIF runtime state is read from the configured
`config/runtime-v2.json` state path rather than from a hard-coded filename. This keeps benchmark runs reproducible when the runtime state location changes.

## Repeated benchmark matrix

For repeated measurements, copy `benchmarks/agents.example.json` to a local
`benchmarks/agents.json` and replace both command placeholders with the exact
baseline and FAIF coding-agent commands. Then run:

```bash
npm run benchmark:matrix -- --agents=benchmarks/agents.json --execute --repetitions=3
```

Each task/variant/repetition receives its own isolated directory. The matrix
report preserves raw command output and summarizes verification pass rate,
median/average attempts, changed-file counts and context-token observations.
No statistical winner is inferred by the harness.

## Real agent adapter smoke

The runtime adapter can be exercised without a proprietary host API by supplying the exact implementation command that a host agent would execute. This validates the
machine-readable bridge, runtime state and durable completion evidence:

```bash
npm run agent:smoke -- --project=./examples/crud --task="Fix the post creation flow" --implement-command="YOUR_AGENT_COMMAND"
```

The smoke command does not invent agent results. It only reports `PASS` when the supplied implementation command succeeds and FAIF reaches final runtime evidence. Use a
real coding-agent CLI command for an actual host integration test.

## Run correlation and durable evidence

Every Runtime execution now receives a UUID `runId`. The same ID is persisted in
`.faif/runtime-state.json` and attached to every Runtime event, allowing a
benchmark row to correlate start, routing, implementation, verification,
rework, learning, and completion/failure evidence without mixing runs.

The matrix report also records a SHA-256 fingerprint of the source project and
correlation evidence (`runId`, state schema, event count, start/routed/complete
flags). This is diagnostic evidence only; it does not produce a quality score
or infer a winner.

## Failure taxonomy

`npm run benchmark:taxonomy -- --input=<matrix-report.json>` classifies each benchmark run from observable execution evidence. Classes are deterministic: command
failures, runtime failures, missing routing/evidence, verification failures, acceptance-gate failures, incomplete verification evidence, context-quality failures, and
pass. The taxonomy does not infer agent intent and does not convert missing evidence into success.

The generated `failure-taxonomy.json` is intended to accompany the matrix report and preserve per-run `runId` correlation.

## Unified execution trace and replay

Each runtime `runId` can now be exported into a deterministic unified trace:

```bash
npm run trace -- --project=<project> --run-id=<runId>
```

The trace contains the ordered runtime event sequence, Router decision trace, Context Quality metrics, verification attempts, terminal outcome, and integrity hashes.
Replay is read-only evidence replay; it does not re-run a coding agent:

```bash
npm run replay -- --project=<project> --run-id=<runId>
```

A replay is `REPLAYABLE` only when the run has a start event, terminal event, consistent `runId`, Router evidence, Context metrics, verification evidence, and a stable
event sequence. This deliberately avoids presenting evidence replay as a fresh agent execution.

## Agent fallback and context feedback

FAIF supports an explicit, host-owned implementation fallback. A fallback is never inferred or invented by FAIF: the caller must provide `fallbackCommands`. If the
primary implementation command exits non-zero, FAIF tries the first configured fallback that is different from the failed command and records `runtime.agent-fallback`
with the selected adapter id and result.

Runtime context also records a bounded feedback ledger in `.faif/context-feedback.jsonl`. Previous outcomes can add deterministic hints such as prior failures, low
task-signal coverage, low relevance, or high redundancy. These hints are advisory context evidence; they do not create a second router and do not override the router
decision trace.

## Generic host-agent adapter

`host-agent-adapter.js` is the provider-neutral boundary for a real coding-agent CLI. It never selects a provider and never fabricates a result. Supply the exact command
from the host environment:

```bash
npm run agent:host -- --project=./examples/crud --task="Fix the post creation flow" --command="YOUR_CODING_AGENT_COMMAND --task {task} --project {project}"
```

The command may use `{task}`, `{project}`, and `{handoff}` placeholders. A non-zero exit, timeout, stdout/stderr and duration are preserved as adapter evidence. For
actual benchmark execution, configure the same host-owned command in `benchmarks/agents.json` and run the matrix with `--execute`.

## Runtime recovery and idempotency

Runtime state is written atomically and includes a stable `runId`. Re-running an already terminal run with the same task is idempotent: FAIF returns the persisted result
instead of executing the implementation command again.

For an interrupted recoverable run (`ROUTING`, `VERIFYING` or `REWORKING`) where implementation evidence is already `PASS`, resume with:

```bash
npm run runtime -- --project=./examples/crud --task="..." --resume
```

Resume reuses the original `runId`, preserves existing evidence, and continues from verification rather than invoking the implementation agent a second time. Use
`--force` only when an explicit fresh execution is required.
