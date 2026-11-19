---
title: Causal Evidence Graph + Validation Portfolio v2.15
status: active
---

# Causal Evidence Graph + Validation Portfolio v2.15

## Purpose

v2.15 connects evidence across the lifecycle `task → change → validation → regression → test → prevention` and selects a bounded validation portfolio from observed
project evidence.

## Evidence graph

The graph is intentionally epistemically conservative. Edge labels are:

- `observed` — directly recorded evidence;
- `associated` — evidence linked by project context but not causally established;
- `unresolved` — relationship exists but evidence is insufficient.

The graph is bounded by node, edge and event limits from `config/causal-evidence-v2.json`.

## Validation portfolio

The optimizer considers required validation, recurring regression profiles and adaptive recommendations. Required gates are immutable. If a candidate portfolio cannot
preserve a required gate, validation fails instead of silently weakening the portfolio.

## Commands

```bash
npm run causal:save -- --project=/path/to/project
npm run causal:validate -- --project=/path/to/project
npm run portfolio:build -- --project=/path/to/project --required=typecheck,test,build
npm run portfolio:validate -- --project=/path/to/project --required=typecheck,test,build
```

## Safety

Portfolio selection is advisory. It does not override risk, constraints, deterministic verification, or explicit project requirements. The graph does not infer causal
effects from observational evidence.
