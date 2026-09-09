# FAIF v2.18 — Experiment Execution Evidence + Statistical Outcome Analysis

## Purpose

v2.18 closes the boundary between an experiment design and recorded execution evidence. FAIF stores host-executed observations with reproducibility fields and provides bounded descriptive statistics for binary validation outcomes.

## Added

- `config/experiment-execution-v2.json` — execution evidence contract.
- `config/statistical-outcome-v2.json` — bounded statistical analysis policy.
- `scripts/experiment-execution.js` — records and validates host execution evidence.
- `scripts/statistical-outcome-analysis.js` — descriptive outcome rates and Wilson 95% intervals.

## Execution evidence

Each execution record requires:

- experiment ID;
- task identity;
- variant;
- outcome (`PASS`, `FAIL`, `INCONCLUSIVE`);
- host run ID;
- repository-state hash.

Optional design/source IDs preserve traceability to v2.16/v2.17 evidence.

FAIF records evidence; the host agent remains responsible for actually executing the experiment.

## Statistical analysis

For each experiment and variant FAIF reports:

- observed binary sample size;
- PASS count;
- FAIL count;
- INCONCLUSIVE count;
- PASS rate;
- Wilson 95% confidence interval;
- whether the configured minimum observation threshold is satisfied.

When two variants exist, FAIF reports the descriptive difference in PASS rates. This is explicitly **not** a treatment effect or causal estimate.

INCONCLUSIVE observations are excluded from the binary denominator but remain visible in the evidence record.

## Safety boundaries

- No automatic experiment execution.
- No automatic randomization.
- No source-code mutation.
- No causal inference from observed differences.
- No automatic validation-policy changes.
- Required validation gates remain authoritative.
- Small samples are marked insufficient rather than promoted to strong evidence.

## Runtime integration

Runtime state and handoff expose execution-evidence and statistical summaries. These are informational evidence layers and do not override deterministic verification, risk, constraints or required validation gates.

## Commands

```bash
npm run experiment:execute -- --project=/path/to/project --experiment-id=e1 --task="Validate dropdown" --variant=A --outcome=PASS --run-id=run-1 --repo-state=abc123
npm run experiment:execution:summary -- --project=/path/to/project
npm run experiment:execution:validate -- --project=/path/to/project
npm run stats:outcomes -- --project=/path/to/project
npm run stats:outcomes:validate -- --project=/path/to/project
```

## Migration boundary

v2.18 records execution evidence and computes bounded descriptive statistics. It does not perform causal identification, automated randomized execution, hypothesis testing for deployment decisions, or policy promotion. The next boundary should focus on **reproducibility reconciliation and experiment quality gates** rather than stronger causal claims from weak observational data.
