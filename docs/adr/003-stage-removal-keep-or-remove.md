# ADR-003: Stage removal — keep-or-remove rule based on project-aware stage activity

## Status

`Accepted`

## Context

The runtime appends one line to `.faif/stage-activity.jsonl` on every run:
`{ runId, ts, stages: { <name>: true|false } }`, and `npm run runtime:stages`
(`scripts/stage-activity.js`) reports per-stage activation statistics. That was not
enough for the evidence-chain rule "keep or remove": a stage may be removed only
after it has never been active across **≥30 runs on ≥3 real projects**.

Previously this could not be checked: records did not carry a project, so runs of
different projects could not be told apart; there was no way to separate real
project runs from fixture and test runs; and every project kept its own file in
`.faif/`, so data never aggregated into a single picture.

## Decision

Records are now written in schema version 2 with `project` and `kind`
(implemented in `scripts/runtime.js` via `writeStageActivity`):

- `project`: `{ name, id }` where `name` is the basename of the project folder and
  `id` is the first 8 hex characters of sha256 of the **absolute** project path.
  Absolute paths are never written to the file.
- `kind`: `real` | `fixture` | `test`. `fixture` — the project lives inside
  `benchmarks/fixture` or `tests/fixtures`; `test` — inside `os.tmpdir()`;
  otherwise `real`. Tests and benchmarks run in temporary projects, so their
  records are `kind: test` and never land in a real project's file.

`scripts/stage-activity.js` accepts a repeatable `--from <path>` flag (without it
it reads the current project's file), merges records from all given files, drops
duplicates by `runId`, skips and counts malformed JSONL lines, and treats old
records without `project`/`kind` as `kind: unknown` (they are shown separately and
never count as real projects).

The report (`npm run runtime:stages`) prints: the number of runs, the number of
**different real projects** (distinct by `project.id`, `kind: real`), and the date
range; per stage: runs, active share, last activity date. By default only
`kind: real` is counted; `--include-fixtures` adds fixture and test runs; `--json`
produces machine-readable output. For each stage that was never active the report
prints:

- `candidate for removal review` — when runs ≥ 30 and real projects ≥ 3;
- `insufficient data (runs X/30, projects Y/3)` — otherwise.

The word "review" is deliberate: automation does not know whether some code still
reads the stage for its decisions, so removal always requires a manual check.
Stages are **not** removed automatically by this change; no scripts, configs, or
the "stage is idle" predicate from ADR-6a are altered, and handoff logic is
untouched.

Aggregation happens exclusively through `--from`: there is no central storage and
no new environment variables.

## Consequences

- Positive: the keep-or-remove rule is now checkable with `npm run runtime:stages`
  across several project exports; real projects are counted by identity, not by
  file.
- Negative: the verdict only flags candidates; the final keep/remove decision and
  the check "does any code still read this stage" remain manual.

## Alternatives Considered

| Option | Pros | Cons | Decision |
| ------ | ---- | ---- | -------- |
| A — keep all stages forever | No risk of accidental removal | Dead stages accumulate forever; the keep-or-remove rule is unimplementable | rejected |
| B — auto-remove stages at the threshold | Fully automated | Risky: automation cannot know whether code still reads the stage | rejected |
| C — threshold-based review report (this ADR) | Safe, explicit, manual gating | Removal still requires a separate change and human review | accepted |

## References

- `scripts/stage-activity.js` — implementation of the report; `npm run runtime:stages`
- `scripts/runtime.js` — `writeStageActivity` record writer (schema version 2, `project`, `kind`)
