---
name: Verification Before Completion
description: Verifies work is complete before marking tasks done — checks all acceptance criteria, tests pass, and no loose ends remain. Quality gate before task completion.
tier: core
tags:
    - verification
    - quality-gate
    - completion-check
category: quality
---

# Verification Before Completion

## Purpose

Verify work is complete before marking tasks done — checks all acceptance criteria, tests pass, and no loose ends remain.
This is a quality gate that prevents premature completion claims.

## When To Use

- Before declaring any task, feature, or bug fix "done"
- Before submitting a PR or merge request
- Before handing off work to another agent or team member
- At the end of each work session to confirm state

## When NOT To Use

- During active implementation (use mid-task verification instead)
- For exploratory spikes where completion criteria aren't defined yet
- When the user explicitly asks you to skip verification

## Method

### Step 1: Review Acceptance Criteria

Re-read the original request, spec, or task definition. List every acceptance criterion explicitly stated or implied:

- Functional requirements: what should the code do?
- Non-functional requirements: performance, accessibility, security constraints
- Deliverables: files created, modified, or deleted
- Tests: unit, integration, e2e tests that must pass
- Documentation: README, comments, API docs that need updating

### Step 2: Run All Tests

Execute the project's test suite:

```bash
npm test        # or cargo test, pytest, go test ./...
```

**If tests fail:** Do NOT mark complete. Fix failures first, then re-run.

**If tests pass:** Continue to Step 3.

### Step 3: Type Check and Lint

```bash
npm run type-check    # or tsc --noEmit
npm run lint          # or eslint, prettier --check
```

**If type errors or lint issues exist:** Fix them before declaring complete.

### Step 4: Verify File Changes

Review all changed files:

- Every modified file has a clear purpose tied to the request
- No unused imports, dead code, or commented-out blocks
- No secret keys, tokens, or passwords hardcoded
- No console.log/debugger statements left in production code
- Types are complete (no new `any` types without justification)

### Step 5: Check Edge Cases

For each changed function or component:

- Empty/null/undefined inputs handled
- Error states have appropriate handling
- Boundary conditions tested (zero, first, last item)
- Async operations have error handling

### Step 6: Confirm No Loose Ends

- All TODO/FIXME comments related to this task are resolved or intentionally deferred
- Related documentation is updated
- Any follow-up items are explicitly listed, not silently dropped

## Checkpoints

- [ ] All acceptance criteria from the original request are met
- [ ] Full test suite passes (no failures)
- [ ] Type check passes with no errors
- [ ] Lint passes with no issues
- [ ] All changed files reviewed — no dead code, no secrets, no debug statements
- [ ] Edge cases considered and handled or documented
- [ ] Documentation updated if API or public surface changed
- [ ] No loose ends — all TODOs resolved or explicitly deferred

## Done-when

- Every acceptance criterion is verified as met
- Test suite is green
- Type check and lint pass clean
- All changed files reviewed and clean
- Edge cases are handled
- Documentation is current
- No unresolved loose ends remain

## See also

- `quality/code-review.md` — peer review before merge
- `quality/production-review.md` — production readiness checks
- `planning/finishing-a-development-branch.md` — branch completion workflow
- `debugging/root-cause-analysis.md` — when verification reveals bugs
