# Legacy Changelog (v2.x)

## v2.5 — Runtime Platform Layer

- Added `scripts/adapter-runtime.js` for native FAIF bootstraps across Cline, Cursor,
  Codex, Claude Code and Gemini CLI.
- Installer now deploys the runtime execution subset alongside adapter layers.
- Existing host instruction files are preserved unless `FAIF_RUNTIME_FORCE=1` is set.
- Added the canonical v2.5 migration section to `docs/FAIF-V2-CHANGES.md`.

## v2.6 — Agent Execution Layer

- Added stable `scripts/agent-executor.js` contract with `prepare`, `verify`, `judge`, `rework`, and `run` commands.
- Added durable execution artifacts under `.faif/execution/`.
- Added `docs/AGENT-EXECUTION-V2.md`.
- Updated adapter bootstrap and installer to expose the execution contract.
- Preserved the v1 knowledge catalog and all previous v2 runtime layers.

## v2.8 — Convention Miner + Dependency Intelligence

- Added deterministic project convention mining.
- Added dependency/version intelligence with conservative lockfile evidence.
- Integrated both engines into Repository Intelligence, Context Engine and Runtime handoff.
- Added v2.8 configuration, tests and migration documentation.
- Preserved the v1 knowledge catalog and the v2.6 execution contract.

## v2.9 — Constraint Engine + Self-Review

- Added deterministic `scripts/constraints.js` to turn high-confidence convention evidence, dependency
  compatibility, risk and impact into bounded implementation constraints.
- Added deterministic `scripts/self-review.js` for post-implementation scope, protected-path, constraint,
  risk/impact and verification-evidence review.
- Integrated constraints into runtime handoff and self-review into the runtime completion gate.
- Extended the Verification Judge input with implementation constraints and self-review evidence.
- Updated installer runtime payloads with v2.9 scripts and configs.
- Preserved the v1 knowledge catalog and v2.6 execution contract.

## v2.10 — Decision + Regression Learning Loop

- Added bounded learning candidates from Verification + Self-Review evidence.
- Added explicit approval for decision/constraint promotion and project Memory capture.

## v2.11 — Regression Registry + Decision Reconciliation

- Added recurring regression registry and targeted validation profiles.
- Added decision/constraint conflict detection.
- Added explicit reconciliation of active project decisions into indexed Accepted ADRs.
- Added runtime/installer integration and deterministic validation tests.

## v2.12 — Adaptive Validation + Evidence Quality

- Added adaptive validation history and bounded profile recommendations.
- Added evidence-quality scoring for deterministic verification, self-review and optional judge evidence.
- Integrated adaptive recommendations and evidence quality into runtime handoff/state.
- Added installer support and validation tests.

## v2.14 — Validation Outcome Attribution + Test Effectiveness

- Added explicit fingerprinted validation outcome attribution.
- Added observed regression-test effectiveness reporting.

## v2.15 — Causal Evidence Graph + Validation Portfolio Optimization

- Added bounded task-to-prevention evidence graph.
- Added advisory validation portfolio optimization that preserves required gates.
- Integrated both into runtime and installer payloads.

## v2.16 — Evidence Provenance + Counterfactual Validation Experiments

- Added evidence provenance records with explicit source and claim levels.
- Added counterfactual validation experiment records with matched-variant comparison.
- Integrated provenance summaries into runtime state/handoff.
- Preserved deterministic verification and immutable required validation gates.
- Added `provenance:*` and `counterfactual:*` CLI entrypoints.

## v2.21 — Replication Queue + Evidence Retention

- Added a bounded advisory replication queue derived from lifecycle scheduling.
- Added explicit evidence retention states and approval-gated archival recommendations.
- Protected recent execution evidence from archival recommendations.
- Integrated queue and retention summaries into runtime handoff/state and installer payloads.
- Preserved host ownership of execution, deterministic validation, and the no-causality policy.

## v2.23 — Worker Result Reconciliation + Archive Integrity

- Added host-owned worker-result reconciliation against issued replication contracts.
- Required refreshed repository, environment, command and input fingerprints for replicated results.
- Added read-only archive integrity checks for approvals, execution references and conflicting index entries.
- Preserved the no-causality and host-execution ownership policies.
