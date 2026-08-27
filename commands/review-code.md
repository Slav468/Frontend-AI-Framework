# /review-code

Activate the code-reviewer persona and run the code-review workflow.

## Behavior

1. Load **review trigger** (`triggers/review.yaml`): persona `code-reviewer`,
   skill `quality/code-review`, workflow `review/code-review`.
2. Apply code-review rules (`rules/general/code-review.md`) + standards.
3. Review with intensity on: correctness, trust boundaries, a11y, perf, security.
4. Prefer flags-as-risk over preferences; report severity + suggestion.
5. Do NOT edit code during review unless asked; propose fixes.

## Activated by

- `/review-code` command; `review.yaml` when "review"/"audit"/"code review".

## Resources

- Persona: `personas/code-reviewer.md`
- Workflow: `workflows/review/code-review.md`
- Skills: `quality/code-review.md`
- Checklists: `checklists/before-pr.md`

## Done-when

- Review delivered with risks prioritized, no unrelated changes made.
