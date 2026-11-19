# Advisory-layer audit (C1)

Scope: the 25 advisory-cohort modules added across v2.12–v2.23
(provenance / experiment / replication / evidence / validation-intel),
measured as of commit `9f085d9` for
[IMPROVEMENT-PLAN.md](../IMPROVEMENT-PLAN.md) task C1.

Method: a throwaway script parsed `package.json` (npm entries per file),
scanned every `scripts/**/*.js` for `require()` edges, checked which modules
the test suite requires directly, and counted `.faif` references. The numbers
below are reproducible with the same scan.

## Inventory (25 modules, 71 npm entries)

| Script                           | Lines | npm entries | In tests | Required by                                           |
| -------------------------------- | ----- | ----------- | -------- | ----------------------------------------------------- |
| `validation-outcome-attribution` | 12    | 3           | yes      | runtime, test-effectiveness                           |
| `test-effectiveness`             | 7     | 2           | yes      | runtime                                               |
| `causal-evidence-graph`          | 46    | 3           | yes      | runtime                                               |
| `validation-portfolio`           | 40    | 2           | yes      | experiment-design, runtime                            |
| `evidence-provenance`            | 21    | 3           | yes      | provenance-reconciliation, runtime                    |
| `counterfactual-validation`      | 15    | 3           | yes      | provenance-reconciliation, runtime                    |
| `experiment-design`              | 17    | 3           | yes      | runtime                                               |
| `provenance-reconciliation`      | 14    | 2           | yes      | evidence-quality-gates, runtime                       |
| `experiment-execution`           | 15    | 3           | yes      | 7 modules + runtime                                   |
| `statistical-outcome-analysis`   | 14    | 2           | yes      | evidence-quality-gates, runtime                       |
| `experiment-reproducibility`     | 14    | 2           | yes      | evidence-quality-gates, experiment-lifecycle, runtime |
| `evidence-quality-gates`         | 14    | 2           | yes      | runtime                                               |
| `experiment-lifecycle`           | 19    | 4           | yes      | replication-queue                                     |
| `replication-queue`              | 13    | 3           | yes      | replication-worker, runtime                           |
| `evidence-retention`             | 16    | 5           | yes      | runtime                                               |
| `replication-worker`             | 13    | 2           | yes      | runtime, worker-result-reconciliation                 |
| `evidence-archive-index`         | 14    | 3           | yes      | runtime                                               |
| `archive-integrity`              | 11    | 2           | yes      | runtime                                               |
| `worker-result-reconciliation`   | 18    | 4           | yes      | runtime                                               |
| `adaptive-validation`            | 58    | 3           | yes      | runtime, validation-portfolio                         |
| `validation-policy-learning`     | 38    | 3           | yes      | runtime                                               |
| `regression-registry`            | 208   | 5           | yes      | 4 modules + runtime                                   |
| `regression-test-synthesis`      | 13    | 3           | yes      | runtime                                               |
| `learning-loop`                  | 105   | 3           | yes      | runtime                                               |
| `evidence-quality`               | 41    | 1           | yes      | runtime                                               |

Totals: 796 lines across 25 files (average 32); 71 of the repository's 130
npm scripts (55%) point at these files; 30+ test titles and 25 direct test
`require()`s cover them.

## Findings

1. **No deletion candidates.** Every module is required by `runtime.js` or by
   a peer module, every module has direct fixture coverage in the test suite,
   and nothing is an orphan. Removing files would break the runtime summary,
   the tests, or an inter-module chain — the "one-off scripts" label does not
   survive contact with the require graph.
2. **The npm surface is the real cost.** 71 hand-maintained npm entries for 25
   modules of ~32 lines each is a 1:3 ratio of configuration to code. Most
   files differ only in which subcommand names their `main()` accepts.
3. **The cohort is one interconnected subsystem,** not 25 independent tools:
   `experiment-execution` has 7 module dependents, `regression-registry` 4,
   and provenance flows through
   `evidence-provenance → counterfactual-validation → provenance-reconciliation
   → evidence-quality-gates`.

4. **Historical docs keep old command names.** `USAGE.md` / `USAGE.en.md`
   document the current surface and must track it; the 12 `docs/*-V2-*.md`
   notes are release records (like CHANGELOG entries) — they stay as history.

## Proposal — five dispatchers with subcommands

| New module                    | Absorbs                                                                                                         | npm before | npm after |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------- | --------- |
| `scripts/experiment.js`       | design, execution, reproducibility, lifecycle, statistical outcomes                                             | 14         | 1         |
| `scripts/evidence.js`         | provenance, counterfactual, reconciliation, quality gates, quality, retention, archive index, archive integrity | 21         | 1         |
| `scripts/replication.js`      | queue, worker, result reconciliation                                                                            | 9          | 1         |
| `scripts/validation-intel.js` | attribution, test effectiveness, causal graph, portfolio, adaptive validation, policy learning                  | 16         | 1         |
| `scripts/regression.js`       | regression registry, test synthesis, learning loop                                                              | 11         | 1         |

71 → 5 npm entries (−66; the plan targeted −40), repository total 130 → ~64.
Each dispatcher keeps the old semantics verbatim:
`npm run evidence -- retention:save --project=X` replaces
`npm run evidence:retention:save --project=X` (same args, same output, same
exit codes). Named exports stay intact — `runtime.js` and the tests call
functions, not the CLI — so consumers only change import paths.

## Migration plan (one commit per group)

1. **Merge:** create the dispatcher with the original modules' exported
   functions side by side, plus a CLI router (`argv[2]` → old `main()`).
2. **Rewire:** intra-cohort `require()`s become local calls; `runtime.js`
   (~20 requires) and `scripts/test/run-tests.js` (25 direct requires) switch
   to the new paths; `USAGE.md` / `USAGE.en.md` command blocks are updated
   together (RU/EN heading parity is gated, wording inside blocks is free).
3. **Collapse:** delete the absorbed files and npm entries, run
   `npm run manifest`, then the full gate (`validate` / `health` / `test`) —
   the suite must stay at 158 passing tests with zero behavior changes.

## Risks and mitigations

- **Test blast radius** (25 direct requires): purely mechanical rewiring,
  guarded by the same suite that exercises every module.
- **Behavior drift:** no logic rewrites in this task — code moves as-is,
  `git diff` is the proof; any accidental change shows up in the fixtures.
- **Hidden consumers:** `grep` for old npm names is part of each step; after
  the last group, the old names must return zero hits outside CHANGELOG and
  the V2 release notes.
- **Rollback:** each group is an independent commit; reverting one group
  restores its files and npm entries without touching the others.
