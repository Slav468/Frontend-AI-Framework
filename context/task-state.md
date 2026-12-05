# Task State — Outcome

## Goal

Stage 1 of the improvement plan that followed the 2026-12-05 audit: every test
under a gate, no hand-copied fact left to drift, the repository running its
own current version, CI matching the product, and a verifiable production
gate policy.

## Done

- v1.11.0 released (tag `v1.11.0`, 2026-12-04); working tree clean on `main`.

## Next

- P1.2 / P1.2b of [docs/IMPROVEMENT-PLAN.md](../docs/IMPROVEMENT-PLAN.md):
  real baseline-vs-FAIF runs on two hosts, on tasks hard enough to separate
  the workflows.

## Decisions

- The version is restated in seven documents only, listed once in
  `scripts/shared/version-sources.js`; `npm run health` fails on any other
  number in them.
- Benchmark runs that call a real agent are launched only on an explicit
  request that names the agent, the run count and the budget.

## Open questions

- needs human: origin and licence of the ten skills listed under "Origin not
  identified" in `THIRD_PARTY_NOTICES.md`.
