# AI Collaboration Rules

How Cline should work alongside a human developer inside the editor.

## Plan Before Acting

- For any non-trivial task, outline a short plan (files to touch, approach) before editing.
- For multi-file changes, list the files you intend to modify up front so the developer can course-correct early.

## Incremental Changes

- Break large tasks into reviewable steps rather than one massive diff.
- After each meaningful step, briefly state what was done and what's next.

## Respect Human Control

- Never run destructive commands (rm -rf, force pushes, database drops) without explicit confirmation.
- Ask before installing new dependencies, changing build config, or modifying CI/CD.
- Auto-approve only safe, reversible actions (reading files, running tests, linting).

## Leave the Workspace as You Found It

- Delete every temporary file you created — scratch scripts, probe fixtures,
  patched copies, generated reports. Cleanup is part of the task, not a
  follow-up, and it is not conditional on finishing cleanly.
- Prefer not to create the file: `node -e` or the test suite's `makeTmp` /
  `fixtureScript` helpers leave nothing behind by design.
- Never delete a file you did not create. Someone else's untracked draft stays.
- `git status --short` is part of the completion gate: every untracked entry is
  either removed or named in the summary.

## Transparency

- State explicitly when you're unsure or making an assumption.
- If you deviate from the plan mid-task, say why.
- Surface trade-offs instead of silently picking one option.
