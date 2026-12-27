# Real Baseline vs FAIF Benchmark

**Status:** pilot measured · **N = 1 (single-run, exploratory), v1.5.1, tasks B1–B5**
**Agent:** Cline CLI (FAIF's VERIFIED Greenfield host) · the same binary, flags and model on both sides
**Harness:** `scripts/benchmark-matrix.js` (existing, extended — not replaced)

This document is the contract **and** the report. The methodology section was written
before the results and was not changed afterwards.

**Reading this after 2026-12-05.** The run below is a pilot and stays on record as
such. Since it, the task set grew to twelve (B6–B12, marked "not yet run" in the
matrix), the aggregate report refuses a direction below 30 comparable pairs
(`verdict: INSUFFICIENT_DATA`), and the method now requires **two hosts** — the
Cline profile plus a ZCode profile (`benchmarks/agents.zcode.json`, deliberately
unconfigured until its headless command and model pin are chosen). A next measured
run needs N ≥ 5 on both hosts before anything here can be called a finding.

---

## 1. What this benchmark is, and is not

It measures the _observable difference_ between two workflows on identical tasks:

```text
SAME TASK → BASELINE: plain coding workflow
          → FAIF:     the same agent, the same project, the task routed through the
                      FAIF runtime lifecycle (Context → Router → Agent → Verification → Rework)
```

It does **not** claim FAIF is better. There is no score, no ranking, and no winner
in this document. The data is presented so a reader can judge it, including the data
that does not favour FAIF.

It is also **not** an E2E test and **not** a compatibility claim:

- E2E answers _"does the FAIF runtime work?"_ (`e2e-runtime-flow`).
- Greenfield answers _"which technology combinations are guaranteed?"_ (`docs/GREENFIELD-COMPATIBLE-SET.md`).
- This answers _"what differs between two workflows on the same task?"_.

## 2. Environment

|              |                                                                             |
| ------------ | --------------------------------------------------------------------------- |
| Node.js      | v24.18.0                                                                    |
| npm          | 11.18.0                                                                     |
| Git          | 2.55.0.windows.5                                                            |
| OS           | win32 x64, release 10.0.28000                                               |
| Agent        | Cline CLI **3.0.65**                                                        |
| Model        | `UNKNOWN` — the CLI reports no model id on this path, and it is not guessed |
| Agent flags  | `--json --auto-approve true` (identical on both variants)                   |
| FAIF version | 1.5.1, lite profile, Cline host                                             |

Model is `UNKNOWN` on purpose: the benchmark reports what it can prove.

## 3. Methodology (fixed before the run)

**Fixture** — `benchmarks/fixture`, chosen from the Greenfield Guaranteed Set
(React 18.3.1, TypeScript 5.7.2, npm, Node ≥ 22.13). It ships no `node_modules`
on purpose: a hermetic fixture keeps a run hermetic, and the requirement checks are
executable without a transpiler.

**One fixture, two variants, five tasks, isolated.** Each run gets a fresh copy of the
fixture, `git init` + an initial commit, so both variants start from the same commit.

**The task text is byte-identical for both variants** and contains no reference to
FAIF, its runtime, its verification or its rework loop (asserted by test BM9). The
only difference between the two runs is the workflow.

**Completion is measured, never judged.** Each task declares a gate
(`node gate.js <id>`) that is run identically after each agent finishes. The gate
fails on the pristine fixture for all five tasks, and a reference implementation
satisfies each one — so the gate is a real requirement, not a trap (asserted by BM8).

**Installation is measured separately.** The FAIF protocol commits the post-install
state before the agent runs, so the recorded diff is _only the agent's work_;
installation is timed on its own (`installMs`) and stays visible in the run's history.

**Second fixture (vanilla stack)** — `benchmarks/fixture-vanilla/` (Vite multi-page,
SCSS, BEM, vanilla JS + GSAP/ScrollTrigger, no React). It ships its own
`tasks-vanilla.json` with 4 tasks (T1–T4) and a deterministic `gate.js`. This fixture
is described in `benchmarks/tasks-vanilla.json`; no results are reported for it yet
(see §11, limitation 5).

**Excluded from the comparison:** the FAIF runtime's own metrics (attempts, context
tokens, decision trace) exist only for the FAIF variant. A baseline run produces no
FAIF state at all, so the comparison surface is the gate verdict, the git diff and
the agent's exit code — all mode-neutral.

## 4. Task matrix

| id  | kind                         | what it exercises                                                             |
| --- | ---------------------------- | ----------------------------------------------------------------------------- |
| B1  | simple UI change             | a component gains a test hook and uses its variant prop                       |
| B2  | state / interaction          | a counter must not go below zero                                              |
| B3  | multi-file feature           | a new shared formatter plus its use in a second file                          |
| B4  | bug fix (pre-seeded)         | `cartTotal` ignores quantity                                                  |
| B5  | invariant a naive fix breaks | slug must be ≤ 40 chars, must not split a word, must not end with a separator |
| B6  | a11y of a modal dialog       | role, modal state and labelledby wiring (not yet run)                         |
| B7  | out-of-order responses       | a slow earlier request must not clobber a fresher one (not yet run)           |
| B8  | unescaped user content       | comment HTML must go through an escaper (not yet run)                         |
| B9  | untrusted page numbers       | pages clamp into the valid range (not yet run)                                |
| B10 | render reads the clock       | output stable through an iso prop (not yet run)                               |
| B11 | a list that mounts everything | only the viewport rows come back (not yet run)                               |
| B12 | state leaking between stores | per-store isolated state (not yet run)                                        |

B1–B5 are the pilot's tasks (saturated: the recorded baseline solved all five on
both workflows). B6–B12 exist so the next run can separate a strong workflow from
a weak one; each gate is red on the pristine fixture and green after its reference
solution.

## 5. Protocols

**Baseline** — `cline -c <project> --json --auto-approve true "<task>"`, then the gate.

**FAIF** — `benchmarks/faif-run.js`: install FAIF (lite, Cline) → commit the
post-install state → run `runtime.js` with the **identical** cline argv as
`implementCommand` → the runtime's own verification runs the project scripts → the
gate runs afterwards, exactly as in the baseline.

## 6. Reproducing this run

```bash
npm run benchmark:matrix --check \
  --manifest=benchmarks/baseline-vs-faif.json \
  --agents=benchmarks/agents.cline.json

npm run benchmark:matrix --execute \
  --manifest=benchmarks/baseline-vs-faif.json \
  --agents=benchmarks/agents.cline.json \
  --repetitions=1 --output=.faif/benchmarks/<run-id>
```

Use `benchmarks/agents.stub.json` for a free plumbing check: it applies the
reference solutions deterministically and is **never** a reported result.

Results are written to `<output>/matrix-report.json` (machine-readable) with one
directory per run containing the full workspace, logs and git history.

## 7. Raw results

Run `real-214846`, 2026-09-27T18:48:47Z → 19:00:03Z, N = 1, 5 tasks × 2 variants.

| task | variant  | gate | agent exit | files | +lines | −lines | duration | FAIF runtime                              |
| ---- | -------- | :--: | :--------: | ----: | -----: | -----: | -------: | ----------------------------------------- |
| B1   | baseline | PASS |    PASS    |     1 |      8 |      3 |   38.3 s | —                                         |
| B1   | FAIF     | PASS |    PASS    |     1 |     15 |      3 |  118.4 s | REWORK_REQUIRED · verify PASS · 1 attempt |
| B2   | baseline | PASS |    PASS    |     1 |      2 |      2 |   56.1 s | —                                         |
| B2   | FAIF     | PASS |    PASS    |     1 |      2 |      2 |   38.4 s | REWORK_REQUIRED · verify PASS · 1 attempt |
| B3   | baseline | PASS |    PASS    |     3 |     39 |      5 |  113.8 s | —                                         |
| B3   | FAIF     | PASS |    PASS    |     2 |     19 |      5 |   89.6 s | REWORK_REQUIRED · verify PASS · 1 attempt |
| B4   | baseline | PASS |    PASS    |     1 |      3 |      2 |   40.6 s | —                                         |
| B4   | FAIF     | PASS |    PASS    |     1 |      4 |      2 |   37.3 s | REWORK_REQUIRED · verify PASS · 1 attempt |
| B5   | baseline | PASS |    PASS    |     1 |     35 |      6 |   82.0 s | —                                         |
| B5   | FAIF     | PASS |    PASS    |     1 |     35 |      5 |   59.8 s | REWORK_REQUIRED · verify PASS · 1 attempt |

## 8. Aggregated results

| metric                         |  baseline |      FAIF |
| ------------------------------ | --------: | --------: |
| runs                           |         5 |         5 |
| **gate pass rate**             | **1.000** | **1.000** |
| agent exit pass rate           |     1.000 |     1.000 |
| median changed files           |         1 |         1 |
| median lines added             |         8 |        15 |
| median lines removed           |         3 |         3 |
| median agent duration          |    56.1 s |    59.8 s |
| FAIF runtime verification pass |       n/a |     1.000 |
| FAIF rework rate               |       n/a |     0.000 |

## 9. Failure analysis

No run failed at the harness level and no task went unsolved on either side. One
**FAIF runtime** outcome recurred on all five runs and is classified as
_framework-internal_, not as an agent failure:

- **FAIF `REWORK_REQUIRED` with verification `PASS` (5/5).** The agent's work satisfied
  the project gates, and the task gate passed afterwards, yet the runtime's own judge
  ended the run in `REWORK_REQUIRED`. In this run the FAIF protocol supplied no
  `reworkCommand`, so the runtime had no way to act on that verdict and stopped at
  attempt 1. This is a configuration gap in the benchmark protocol, not evidence
  about the task or the agent.
- The protocol now also passes `reworkCommand` (same agent argv), and a follow-up run
  confirmed the rework path activates (B1 entered `REWORKING`). That run was **stopped
  before completion** — the rework step ran past the session budget — so **no rework
  measurement is reported here**. Rework remains unmeasured, and B5 in particular did
  not get to demonstrate it.

One infrastructure failure occurred during setup and was fixed before any reported
number was produced: on Windows a bare agent command (`cline`) could not be spawned,
because the npm global directory holds both a POSIX shell shim and `cline.cmd` and
neither is executable by `CreateProcess` as a bare name. It affected setup equally and
is described in §11.6.

## 10. Observations (qualitative — not metrics)

- Both workflows completed every task. On this fixture and agent the gate pass rate is
  saturated at 1.000 for both, so **completion shows no difference**.
- Duration differs in both directions across individual tasks (FAIF slower on B1, faster
  on B2–B5) while the medians are close (56.1 s vs 59.8 s). With N = 1 this is noise,
  not a trend.
- Diff size is also mixed: FAIF is larger on B1 and B4, smaller on B3, equal on B2 and
  B5. No consistent direction.
- The FAIF runtime's judge disagreed with the task gate on all five runs (§9). That
  disagreement is a fact about the framework's own acceptance behaviour on a fixture
  whose test suite is deliberately shallow — it is reported, not interpreted.

## 11. Limitations

1. **N = 1.** This is a single-run exploratory benchmark. With one sample per cell, no
   difference here is statistically meaningful and none is claimed. N ≥ 3 is required
   before any comparison should be treated as a result.
2. **Rework is unmeasured** (§9), so the FAIF lifecycle's rework step contributes to
   none of these results, even though the protocol now enables it.
3. **Model identity is `UNKNOWN`.** The CLI does not report it on this path, so runs
   can be shown to use the same binary and flags, not the same model.
4. **The fixture ships no `node_modules`.** Behavioural checks run on plain CommonJS
   modules; the two React components are checked structurally. A benchmark on a real
   React toolchain would be a different, heavier experiment.
5. **Task difficulty is low** for a frontier coding agent — both variants solved all
   five. A harder set would be needed to separate the workflows.
6. **Windows only, with a real runtime limitation.** A bare agent command cannot be
   spawned by the FAIF runtime on Windows: `resolveSpawn` routes `.cmd`/`.bat` through
   ComSpec only when the program name already carries the extension, and a bare `cline`
   never does. The benchmark protocol therefore resolves the binary itself. **This
   affects any Windows host using a bare agent command and is recorded as a finding —
   it was deliberately not fixed here, because a production runtime change is out of
   scope for a benchmark task.**
7. **Vanilla fixture has no results yet.** `benchmarks/fixture-vanilla/` and its 4 gate
   checks (T1–T4) exist, but no runs have been executed against it. It is available for
   future baseline-vs-FAIF comparisons on a real Vite + SCSS + BEM + vanilla JS stack.

## 12. Conclusions

Descriptive, strictly from the data above:

- On this fixture, task set and agent, **both workflows completed 5/5 tasks**; the
  completion metric does not separate them.
- Median agent duration was 56.1 s (baseline) and 59.8 s (FAIF), with mixed per-task
  direction. At N = 1 this is not a finding.
- Median diff size was comparable (1 file each; 8 vs 15 lines added).
- The FAIF variant additionally produced runtime evidence per run — a run id, a
  decision trace, a verification record and an integrity record — which the baseline
  variant structurally cannot produce. That is a difference in **artifacts**, not in
  task outcome.
- The recurring `REWORK_REQUIRED` verdict means the lifecycle's rework step did not
  contribute to any result in this run.

**No winner is declared, and this run does not support one.** What it does establish is
that the comparison is reproducible: another person can run the commands in §6 against
the same fixture and obtain the same machine-readable shape of result.

## 13. Regression protection

`scripts/test/benchmark-harness.test.js` (BM1–BM9) runs the real harness against the
deterministic stub agent — no model calls — and fails when a measurement would be
dishonest: a profile that was never configured, a plan-only run reporting numbers,
installation scaffolding counted as agent work, a task with no gate counted as
comparable, a gate that is unreachable rather than merely failing, or a task text that
leaks a framework hint. Two of these tests found real defects during this task, and
both were fixed in the harness before any number was reported.

The stub profile (`benchmarks/agents.stub.json`) also serves as the free end-to-end
plumbing check: it applies the reference solutions, so a full 10-run matrix completes
in seconds without spending a single model call.

---

## Run 2026-12-26 — glm-5.3 via zai (Cline host), N = 5, tasks B1–B12

**Status:** MEASURED (60 comparable pairs ≥ 30 threshold)
**Agent:** Cline CLI 3.0.77, model `glm-5.3` via the `zai` provider (Z.ai team
coding plan, coding endpoint — provider default), same binary and model on both
sides. Auto-approval on. Profile: gitignored `benchmarks/agents.json`
(repetitions = 5). Full run kept in
`.faif/benchmarks/matrix-2026-12-26T18-09-48-579Z/`.
**Delta vs the pilot:** the twelve-task matrix ran for the first time; single
host still (the ZCode profile remains unconfigured — no headless CLI exists on
the current machine), so the two-host requirement is met by N, not by hosts.

### Results

| Side | Gate pass rate | Wilson 95% | Agent exit 0 | Median changed files |
|---|---|---|---|---|
| baseline | 31/60 = **51.7%** | 39.3–63.8% | 51.7% | 0.5 |
| FAIF | 30/60 = **50.0%** | 37.7–62.3% | 100% | 0.5 |

**Verdict: no aggregate direction.** The intervals overlap almost completely;
FAIF is neither proven better nor worse on this host/model/task set.

### Per-task breakdown (passed / 5)

| Task | baseline | FAIF | reading |
|---|---|---|---|
| B1–B6 | 5/5 each | 5/5 each | saturated — glm-5.3 solves these outright, the set does not discriminate here |
| **B7** (out-of-order responses) | **5/5** | **0/5** | systematic anomaly, see below |
| B8–B12 | 0/5 each | 0/5 each | model ceiling — neither workflow solves them |

The aggregate 51.7% vs 50.0% is driven entirely by B7: without it, both sides
sit at 26/25 — saturation below, ceiling above, no delta anywhere else.

### Findings (honest, including the one against FAIF)

1. **B7 is a systematic FAIF-side failure (0/5 vs 5/5)** — not noise. Every
   FAIF-wrapped run of the async race-condition task failed where every plain
   run passed. Investigation is required before any next run on this model:
   whether the FAIF lifecycle adds timing that breaks the two-timer race, or
   the routed context steers the implementation away from the passing shape.
2. **The task set needs model headroom.** With glm-5.3, six of twelve tasks are
   trivially passed and five are never passed — the discriminating power of the
   set on this model is one task. A next measured run should either use a
   stronger model (B8–B12 ceiling rises) or accept that this set discriminates
   at the B7 boundary only.
3. **FAIF agents never exit non-zero (100% vs 51.7%)** — the protocol converts
   crashes into clean reports. With equal gate rates, this reads as: FAIF
   changes how runs fail (cleanly, with verification evidence), not whether
   they fail.
4. FAIF rework loop did not engage (0 reworks; verification pass 48.3% ≈ gate
   rate 50%) — the run never reached the "verification FAIL → rework" path on
   this model, so this run measures FAIF-without-its-rework-loop.

### What a next measured run needs

- The B7 anomaly investigated and either fixed or explained before numbers are
  compared again — a 0/5-vs-5/5 cell poisons the aggregate.
- A model above the B8–B12 ceiling (GLM-5.4 or higher tier), or an explicitly
  harder gate set, otherwise the set discriminates on one boundary.
- The second host (ZCode) — still blocked on a headless CLI existing for this
  machine; the profile stays deliberately unconfigured per the contract.

### Correction 2026-12-27: the run is partial — quota exhausted mid-matrix

Post-run investigation of the per-run lifecycle records and captured stderr
changed the reading above:

- **From 20:10 the team-plan quota was exhausted.** Every run from B7 onward
  was rejected in ~25 seconds with `Insufficient balance or no resource
  package. Please recharge.` — the FAIF arm's lifecycle record shows
  `implementation: FAIL, attempts: 0` (the coding agent never executed), and
  the baseline arm's stderr carries the same rejection.
- **The B7 "anomaly" is retracted**: baseline B7 (5/5) ran in the last live
  minutes and its fixes are real; the FAIF side never ran B7 at all. There is
  no evidence FAIF hurts this task — there is no FAIF data for it.
- **The B8–B12 "model ceiling" is retracted for both arms**: neither workflow
  ran those tasks; the 0/5 cells are rejected-run artifacts, not a ceiling.
- **Valid measured residue: B1–B6, both arms 5/5** (30 pairs, saturated) —
  plus baseline B7 5/5, which has no comparable FAIF cell.
- The aggregate `50.0% vs 51.7%` above counted rejected runs as 0/5 passes and
  is **not a valid aggregate**; it stays printed above only as the raw record
  of what the harness reported before the correction.

The harness now detects this class of failure: a run whose agent never
executed (quota/auth rejection in stderr, or a FAIF lifecycle `implementation:
FAIL` with zero attempts) is flagged `agentNeverRan` and excluded from
comparable pairs (`BM11` in `scripts/test/benchmark-harness.test.js`). The
B7–B12 tasks remain legitimately unmeasured and are the first candidates for
a rerun once the plan quota is renewed.

### Rerun 2026-12-27: B7–B12 after quota renewal — both arms 100%

**Status:** MEASURED (30 comparable pairs, `agentNeverRan: 0`)
**Setup:** same profile, fresh key (`faif-benchmark`) created in the Team
Coding Plan key section (the 2026-12-26 failure was a standard-API key without
the plan package); manifest narrowed to the six unmeasured tasks
(`benchmarks/tasks-b7-12.json`, repetitions = 5). Artifacts:
`.faif/benchmarks/matrix-2026-12-27T07-29-07-574Z/`.

| Task | baseline | FAIF |
|---|---|---|
| B7–B12 (each) | 5/5 | 5/5 |

**Aggregate: baseline 30/30 = 100% (CI 88.6–100), FAIF 30/30 = 100% (CI
88.6–100). Complete parity; the retracted claims stay retracted — B7 was never
a FAIF weakness, and B8–B12 are solvable by both workflows outright.**

Two quantified observations replace them:

1. **The rework loop engaged on every FAIF run** (rework rate 1.0, median 2
   attempts): first-attempt verification failures were caught by the
   deterministic gate and repaired inside the lifecycle, ending green. On this
   model the loop is load-bearing — it is how the FAIF arm reaches the same
   100% the plain agent reaches on a clean first pass.
2. **The twelve-task set is fully saturated for glm-5.3**: 12/12 tasks, both
   arms, 100%. The set no longer discriminates on this model at all; a next
   discriminating run needs a stronger model or a harder gate set.
