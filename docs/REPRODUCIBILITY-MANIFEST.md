# Reproducibility Manifest v1

FAIF records a read-only reproducibility snapshot for a runtime run without executing or re-executing an agent.

## Contents

- runtime configuration and hash;
- Node/platform environment;
- Git HEAD and working-tree status when Git is available;
- agent registry and whether a host agent command is configured;
- benchmark manifest references;
- routed context and task snapshot;
- runtime state schema/status;
- deterministic snapshot hash.

Generate it with:

```bash
npm run repro -- --project=./examples/crud --run-id=<run-id>
```

The manifest is written under `.faif/reproducibility-<run-id>.json` by default.

The manifest is descriptive evidence. It does not claim that an external agent was installed, executed, or reproduced unless the host environment provides corresponding
evidence.
