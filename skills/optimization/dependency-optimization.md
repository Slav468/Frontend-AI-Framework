---
name: Dependency Optimization
description: Trim dependency weight and risk — swap fat libs for lean equivalents, import submodules, dedupe versions, drop unused — with install and bundle deltas recorded.
tags:
  - optimization
tier: extended
---

# Dependency Optimization

Dependencies are pre-made mistakes if unexamined. Audit the heaviest and
riskiest packages and fix them with measured swaps.

## When To Use

- Install/bundle weight creeping; duplicate libs for one job; CVE or
  unmaintained-package alerts.

## Method

1. **Rank by cost**: bundle size (bundle analyzer), install size
   (`npm ls` + package stats), and maintenance risk (last publish, issue
   backlog). Fix the top offenders, not everything.
2. **Import what you use**: `lodash` → `lodash-es` per-function or native
   equivalents; `date-fns` per-function; icon packs per-icon. Tree-shaking
   only works when the module graph allows it (ESM, side-effect-free).
3. **Replace, don't micro-tune, when the job is small**: `Intl.DateTimeFormat`
   over a date lib's locale pack; `crypto.randomUUID` over a uuid lib; CSS
   over a 40KB animation lib. Native-first (`rules/frontend/javascript.md`).
4. **Dedupe and align**: same lib at two versions costs double; `npm dedupe`
   / resolutions; align on one utility per job (one date lib, one fetch lib).
5. **Remove the unused**: `depcheck`/`knip` output is a candidate list —
   verify with grep before deleting; remove from package.json AND lockfile.
6. **Watch transitive and dev exposure**: `npm ls`/`depcheck` for phantom
   deps; confirm no `devDependencies` import leaks into the runtime bundle,
   and read the lockfile diff on every upgrade — a minor bump that grows
   the tree 3× is how supply chain creeps in.

## Checkpoints

- Each swap/remove has a recorded before/after (KB installed, KB shipped).
- No new duplicate-purpose libraries introduced.
- Runtime bundle free of devDependency and phantom-dependency imports.

## Done-when

- Deltas are measured and stated, and the app still passes its full check
  suite — a "faster" build with a broken runtime is a regression.
