# P7 Reproducibility Hardening

P7 makes reproducibility evidence comparable and auditable without re-running an agent.

## Run comparison

Compare two reproducibility manifests:

```bash
npm run repro:compare -- --left=./run-a/repro.json --right=./run-b/repro.json
```

The comparison reports drift in:

- source / repository state;
- environment;
- runtime configuration;
- agent registry and host-command state;
- referenced configuration files;
- routed context and context feedback;
- task metadata;
- runtime state metadata.

A non-zero comparison result means the snapshots are not identical. It does **not** mean that one run caused or explains the other.

## Full reproducibility audit

```bash
npm run repro:audit -- --manifest=./.faif/reproducibility-<run-id>.json
```

The audit checks:

- required manifest fields;
- schema version;
- deterministic flag;
- snapshot SHA-256;
- runtime/config evidence;
- environment completeness;
- configuration-file fingerprints;
- state schema evidence.

The audit is read-only and never executes an external coding agent.

## Drift semantics

`drift` is an evidence difference, not a causal conclusion. For example, a different Node.js version is recorded as environment drift; FAIF does not infer that the
version caused a different task outcome.

## Reproducibility boundary

A manifest can establish that relevant evidence was captured consistently. It cannot prove that an external agent would produce the same source changes unless the host
provides actual execution evidence, stable inputs, and an independently repeatable environment.
