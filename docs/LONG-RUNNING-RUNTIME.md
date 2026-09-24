# Long-Running Runtime Harness

`npm run runtime:long-run` executes a deterministic long-running runtime fixture without a real coding agent.

It proves local runtime semantics only:

- a live owner remains authoritative beyond `lockStaleMs`;
- a concurrent contender receives `RUNTIME_BUSY`;
- the owner can remain in `IMPLEMENTING` longer than the stale threshold;
- completion releases the lock;
- terminal runtime integrity is produced.

This is **not** evidence of production-scale coding-agent performance. The real long-running gate still requires an actual host agent and production-like execution conditions.

Options:

```text
npm run runtime:long-run -- --duration-ms=10000 --stale-ms=500
```
