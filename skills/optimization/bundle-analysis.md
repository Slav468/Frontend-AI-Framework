---
name: Bundle Analysis
description: Diagnose what the JS bundle actually contains and why — before cutting anything, measure; after cutting, re-measure.
tier: core
tags:
    - optimization
---

# Bundle Analysis

"Bundle is slow" is not a task. This skill turns the bundle into numbers:
which dependency, which module, why it's there.

## When To Use

- First-load JS budget exceeded, or TBT/LCP implicated in JS execution.
- Before/after any dependency change with bundle impact.

## Method

1. **Measure with a real tool**: `@next/bundle-analyzer` or
   `rollup-plugin-visualizer` on a production build (dev builds lie — no
   minification, different tree-shaking). Save the treemap; compare against
   the previous one, not against feelings.
2. **Classify the biggest chunks**: (a) app code, (b) known necessary libs
   (framework runtime), (c) fat dependencies, (d) accidental imports.
   Only (c) and (d) are findings.
3. **Hunt accidental imports**: the classic offenders — the whole icon pack
   imported for 5 icons, `lodash` instead of `lodash-es`/specific modules,
   `moment` (+locales), a server lib reaching the client via a shared file,
   `devDependencies`-only code in the prod path.
4. **Check duplicates**: same lib at two versions (dedupe via lockfile/
   resolutions), two libs solving one problem.
5. **Re-measure after each change** and record the delta. An optimization
   without a before/after number didn't happen (`rules/frontend/performance.md`).
6. **Make the budget executable**: encode the target (first-load JS KB or
   treemap delta) as a CI budget that fails the build — a budget that lives
   only in a wiki regresses silently with the next feature PR.

## Checkpoints

- Analysis on production build; before/after numbers recorded.
- Each removed/updated dependency justified with size delta.
- Budget enforced by a check, not by goodwill.

## Done-when

- The report states top chunks with responsibility classification, fixes
  applied where cheap, and the measured first-load JS delta is stated.
