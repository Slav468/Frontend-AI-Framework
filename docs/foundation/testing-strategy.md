---
name: Testing Strategy
description: Comprehensive testing strategy for the Frontend-AI-Framework, covering unit, integration, and e2e tests for both framework code and eval results
tier: core
tags:
    - testing
    - strategy
    - quality
---

# Testing Strategy

This project employs a layered testing approach to ensure quality across the framework, skills, and eval results.
The strategy follows the test pyramid pattern with three tiers.

## Test Pyramid

### 1. Unit Tests (Base)

Unit tests verify individual functions, utilities, and core framework primitives in isolation.

**Scope:**

- `scripts/` validators (mdcheck, fmcheck, yamlcheck, etc.)
- `skills/` CONTRACT parsing and evaluation
- `rules/` and `standards/` pattern validation
- `manifest/` generation and sync

**Framework:**

- Node's built-in `node:test` runner (zero dependencies)
- Mock external dependencies (git, filesystem, network)
- 100% branch coverage for validator functions

### 2. Integration Tests (Middle)

Integration tests verify that components work together correctly, particularly the interaction between rules, skills, and the validation pipeline.

**Scope:**

- End-to-end validation pipeline: `npm run validate` execution
- Skill CONTRACT compliance checking
- MANIFEST.json sync and layer inventory
- Cross-reference resolution (refs, triggers, includes)

**Framework:**

- Test containers for script execution
- Snapshot testing of generated markdown
- Integration of multiple validators in sequence

### 3. Eval Results & Acceptance Tests (Top)

Acceptance tests verify that eval results meet quality standards and that the release gate passes.

**Scope:**

- Eval result markdown validity (MD060, MD040, etc.)
- Score consistency and regression detection
- Staleness detection for eval results
- Gate pass/fail decisions

**Framework:**

- `npm run validate` as the acceptance gate
- Eval result comparison across runs
- Regression detection via `npm run regression.js validate`

## Test Execution Order

```bash
# 1. Run manifest sync and check
npm run manifest

# 2. Run full validation chain
npm run validate

# 3. Run validator test suite
npm test

# 4. Run health checks (version drift, manifest sync)
npm run health
```

## Quality Gates

Each tier has specific quality gates:

### Unit Test Gates

- All validator functions must pass their unit test suites
- No syntax errors in generated markdown
- 100% coverage of new validator functions

### Integration Test Gates

- `npm run validate` must exit 0
- No orphan skills or triggers
- MANIFEST.json layer counts match actual content
- Cross-references resolve without errors

### Acceptance Test Gates

- `npm run validate` must pass with "PASS" status
- No recurring regressions detected
- Eval results not older than 30 days (or have explicit exception)
- Targeted profiles match expected patterns

## Adding New Tests

### Unit Tests

1. Place test fixtures in `tests/unit/` matching the component structure
2. Export test cases as `describe/it` blocks following the existing patterns
3. Run `npm test` to verify

### Integration Tests

1. Create integration test scripts in `tests/integration/`
2. Tests should exercise the full validation pipeline
3. Verify `npm run validate` passes

### Acceptance Tests

1. Eval results are automatically generated via `scripts/run-evals.js`
2. New eval scenarios are added to `docs/evals/fixtures/`
3. Run `npm run evals:ci` to verify all evals pass the gate

## Continuous Integration

The CI pipeline runs the full test pyramid:

```yaml
# CI workflow excerpt
jobs:
    test:
        runs-on: ubuntu-latest
        steps:
            - uses: actions/checkout@v4
            - name: Setup Node.js
              uses: actions/setup-node@v4
              with:
                  node-version: '20'
            - run: npm ci
            - run: npm run manifest
            - run: npm run validate
            - run: npm test
            - run: npm run health
```

## Done-when

- All unit tests pass with 100% coverage of new code
- `npm run manifest` syncs without drift
- `npm run validate` exits 0 with "PASS" status
- `npm run health` reports no version drift or manifest sync issues
- Eval results in the last 30 days all score above threshold
- No orphan skills or triggers in the registry
