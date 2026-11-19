# FAIF Release Guide

## 1. Clean verification

Run the full local checks from a clean working tree:

```bash
npm test
npm run validate:fast
npm run manifest
```

Record the exact test and validator counts in the release notes.

## 2. Evidence contract

Verify:

```bash
node scripts/unified-trace.js
npm run runtime:integrity
npm run diagnostics
```

Schema, integrity and diagnostics failures must be resolved before release.

## 3. Reproducibility

Audit a representative terminal run and compare at least two manifests:

```bash
node scripts/reproducibility-audit.js -- --manifest=.faif/reproducibility-<run-id>.json
node scripts/reproducibility-compare.js -- --left=<run-a> --right=<run-b>
```

Document material drift; do not infer causality without independent evidence.

## 4. Real-agent validation

If a real host coding agent is available, run the adapter smoke test and benchmark matrix with the actual provider command. Record provider/version, duration,
verification results, rework count and failures. Never label synthetic or unavailable-agent runs as real-agent results.

## 5. Security review

Review:

- command injection boundaries in host-agent adapters;
- secret handling and environment inheritance;
- path traversal in project/output arguments;
- evidence export exclusion of source code and secrets;
- lock ownership and stale-lock recovery;
- unsafe shell interpolation in host commands.

## 6. Packaging

Create the release archive only after tests and validators pass. Verify the archive with `unzip -tq` and calculate SHA-256.

## 7. Release candidate

A release candidate should include:

- source archive;
- SHA-256;
- test count;
- validator count;
- changelog;
- architecture reference;
- extension API;
- E2E example;
- troubleshooting guide;
- release guide;
- explicit list of remaining real-agent/integration limitations.
