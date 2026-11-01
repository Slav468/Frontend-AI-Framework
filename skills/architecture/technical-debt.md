---
name: Technical Debt
description: Register, triage and pay down technical debt deliberately — a ledger with interest rates, not a guilt list; every debt item names its future cost and paydown
trigger.
tier: core
tags:
  - architecture
---

# Technical Debt

Debt is fine when it's a decision with a recorded cost and a due date. This
skill turns "we know it's bad" into a managed ledger.

## When To Use

- A shortcut ships deliberately (deadline, spike, uncertainty) and must not
  be silently forgotten.
- The team argues about "that old mess" without data on what it costs.

## Method

1. **Register the debt where work lives** (issue, `context/decisions.md`
   entry), not in tribal memory. Format: what was shortcut, why it was
   acceptable then, the concrete future cost (who's slowed, how often), and
   the trigger for paydown ("when next feature touches this file").
2. **Triage by interest rate, not shame**: debt paid monthly by every task
   (the god-component everyone edits, the untyped API layer) outranks the
   ugly-but-stable module nobody touches. Leave stable ugliness alone.
3. **Pay opportunistically**: when a task already touches the debt area,
   budget 20–30% of the change for paydown — not a rewrite, the smallest
   structural fix that lowers the rate.
4. **Never piggyback debt paydown on unrelated PRs silently** — it explodes
   the diff and hides regressions. Separate PR, referenced from the original.
5. **Retire honestly**: closing the ledger entry states what was actually
   done. "Fixed" entries that only renamed the problem are how ledgers rot.
6. **Cap the ledger**: a debt list longer than the team can act on is
   decoration — keep only entries with a live trigger or a real rate, and
   archive the rest; the ledger's value is the top three, not completeness.

## Checkpoints

- Every deliberate shortcut lands with a ledger entry before merge.
- Paydown triggered by proximity (task touches the area), scoped small,
  separate from feature diffs.
- Ledger pruned; every open entry has a current cost and trigger.

## Done-when

- The ledger reflects reality (entries match the code), each entry has cost +
  trigger, and the highest-interest item has a scheduled or opportunistic
  paydown path.
