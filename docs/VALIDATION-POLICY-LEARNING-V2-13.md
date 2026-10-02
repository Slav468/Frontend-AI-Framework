# Validation Policy Learning + Regression Test Synthesis Evidence v2.13

## Purpose

v2.13 turns accepted project decisions and recurring regression evidence into explicit,
explainable validation policy candidates and bounded regression-test specifications.

## Validation Policy Learning

`scripts/validation-policy-learning.js` reads active high-confidence project decisions and
recurring regression registry findings. It produces explicit profile sets with source evidence.
The output is advisory: required validation from risk/constraints is never weakened or removed.

```bash
npm run validation-policy:build -- --project=/path/to/project
npm run validation-policy:save -- --project=/path/to/project
npm run validation-policy:validate -- --project=/path/to/project
```

Policies are grouped by equivalent profile sets to avoid duplicate policy noise. A decision must
be active and high-confidence before it can contribute to learned policy. Recurring regression
findings require the configured recurrence threshold.

## Regression Test Synthesis Evidence

`scripts/regression.js` provides the test-synthesis subcommands; the former `scripts/regression-test-synthesis.js` module is now exposed as
`./regression.regressionTestSynthesis`.
`Given → When → Then`, affected profiles, recurrence count, and evidence metadata.
It deliberately does **not** create or modify source tests and reports `testsActuallyAdded: 0`.
A human or host coding agent must implement the test and subsequently provide verification evidence.

```bash
npm run test-synthesis:build -- --project=/path/to/project
npm run test-synthesis:save -- --project=/path/to/project
npm run test-synthesis:validate -- --project=/path/to/project
```

## False-positive / false-negative boundary

Validation observations may be classified as `PASS`, `CAUGHT`, or `MISSED` by the existing adaptive
engine. v2.13 treats these as observational evidence, not proof of causal coverage. A future
implementation can add explicit `FALSE_POSITIVE` / `FALSE_NEGATIVE` labels after a human-confirmed
outcome without changing the current policy contract.

## Safety

- learned policies never override risk-required validation;
- accepted decisions are project-scoped, never global rules;
- recurring evidence is required before regression-driven policy generation;
- test synthesis creates specifications only, never source-code tests;
- no engine claims a regression test was added unless an external implementation step proves it;
- all outputs remain bounded and explainable.

## Next migration boundary

The next boundary is **Validation Outcome Attribution + Test Effectiveness**: explicitly record
false-positive/false-negative outcomes, link synthesized candidates to implemented tests, and
measure whether a test subsequently prevents recurrence.
