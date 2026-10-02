# FAIF v2.19 — Experiment Reproducibility + Evidence Quality Gates

## Purpose

v2.19 makes experiment evidence auditable for replication and introduces a bounded quality-gate layer. It checks whether repeated observations share the task, repository
state and command identity required by the configured replication contract. It also combines provenance, reproducibility and sample sufficiency into an advisory
evidence-quality status.

## Added

- `config/reproducibility-v2.json` — replication identity contract.
- `config/evidence-quality-gates-v2.json` — evidence gate policy.
- `scripts/experiment-reproducibility.js` — reconciles execution records into replication groups.
- `scripts/evidence-quality-gates.js` — combines provenance, reproducibility and outcome sufficiency.

## Reproducibility contract

A replication record requires the existing v2.18 execution identity plus:

- `environmentId`;
- `commandFingerprint`;
- `inputFingerprint`.

Within a replication group FAIF checks, by default:

- experiment ID and variant grouping;
- identical task identity;
- identical repository-state hash;
- identical command fingerprint;
- distinct host run IDs may represent separate observations.

A mismatch is reported as a reproducibility failure. FAIF does not silently normalize or repair mismatched evidence.

## Evidence quality gates

The quality layer reports:

- provenance status;
- reproducibility status;
- binary sample sufficiency;
- unresolved evidence count;
- overall `PASS`, `WARN` or `FAIL` status.

The gate is **advisory-only**. It cannot remove mandatory validation gates, change project policy, edit source code, or promote an experimental result automatically.

## Safety boundaries

- Reproducibility is not causality.
- Environment identity is evidence, not proof that two hosts are behaviorally identical.
- Matching repository state and command fingerprints do not establish treatment effects.
- Small samples remain `WARN` rather than being treated as strong evidence.
- `INCONCLUSIVE` observations remain visible and are excluded from binary success-rate denominators.
- Unresolved provenance is never repaired by inference.

## Commands

```bash
npm run experiment:reproducibility -- --project=/path/to/project
npm run experiment:reproducibility:validate -- --project=/path/to/project
npm run evidence:gates -- --project=/path/to/project
npm run evidence:gates:validate -- --project=/path/to/project
```

## Runtime integration

The runtime now carries:

- reproducibility group summary;
- evidence-quality gate status;
- advisory promotion status.

These values are written to runtime state and the implementation handoff but do not become source-code or policy mutations.

## Migration boundary

v2.19 verifies the identity of repeated experiment evidence and applies bounded evidence-quality gates. It does not automatically execute replications, establish causal
effects, perform statistical hypothesis testing for release decisions, or promote experimental findings into project policy. The next boundary should focus on
**replication scheduling and evidence lifecycle management**, while keeping execution host-owned and policy changes explicit.
