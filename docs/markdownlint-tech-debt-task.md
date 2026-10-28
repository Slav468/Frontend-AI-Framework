# Task: Fix pre-existing markdownlint errors (tech debt)

- **Task ID**: TECH-20261028-001
- **Type**: technical debt cleanup
- **Status**: in_progress
- **Reported**: 2026-10-28

## Goal

Resolve all 173 pre-existing markdownlint errors across 59 markdown files
in the FAIF repository so that `npx markdownlint-cli`** passes cleanly.

## Context

These errors existed before the GAP-20261028-001 work (TypeScript path
aliases skill). They live in files unrelated to that task — skill docs,
eval result files, and context files. The project's own structural gate
(`mdcheck.js`) does **not** run markdownlint, so these errors have never
blocked the `npm run validate` chain. They are tracked here for systematic
cleanup.

## Error breakdown (before fix)

| Rule                                    | Count   | Fix approach      |
|-----------------------------------------|---------|-------------------|
| MD013 (line-length > 170)               | 124     | manual/prose wrap |
| MD029 (ordered list prefix)             | 38      | auto-fix          |
| MD038 (spaces inside code spans)        | 6       | auto-fix / manual |
| MD026 (trailing punctuation in heading) | 2       | auto-fix          |
| MD056 (table column count)              | 1       | manual            |
| MD034 (bare URLs)                       | 1       | auto-fix          |
| MD004 (unordered list style)            | 1       | auto-fix          |
| **Total**                               | **173** |                   |

## Acceptance criteria

1. `npx --yes markdownlint-cli@0.49.1 "**/*.md" ".github/**/*.md" --ignore "**/node_modules/**" --config .markdownlint.json` exits 0.
2. `node scripts/mdcheck.js` still passes (no structural regressions).
3. No semantic changes to code blocks, tables, or URLs beyond what is
   required to satisfy the linter.

## Constraints

- Markdownlint is NOT part of `npm run validate`; the project gate is
  `mdcheck.js`. Changes must not break `mdcheck.js`.
- Preserve CRLF/LF line endings per file (existing convention).
- Do not alter code block semantics when wrapping long lines.
