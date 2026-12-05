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
