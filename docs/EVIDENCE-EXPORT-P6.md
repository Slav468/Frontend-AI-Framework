# Evidence Export P6

`evidence:export` creates a read-only audit manifest for one runtime run.

```bash
npm run evidence:export -- --project=./examples/crud --run-id=<run-id>
```

The export combines:

- event-schema validation;
- runtime integrity status;
- reproducibility manifest;
- unified trace;
- SHA-256 metadata for canonical evidence artifacts.

Policy:

- never reruns an agent;
- never mutates source code;
- does not include source code;
- does not include secrets;
- fails closed when event schema or runtime integrity is invalid.
