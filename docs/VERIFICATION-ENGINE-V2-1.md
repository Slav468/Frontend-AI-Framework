# Verification Engine v2.1

v2.1 adds a provider-agnostic LLM Judge and a controlled Verification → Rework loop.

## Flow

```text
Implementation
  ↓
Deterministic Verification
  ↓
FAIL ───────────────→ Rework required
  ↓ PASS
LLM Judge (optional)
  ↓ PASS ───────────→ VERIFIED
  ↓ REWORK
Rework command
  ↓
Verification again
```

## LLM Judge

The judge consumes deterministic evidence, repository facts and a bounded git diff. It returns:

- `PASS` — evidence supports acceptance;
- `REWORK` — a concrete defect should be fixed;
- `INSUFFICIENT_EVIDENCE` — the judge cannot establish correctness.

OpenAI is the first adapter. It uses the Responses API and reads `OPENAI_API_KEY` from the environment; credentials are never stored in memory or result files. The judge is disabled by default.

Enable explicitly with:

```bash
FAIF_JUDGE_MODEL=gpt-5.6-luna node scripts/rework-loop.js --task="Fix login form" --judge --json
```

## Rework loop

FAIF does not modify source code directly. Supply an agent-specific command that receives `{task}` and `{evidence}`:

```bash
node scripts/rework-loop.js \
  --task="Fix login form" \
  --judge \
  --max-attempts=3 \
  --rework-command="YOUR_AGENT_COMMAND --task {task} --evidence '{evidence}'"
```

The loop stops on deterministic verification failure until the supplied rework command succeeds, then verifies again. The maximum number of attempts is bounded by configuration/CLI.

### Feedback lifecycle

This loop and the full runtime are two entrypoints into ONE lifecycle, defined in
`scripts/feedback-lifecycle.js`. Neither decides for itself what a failure means, when
to rework or when to stop, so a fix in one path cannot go missing in the other.

- Each attempt derives stably-identified issues from the verification evidence
  (quality gates, the changed-files policy check, self-review, a REWORK judge verdict).
  Identity is a hash of the stable facts of a defect, so the same problem keeps the same
  id across attempts and across runs.
- **Only verification resolves an issue.** An agent reporting success is recorded as
  `DISPATCHED`, never as a resolution; the next verification that no longer detects the
  problem moves it to `RESOLVED`. A problem that returns becomes `REGRESSED` and keeps
  its original id.
- The agent receives only unresolved issues. Resolved ones travel as ids under
  "Already resolved by verification - do not rework", so a fixed problem is never
  re-reported as open work.
- The attempt budget is enforced by the shared policy (`max_rework_attempts` →
  `BLOCKED`), so neither path can loop forever.

Each attempt row therefore carries `decision` (`trigger` / `action` / `issues` /
`attempt` / `maxAttempts` / `mode`) and `feedback` (the full ledger), and
`row.reworkRequest` holds the active-only request that was sent.
`row.rework.evidencePayload` records the `{evidence}` document itself, which is
the transport for hosts that cannot take a rendered block on a command line.

## Rework trigger modes

The trigger mode decides exactly one thing: **whether a dispatchable rework runs
automatically, or parks for an explicit operator trigger.** Everything else —
acceptance, the attempt budget, and "only verification resolves an issue" — is
mode-independent on purpose, so no mode can weaken a safety limit.

| Mode        | On verification FAIL | On a second FAIL         | Agent called automatically? |
| ----------- | -------------------- | ------------------------ | --------------------------- |
| `AUTO`      | rework               | rework again, until PASS | yes                         |
| `AUTO_ONCE` | one rework           | `WAITING_FOR_REWORK`     | once only                   |
| `MANUAL`    | `WAITING_FOR_REWORK` | `WAITING_FOR_REWORK`     | never                       |

`AUTO` is the default, so behaviour is unchanged unless a mode is chosen:

```bash
node scripts/runtime.js --task="Fix login" --rework-command="..." --rework-mode=MANUAL
node scripts/rework-loop.js --task="Fix login" --rework-command="..." --rework-mode=AUTO_ONCE
```

The mode is resolved once per run as **CLI `--rework-mode` → config → `AUTO`**.
`config/runtime-v2.json` uses `reworkMode`; `config/verification-v2.json` uses
`rework.mode`. An unrecognised mode name degrades to `MANUAL` — the strictest
mode — rather than silently inheriting `AUTO`'s privileges.

`AUTO_ONCE` decides from the issue records, not from a counter kept beside them:
once any active issue carries a `DISPATCHED` event (or is `IN_PROGRESS`), the
single automatic allowance is spent. That means a resumed run cannot silently
regain it.

### WAITING_FOR_REWORK vs BLOCKED

These are deliberately different states, and the distinction is the whole point:

- **`WAITING_FOR_REWORK`** — continuable, but nothing runs until an explicit
  trigger. The issues stay **active**, so there is real work to hand to an
  agent. The loop stops dispatching; it does not give up.
- **`BLOCKED`** — a safety limit forbids further automatic *or* manual
  progress. The attempt budget is spent, so no trigger can release it.

Only a genuinely terminal run marks its issues `BLOCKED`. A parked run never
does, because doing so would claim the work is unrecoverable when it is not.

Both `runtime.js` and `rework-loop.js` report `WAITING_FOR_REWORK` and exit `0`
— it is a park, not a failure, and a non-zero exit would make every caller treat
it as terminal.

### Manual recovery

One supported way out of `WAITING_FOR_REWORK`: re-run with `--manual-rework`.

```bash
node scripts/runtime.js --project <root> --task "<task>" \
  --rework-command "<cmd>" --manual-rework

node scripts/rework-loop.js --task "<task>" --rework-command "<cmd>" --manual-rework
```

The trigger is **not** a second rework engine. It is the same `decide()` call
with one documented extra input (`manualTrigger`), reached through
`feedbackLifecycle.triggerRework()`. It therefore cannot:

- **bypass verification** — a trigger authorises a dispatch, not a completion.
  A run with nothing outstanding still finishes `DONE` on its own evidence;
- **bypass max attempts** — the budget outranks the trigger and the refusal is
  reported (`released: false`) rather than hidden;
- **resolve anything** — the issues are untouched, and only a later verification
  run can move one to `RESOLVED`.

The returned decision carries `manualTrigger: true`, `released: true|false`, and
`trigger: "manual_trigger"`, so a released dispatch is always attributable.

## Safety rules

1. Deterministic FAIL always dominates an LLM PASS.
2. The judge cannot invent repository facts.
3. Missing evidence is not treated as proof of correctness.
4. The loop is bounded; no unbounded self-repair.
5. Provider credentials never enter FAIF memory.
6. FAIF core remains provider-agnostic.

## Verification quality metrics

The runtime now emits deterministic verification-quality metrics per attempt. They summarize gate pass/failure/skip rates, warnings and hard failures, changed-file budget utilization, task-signal status, self-review/judge state, rework execution, evidence completeness, and the final acceptance gate.

Metrics are advisory evidence. They do not override deterministic verification failures.

The same metrics are persisted in runtime state and emitted with `runtime.verification-metrics` so benchmark runs can compare verification quality without parsing human-readable output.
