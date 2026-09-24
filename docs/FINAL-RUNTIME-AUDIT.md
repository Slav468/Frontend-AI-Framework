# Final Runtime Audit

The final runtime audit is a deterministic local gate for the FAIF runtime. It does **not** claim real-agent, production-scale, benchmark, or human-review evidence.

Run:

```bash
npm run runtime:final-audit
```

The audit covers the local regression suite, security audit, architecture audit, hardening audit, integration suite, resource limits, reproducibility audit, agent-readiness dry-run, and the live-lock safety invariant.

## Concurrency semantics

A live runtime owner is authoritative. A lock held by a demonstrably live process is **not** considered stale merely because its age exceeds `lockStaleMs`. This prevents a legitimate long-running execution from being stolen by another runtime process while the host is blocked in a long-running command.

A lock whose owner process is no longer alive remains recoverable. Invalid lock metadata remains recoverable only after the configured stale threshold.

This local audit deliberately leaves these external gates unresolved:

- real coding-agent execution;
- production-scale long-running execution;
- 30-run real benchmark;
- human security review;
- final release readiness.
