# Testing Strategy

> How to test the Frontend AI Framework itself — the tools, scripts, and
> content-validation layer that agents use to build frontend projects.

## Why a Testing Strategy

The framework consists of three layers:

- **Scripts** — Node.js utilities (validators, generators, installers)
- **Content** — Markdown files: skills, workflows, rules, triggers
- **Templates** — Code patterns and snippets

Each layer requires its own testing approach. This document defines the
strategy so that every contribution follows the same quality bar.

---

## Testing Pyramid

```txt
                    ┌─────────────────────┐
                    │   Contract Tests    │  ← adapters/ (low-volume)
                    │   (adapter contracts)│
                    ├─────────────────────┤
                    │      E2E Tests      │  ← examples/ integration
                    │ (real agent flow)   │
                    ├─────────────────────┤
                    │  Integration Tests  │  ← scripts/test/run-tests.js
                    │ (validators + repo) │
                    ├─────────────────────┤
                    │     Unit Tests      │  ← inline assert in scripts
                    │  (utility functions) │
                    └─────────────────────┘
```

### Unit — scripts/

Purpose: verify individual functions behave correctly in isolation.

Scripts that contain reusable logic (e.g. `detect-context.js`,
`install-agent.js`) include inline assertions. No external test runner
required.

```js
// Minimal inline assertion pattern
const result = computeSomething(input);
if (result !== expected) {
  console.error(`FAIL: expected ${expected}, got ${result}`);
  process.exit(1);
}
```

When a script grows beyond ~50 lines of logic, extract the core into a
separate module and add a `scripts/test/` fixture test.

### Integration — `scripts/test/run-tests.js`

Purpose: verify scripts work against the real repository content and
against controlled fixtures.

All tests run via Node.js built-in test runner (`node:test`).

| Category        | What it tests                                                    |
| --------------- | ---------------------------------------------------------------- |
| **Posix**       | Every `.js` file in `scripts/` parses cleanly (`node --check`)   |
| **Posix**       | Every validator passes on the repo (`npm run validate:fast`)     |
| **Posix**       | `count.js`, `coverage.js`, `refscheck.js` exit 0 on repo         |
| **Negative**    | Each validator exits 1 on a known-bad fixture                    |
| **Fixture**     | Each script works correctly against a controlled temp directory  |
| **Integration** | `install-agent` + `doctor` round-trip on a fake copy             |
| **Release**     | `release.js` stamps changelog, bumps version, handles edge cases |

Run all tests:

```bash
npm test
```

Run a single test file:

```bash
node scripts/test/run-tests.js
```

### E2E — `examples/`

Purpose: verify the framework works end-to-end in a simulated project.

The `examples/` directory contains a minimal project that exercises the
full agent flow:

- `examples/run-ci.js` — runs the project through the framework
- TypeScript types are checked: `npm run type-check:examples`
- No real AI calls are made; patterns are verified statically

### Contract — `adapters/`

Purpose: verify each adapter's include set resolves correctly against the
trigger system.

Every adapter (Cline, Claude Code, Cursor, Codex, Gemini) must:

1. Include at least one trigger
2. Resolve all skill references without orphans
3. Respect the token budget of every included trigger

Validate an adapter:

```bash
node scripts/coverage.js --adapter cline
```

---

## What to Test

### Scripts must have

| Script              | Required test                                            |
| ------------------- | -------------------------------------------------------- |
| `validate-*.js`     | Negative fixture (known-bad input → exit 1)              |
| `install-agent.js`  | Fixture install + `doctor` round-trip                    |
| `doctor.js`         | Missing stamp → exit 1                                   |
| `release.js`        | Changelog stamp, version bump, no-git notice, edge cases |
| `build-coverage.js` | HTML output, skill count, trigger count                  |
| `detect-context.js` | Stack detection from fixture `package.json`              |
| `adr.js`            | File creation, numbering, naming                         |

### Content must have

| Layer        | Required check                                       |
| ------------ | ---------------------------------------------------- |
| `skills/`    | Linked from at least one trigger (no orphans)        |
| `workflows/` | Linked from at least one trigger                     |
| `standards/` | Linked from at least one trigger                     |
| `rules/`     | Referenced from at least one skill or standard       |
| `triggers/`  | Valid YAML, all required fields present              |
| All `.md`    | Passes markdownlint, `fmcheck`, `simcheck`, `linkcheck` |

### Never test

- The generated output of a skill or workflow (content correctness is the
  agent's responsibility)
- AI model responses or completions
- Performance of the agent runtime itself

---

## CI/CD Integration

All tests run on every push via GitHub Actions (`validate.yml`).

The pipeline runs in this order:

```yaml
- name: Validate content
  run: npm run validate

- name: Run tests
  run: npm test

- name: Type-check examples
  run: npm run type-check:examples

- name: Check coverage
  run: npm run coverage:check
```

A failing step blocks the PR from merging.

---

## Pre-commit Hooks

Husky runs a lightweight check before every commit:

```bash
npm run validate:fast
```

This runs only the parallel validators (markdownlint, fmcheck, yamlcheck,
simcheck, linkcheck) to catch content issues before they reach CI.

For a full check before committing:

```bash
npm test
```

---

## Coverage Goals

| Layer                          | Current | Target    |
| ------------------------------ | ------- | --------- |
| Scripts (unit + integration)   | ~90%    | 100%      |
| Validators (negative fixtures) | ~80%    | 100%      |
| Content (orphan detection)     | 100%    | 100%      |
| Adapters (contract)            | manual  | automated |

---

## Debugging Failed Tests

### "validator exits 0 but should exit 1"

The fixture was not written correctly. Check that the fixture file
actually contains the defect the validator detects. Run the validator
directly:

```bash
node scripts/<validator>.js path/to/fixture
```

### "fixture test passes locally but fails in CI"

Windows line endings (`\r\n`) may differ from Linux (`\n`). All fixtures
use `\n` internally. Use `fs.writeFileSync` with `{ encoding: 'utf8' }`
to ensure consistent line endings.

### "orphaned skill detected"

The skill exists but is not referenced from any trigger. Add it to the
`includes` section of at least one trigger in `triggers/`, or remove the
skill file.

### "count drift from README"

Run `npm run manifest` to update `MANIFEST.json` and `README.md`, then
commit both files together.
