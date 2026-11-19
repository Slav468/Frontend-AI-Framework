---
name: Frontend Developer v2
version: 2
---

# Frontend Developer v2 Profile

> **ARCHIVED 2026-11-19.** Historical v2 execution profile: not a counted
> layer (absent from `AGENTS.md` layer table and `LAYERS` in
> `scripts/count.js`), unreferenced by triggers, personas or scripts. Kept
> for history; the live persona layer is `personas/`.

This profile is the recommended execution mode for day-to-day frontend work.
It keeps the existing FAIF catalog but changes **how context is selected**.

## Core execution policy

1. Inspect the repository before editing.
2. Resolve the actual stack and versions from the project, especially `package.json` and lockfiles.
3. Classify the task (`create`, `edit`, `debug`, `refactor`, `review`, `test`, `architecture`, or `explain`).
4. Score all matching triggers; select at most three.
5. Select one primary persona. Add secondary personas only when the task crosses a real boundary.
6. Load the persona primary kit; load `adjacent` skills only when evidence shows the boundary is crossed.
7. Resolve version-specific rules before loading them. Never load mutually exclusive React/Next.js version rules together.
8. Deduplicate all resources.
9. Keep the preferred working slice under 18k estimated tokens. 35k is a hard ceiling.
10. Implement the smallest maintainable change.
11. Validate the acceptance criteria and run the narrowest useful project checks.
12. Report evidence, changed files, remaining uncertainty, and any skipped checks.

## Priority order

When instructions compete, use:

`policy > project convention > resolved stack rule > persona rule > task skill > example`

## Default persona

`personas/senior-frontend-engineer.md`

Use it only when no domain trigger has enough evidence to become primary.

## Scope discipline

- Do not activate a second domain merely because a generic keyword appears.
- A path match is stronger evidence than a keyword match.
- A phrase match is stronger than a single generic word.
- `fix`, `component`, `type`, `fetch`, `layout`, `design`, and `styles` are weak keywords unless supported by path or neighboring terms.

## Context budget

Prefer this allocation:

- Always-on policy: 2–4k
- Primary domain: 6–9k
- Secondary domain(s): 0–5k
- Task-specific skill/workflow: 2–5k
- Project context: 1–3k

If the preferred slice exceeds 18k, remove examples, redundant standards, and secondary skills before removing policy or primary-domain material.

## Handoff

A handoff is justified only when the current persona cannot safely answer the task with its own primary kit. State the reason and load the receiving persona's primary
kit.
