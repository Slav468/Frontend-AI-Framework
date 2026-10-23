---
name: verification-before-completion
description: Mandatory verification gates — define and enforce pre-completion checks (tests, lint, type-check, build, visual regression) that must pass before marking any task done.
tier: extended
tags: [verification, quality-gates, completion, ci, testing, definition-of-done]
categories: [testing, quality, process]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,json,md}'
alwaysApply: false
anti-patterns:
  - 'Do NOT mark complete without passing all defined gates.'
  - "Do NOT skip gates for 'small' changes — regressions hide there."
  - "Do NOT make gates optional — they're the quality floor."
examples:
  - label: 'PR completion gates'
    input: 'Feature branch ready for merge'
    output: 'All gates pass: type-check, lint, unit tests, e2e tests, visual regression, build, bundle size check'
---

# Verification Before Completion

## Purpose

Establish and enforce mandatory verification gates that must pass before any task, PR, or feature is considered "done." Prevents premature completion declarations and catches regressions at the source.

## When To Use

- Defining team Definition of Done
- Setting up CI/CD pipelines
- Code review checklists
- Release readiness criteria
- Onboarding new team members to quality standards

## Verification Gates Framework

### Gate Categories

| Category          | Gates                                    | Purpose                           |
| ----------------- | ---------------------------------------- | --------------------------------- |
| **Code Quality**  | TypeScript strict, ESLint, Prettier      | Catch errors early, enforce style |
| **Testing**       | Unit, integration, e2e, contract         | Verify behavior                   |
| **Visual**        | Visual regression, component stories     | Catch UI regressions              |
| **Performance**   | Bundle size, Core Web Vitals, Lighthouse | Prevent perf regressions          |
| **Security**      | Dependency audit, SAST, secrets scan     | Prevent vulnerabilities           |
| **Accessibility** | axe-core, manual checklist               | Inclusive by default              |

### Gate Definition Template

```yaml
# .faif/verification-gates.yml
gates:
  - name: type-check
    command: npm run type-check
    required: true
    blocking: true

  - name: lint
    command: npm run lint
    required: true
    blocking: true

  - name: unit-tests
    command: npm run test:unit -- --coverage
    required: true
    blocking: true
    threshold: 80 # coverage %

  - name: e2e-tests
    command: npm run test:e2e
    required: true
    blocking: true

  - name: visual-regression
    command: npm run test:visual
    required: true
    blocking: true

  - name: build
    command: npm run build
    required: true
    blocking: true

  - name: bundle-size
    command: npm run size:check
    required: true
    blocking: false # warning only
    threshold: 250kb # gzipped
```

## Enforcement Strategies

### 1. Pre-commit Hooks (Local)

```bash
# .husky/pre-commit
npm run lint-staged
npm run type-check
```

### 2. CI Pipeline (Required)

```yaml
# .github/workflows/verify.yml
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run verify:all # Runs all gates
```

### 3. Branch Protection (GitHub)

- Require status checks to pass
- Require PR reviews
- Require linear history

### 4. Local Verification Command

```bash
# Single command to run all gates
npm run verify:all
# Or with FAIF
npx faif verify
```

## Gate Results Handling

| Result              | Action                                      |
| ------------------- | ------------------------------------------- |
| All pass            | ✅ Complete — merge/deploy allowed          |
| Warning gates fail  | ⚠️ Complete with note — reviewer discretion |
| Blocking gates fail | ❌ Incomplete — fix required                |
| Gates skipped       | ❌ Incomplete — investigation required      |

## Anti-patterns

- Do NOT mark complete without passing all defined gates
- Do NOT skip gates for 'small' changes — regressions hide there
- Do NOT make gates optional — they're the quality floor
- Do NOT have gates that never fail — they provide false confidence
- Do NOT gate on metrics you don't understand or can't act on

## Combines With

- `testing/test-strategy` for test gate definitions
- `quality/code-review` for human verification gates
- `performance/measurement` for performance gates
- `security/dependency-scanning` for security gates
- `accessibility/testing` for a11y gates
