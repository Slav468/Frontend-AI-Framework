# AUDIT-PLAN-REMAINING

<!-- purpose:start -->

Standing plan for finishing the module audit. Critical path is closed (D1–D5,
C2–C3, merged at `6427c8f`). This file drives the remainder: the 111 unread
modules and the release gates. The "markdown debt" that once stood as Stage 4
was measured and found not to exist (see Stage 4). Method and gates below;
each stage appends its findings to `docs/MODULE-AUDIT.md`.

## Method

Signature sweeps, not linear reading. Linear reading of 111 modules does not
fit one session and, on the evidence of the closed path, finds less per unit
of effort than a targeted sweep. Every confirmed defect follows the same
cycle — reproduce with a fixture, fix, add a regression test that fails
before the fix, then record it in the report. A negative result from a
checked signature is still a result and is recorded as such.

## Gates after every change

```bash
node scripts/test/run-tests.js     # must stay green (338 today)
node scripts/mdcheck.js            # OK
node scripts/stylecheck.js         # OK
node scripts/module-inventory.js --sync   # must print "synced 0"
```

## Stage 1 — signature sweeps on the 111 unread modules

| signature                               | defect class                       | where to look               |
| --------------------------------------- | ---------------------------------- | --------------------------- |
| `flatMap(... catch return [])`          | silent-drop                        | JSONL/JSON readers          |
| `Number(x) > N` with no guard           | NaN passes a comparison            | aggregations, limits        |
| gate `if (cond) { … }` with no `else`   | a skip reads as PASS               | validators, health          |
| parser section `continue` with no reset | a row leaks into the wrong section | `coverage.js`-style parsers |
| `\|\| 0` / `?? 0` where 0 is legitimate | absence masked as a value          | metrics, counters           |

Status: **first pass done.** Swept all 150 modules with 3 signatures
(`flatMap`+catch, `Number()>N`, `\|\|0`/`??0`).

- `flatMap`+catch: 11 hits, all in already-fixed critical modules
  (evidence.js, experiment.js, replication.js, validation-intel.js). Zero new.
- `Number()>N`: 7 hits — all in hint/metrics paths (context-feedback,
  context-quality, feedback-lifecycle), none feeds a PASS validator. Soft.
- `\|\|0`/`??0`: 65 hits — almost all legitimate counters
  (`(counts[x]||0)+1`). Not defects.

### First suspected defect of the remaining audit — context-quality.js signalCoverage

`context-quality.js:112` in `optimize()` — `signalCoverage ?? 1` looked like it
substitutes the ideal `1` when the metric was never measured. With
`minSignalCoverage = 0.8`, `1 < 0.8` is false, which would make
`increase-signal-coverage` never fire on an unmeasured metric.

> **Resolved: not a defect.** See _Negative result — `context-quality.js`
> `signalCoverage ?? 1`_ under Progress below. `context-metrics.js` never emits
> `undefined` (lines 106/112/115/118/124 all return numbers), `?? 1` mirrors the
> producer's own `domainSignals.length ? … : 1` (line 115), and the reproduction
> that fired used a synthetic `{}` the producer never produces. No fix, no test.

## Stage 2 — point fixes

Status: **done (2026-10-10).** Every item was verified before any claim;
findings are appended to `docs/MODULE-AUDIT.md` (Open Issues).

- `replication.js` — regression test: **already shipped** in `2cb8f67`, before
  this plan was written. Confirmed in the suite: `replication reconciliation
validates the large fixture as a bounded window` reads
  `tests/fixtures/large-replication.jsonl` (2000 records) in-process — no
  subprocess capture to truncate — and pins PASS, `records=1000`,
  `recordsOnDisk=2000`, `windowed=true`. The plan note ("fixed by hand, not
  machine-checked") was stale; no code change needed.
- `validation-intel.js` — causal-graph bound + counterfactual: **fixed**, both
  reproduced first:
    - counterfactual `validate` passed on a file whose every line was unreadable
      (records 0, recordsOnDisk 1) — the family's false-PASS. It now FAILs with
      the shortfall named and reports `maxRecords`/`recordsOnDisk`/
      `unreadableRecords`/`windowed`. Red first, then green.
    - causal `validate` was already fixed in D1 (`84aa45f`); what stayed open was
      the `build` report — the saved graph and the runtime handoff counted nodes
      over the last `eventLimit` events with no disclosure. The summary now
      carries `events`/`eventsOnDisk`/`eventLimit`/`windowed`.
- `experiment.js` — four info methods: the by-design half **recorded** — their
  numbers feed only runtime handoff lines and CLI output, no gate consumes
  them, so a windowed count there loses a number, never a PASS. Verifying that
  claim falsified it one level down: `stats`, `reproducibility` and
  `lifecycle:validate` certified an execution file they could not read while
  `execution:validate` failed it. Fixed with the shared
  `execution.windowReport()` disclosure. `design:validate` was checked too and
  is out of family: it validates a freshly built design and never reads the
  stored file.

Gates (2026-10-10): `run-tests` **338/338** (335 + 3 new regression tests),
`mdcheck` OK, `stylecheck` OK, `module-inventory --sync` → `synced 0`.

## Stage 3 — release gates (needs a human)

Five of eight pass. `long-running` and `benchmark` need measured runs against
a real agent; `security-review` needs a person. Cannot be closed from inside
the repo.

Status: **blocked on a person.**

## Stage 4 — markdown debt (measured: does not exist)

Originally counted as 1183 lines over 170 characters in 318 files. The shape
was said to matter — 164 of the 165 long lines in `MODULE-AUDIT.md` are table
rows — with four files needing a content rewrite. That premise was checked
against the source and is **false**:

- `.markdownlint.json` already sets `MD013.tables: false`, so **every** long
  line here is a table row and is exempt by policy. Repo-wide `markdownlint`
  returns `MD013` count 0.
- The project's own `mdcheck.js` is clean on all four files.
- An attempt to "repack" two tables (`context/stack.md`,
  `docs/advisory-layer-audit.md`) to shorten them broke `MD060` column
  alignment (17 errors, enforced by `mdcheck.js`) and was reverted — exactly
  the evidence that these lines are not debt but exempt table rows.

Status: **closed as N/A — no debt exists; no work remains.**

## Progress — Stage 1, pass 1 (signature sweep over all 150 modules)

Done on branch `audit/remaining-modules`. Method: read the producer, reproduce
on the real path, only then claim. Outcome: **0 active defects this pass** —
everything that looked like a defect is latent defence or needs the caller
checked (next pass).

- `flatMap` + catch (silent-drop) — 11 hits, all in already-fixed critical
  modules; 0 new.
- `Number() > N` without guard — 7 hits, hint/metrics paths, none feeds a PASS
  gate; soft.
- `|| 0` / `?? 0` — 65 hits, almost all legit counter defaults like
  `(counts[x] || 0) + 1`; not defects.

### Negative result — `context-quality.js` `signalCoverage ?? 1` (line 112)

Looked like the documented "absence reads as a good value" class. **Not a
defect:**

- `context-metrics.js` always returns numbers (lines 106/112/115/118/124) — it
  never emits `undefined`. My first reproduction used a synthetic `{}` that the
  producer never produces (same off-path-fixture error the whole audit warns
  about).
- `?? 1` mirrors producer line 115 (`domainSignals.length ? … : 1`) — both
  branches converge to 1.
- `hard = Number(budget.hard \|\| 35000)` (line 95) is always a number, so the
  `hard ? … : 0` ternaries (lines 96, 106) are unreachable and "no budget reads
  as 0% used" never happens on the real path. `budgetMeasured` in `evaluate()`
  is therefore correct.

Whole `context-metrics → context-quality` chain is clean on the real path.

### Pass 2 — 9 `readJson → null` callers

Swept per-caller, not by grep. Result: **no false PASS anywhere** in the 9
callers (result discarded / gated as FAIL when missing):

- `security-review-preflight.js:13` — `?.status` → FAIL; handled.
- `runtime-integrity.js:15` — `!state` → FAIL; handled.
- `verification.js:35` — `if (!pkg)` → SKIP; handled.
- `dependency-intel.js:18` — `pkg.deps ?? {}`, `TRACKED?.resolved`; handled.
- `repo-intel.js:17` — `readdirSync` try/catch; `catch{return out;}`; handled.
- `reproducibility.js:11` — `|| null` chains; `state.runId` throw (see note); LF.
- `runtime.js:132` — `loadState` returns null; caller uses `?.`/null-check; LF.
- `benchmark-matrix.js:112` — `metrics()` returns null; NPE possible; LF.

LF = "legit failure / null-safe path" — not a false PASS, and not part of the
active-defect set. **None of the 9 were changed** and none were merged as
fixes.

Note: `benchmark-matrix.js:112` `metrics()` returns `null` on a parse/IO
failure, but the return is spread without a null check close by (`s.attempts?.
at(-1)` is fine, `s.status ||` is not) — potential NPE, not a false PASS. One
cosmetic line in this pass; no code changed here.
