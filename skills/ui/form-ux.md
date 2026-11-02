---
name: Form Ux
description: Design forms that people finish — logical grouping, inline validation timing, error placement, keyboard flow, progress clarity — beyond the input markup.
tags:
    - ui
tier: extended
---

# Form Ux

Forms are conversations with a bureaucracy. The markup matters less than the
sequence: what's asked when, when errors appear, and how the user knows
where they are.

## When To Use

- A form beyond trivial (multi-field, multi-step, or high-stakes) is
  designed or its completion rate is poor.

## Method

1. **Ask in the user's order, not the data model's**: group related fields
   with visual sections; the fewer concurrent decisions, the lower the
   abandonment. Cut fields you can infer or ask later — every field is a
   tax on completion.
2. **Validation timing**: validate on blur (or after first submit) per
   field, never on every keystroke (mid-typing errors are noise); the full
   summary appears on submit. A field yelling "required" while the user is
   still typing loses trust.
3. **Errors adjacent and specific**: message at the field, linked via
   `aria-describedby`, saying the fix ("Use 8+ characters") not the crime
   ("Invalid"). Never color-only; error summary at top for long forms with
   anchor links.
4. **Labels and affordances**: persistent visible labels (placeholders are
   not labels — they vanish), required marked and rare, input types +
   `autocomplete` tokens (browser autofill is a feature you're enabling).
5. **Submit semantics**: button states (idle → submitting → success/error)
   with double-submit prevention; on failure, preserve everything the user
   typed. Data loss on a validation error is the cardinal form sin.
6. **Multi-step**: visible progress, per-step validation, back that
   preserves state, and step depth proportional to the ask.

## Checkpoints

- Validation timing + error placement designed; a11y wiring (labels,
  describedby, focus to first error on submit).
- Submit states, double-submit guard, and data preservation verified.

## Done-when

- Walking the form keyboard-only (including error recovery after a
  deliberate bad submit) works end-to-end, and no user input is lost on
  failure.
