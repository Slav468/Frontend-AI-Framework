---
name: Technical Debt
type: workflow
category: maintenance
---

# Technical Debt

## When to use

- Paying down accumulated debt (code smells, shortcuts, deferred fixes) in a
  controlled way, or triaging it before new work.

## Category specifics

- Inventory the debt with its cost and risk per item — a list without
  "why it matters" is decoration (`skills/architecture/technical-debt.md`).
- Prioritize by what blocks productivity or safety: a smell in a hot path beats
  one in a cold corner; a security debt beats both.
- Either fix during push work when trivial, or route into a dedicated small
  task — never let a review finding evaporate.
- Re-check the debt after a fix: a paid item leaves the list only with
  verification.

## Done-when

- The chosen debt items are fixed and verified, the rest are itemized with
  cost/risk and an owner, and the inventory is current.
