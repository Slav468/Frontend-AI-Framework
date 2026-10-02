# Evidence Bundle and Execution Report v1

FAIF can project an existing runtime execution into two read-only artifacts:

- **Evidence bundle** — machine-readable JSON containing the run trace, integrity check, reproducibility snapshot, and artifact references.
- **Execution report** — concise Markdown report for human inspection.

Commands:

```bash
npm run evidence:bundle -- --project=./examples/crud --run-id=<run-id>
npm run report -- --project=./examples/crud --run-id=<run-id>
```

No agent is invoked by either command. The bundle references the canonical `.faif/runtime-state.json`, `.faif/runtime-events.jsonl`, and `.faif/runtime-integrity.json`
evidence.
