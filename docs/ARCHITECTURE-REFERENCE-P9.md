# FAIF Architecture Reference

## Purpose

FAIF is a host-owned orchestration framework for frontend coding-agent workflows. Its canonical execution path is:

`Task → Context → Router → Agent → Verification → Rework → Final Verification`

FAIF owns routing, context construction, verification, evidence, reproducibility and policy decisions. A host-owned adapter owns the actual source-code implementation.

## Runtime boundaries

| Layer          | Responsibility                                      |     Mutates source? |
| -------------- | --------------------------------------------------- | ------------------: |
| Task           | Defines requested work                              |                  No |
| Context        | Builds bounded task context                         |                  No |
| Router         | Selects deterministic route/triggers/persona/skills |                  No |
| Agent adapter  | Executes host coding-agent command                  | **Yes, host-owned** |
| Verification   | Runs deterministic quality/acceptance checks        |                  No |
| Rework planner | Produces remediation actions                        |                  No |
| Rework agent   | Applies remediation through host adapter            | **Yes, host-owned** |
| Evidence       | Persists runtime facts and hashes                   |                  No |
| Diagnostics    | Aggregates health findings                          |                  No |

## Evidence model

Every runtime has a `runId`. Events, runtime state, trace, reproducibility manifest and derived exports use that identifier to correlate one execution. Event records are
schema-validated before persistence. Terminal evidence is protected by a SHA-256 integrity manifest.

## Determinism

Deterministic behavior applies to routing, agent selection, verification policy, diagnostics, reproducibility comparison and evidence projection. Timestamps, process
identifiers and cryptographic random event IDs are evidence metadata, not routing inputs.

## Failure ownership

FAIF does not fabricate an unavailable agent. If no eligible host agent is configured, routing records the condition as evidence and the runtime fails closed rather than
pretending implementation occurred.

## Recovery

Runtime state distinguishes recoverable execution states from terminal states. Locks prevent concurrent mutation of one project runtime. Resume preserves the original
`runId`; terminal idempotency prevents accidental re-execution unless explicitly forced.

## Extension points

Providers integrate through the host-agent adapter contract. Additional diagnostics, evidence projections and policies should preserve the versioned schemas and remain
read-only unless explicitly documented as an execution boundary.
