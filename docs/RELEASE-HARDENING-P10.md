# P10 — Final Hardening & Release

P10 freezes the runtime around explicit resource limits, static security checks,
canonical integration gates, and a release-readiness audit.

## Resource limits

`config/resource-limits-v1.json` defines bounded task/path sizes, agent timeout,
rework attempts, verification file budget, command length, and durable evidence
size limits. Runtime rejects requests that exceed the policy before execution.

## Security audit

`scripts/security-audit.js` is a conservative offline scanner for committed text
artifacts. It checks for private-key material, common AWS access-key patterns and
literal secret assignments. It does not transmit data and does not mutate files.
Findings require human review; the scanner is not a substitute for dependency,
OS, container or deployment security review.

## Integration gate

`npm run integration` runs the canonical regression suite and fast repository
validation. A release candidate must pass both gates.

## Hardening audit

`npm run hardening:audit` runs the security, resource-limit and integration gates
and returns a single deterministic PASS/FAIL result.

## Real-agent boundary

P10 does not fabricate a real coding-agent integration. Real-agent E2E,
30-run benchmark execution, token/duration measurements and baseline-vs-FAIF
comparison remain blocked until a real host agent CLI is explicitly configured.

## Architecture and scale checks

`npm run architecture:audit` verifies the required runtime/evidence boundaries and
P9 documentation surfaces. `npm run large-repo:smoke` exercises repository
intelligence against a synthetic 1,000-file repository. These are smoke gates,
not substitutes for production-scale load testing.

## Release readiness gate

`npm run release:readiness` aggregates deterministic local gates and explicitly reports external prerequisites as `BLOCKED` rather than treating them as passed. In particular, real-agent execution, the 30-run benchmark, long-running real-agent integration, and human security review cannot be simulated by FAIF.

### Release-readiness semantics

`release:readiness` is deliberately non-simulating: local gates are reported as `AVAILABLE` until their commands are independently executed, while external-agent and human-review prerequisites are `BLOCKED`. This prevents a release report from fabricating PASS evidence.
