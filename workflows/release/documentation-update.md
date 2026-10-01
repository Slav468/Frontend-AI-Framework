---
name: Documentation Update
type: workflow
category: release
---

# Documentation Update

## When to use

- Shipping docs with a change, or fixing docs that drifted from the code.

## Category specifics

- Docs describe the current behavior only — write from confirmed facts, not
  intent (`policies/context/context-truthfulness.md`).
- Keep public-facing docs in sync with the code in the same change; a doc that
  lies about an API is worse than no doc.
- Update all the places that reference the changed contract (README, API
  reference, guides) — a stale reference is a trap.
- Verify rendered output where it matters (links resolve, code blocks run).

## Done-when

- The docs match the shipped behavior, no stale references to old behavior
  remain, and the changed contract is documented where people look for it.
