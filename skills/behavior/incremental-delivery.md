---
name: Incremental Delivery
description: Ship the smallest valuable slice, get feedback, iterate — never build more than the next step needs.
tier: core
tags:
    - behavior
    - process
---

# Incremental Delivery

Big bang deliveries fail. Deliver the thinnest vertical slice that provides value, verify it works, then add the next slice.

## When To Use

- Any feature or task larger than a single PR.
- When requirements are uncertain or likely to change.
- When stakeholders need to see progress early.

## Rules

### 1. Slice vertically, not horizontally

| Horizontal (bad)           | Vertical (good)                               |
| -------------------------- | --------------------------------------------- |
| "Build the database layer" | "User can create an account"                  |
| "Build the API"            | "User can log in and see dashboard"           |
| "Build all components"     | "User can submit a form and see confirmation" |

A vertical slice touches UI → API → DB and delivers user-visible value.

### 2. The slice must be shippable

- It works end-to-end (UI → logic → data).
- It has tests.
- It doesn't break existing features.
- It could be deployed to production (feature flag if needed).

### 3. Timebox the slice

- Target: 1–2 days per slice max.
- If a slice takes longer, it's too big — split it further.
- "I'll finish this tomorrow" is a smell — the slice is too big.

### 4. Demo and get feedback before next slice

- Show working software to stakeholders (or product, or yourself).
- Ask: "Does this solve the problem?" not "Is the code clean?"
- Incorporate feedback before building the next slice.

### 5. Use feature flags for incomplete work

- Merge to main behind a flag.
- Deploy to staging/production with flag off.
- Turn on when the slice is complete and verified.

## Example: User registration

| Slice                                         | Delivers                              |
| --------------------------------------------- | ------------------------------------- |
| 1. `POST /register` + DB + email verification | User can create account, verify email |
| 2. Login form + session cookie                | User can log in                       |
| 3. Password reset flow                        | User can recover access               |
| 4. Profile page + avatar upload               | User can manage profile               |
| 5. OAuth (Google/GitHub)                      | User can sign up without password     |

Each slice is independently shippable.

## Anti-patterns

| Anti-pattern                           | Fix                                            |
| -------------------------------------- | ---------------------------------------------- |
| "Let me build the whole backend first" | Build the thinnest API the UI needs            |
| "I'll clean up the code later"         | Clean as you go; refactor is part of the slice |
| "We'll add tests at the end"           | Tests are part of the slice, not after         |
| "Feature branch for 2 weeks"           | Trunk-based, feature flags, daily merges       |

## Checkpoints

- [ ] The task is split into vertical slices ≤2 days each.
- [ ] Each slice is independently testable and deployable.
- [ ] Feature flags used for incomplete slices.
- [ ] Demo/feedback loop after each slice.
- [ ] No horizontal layering (no "DB layer" PR, then "API layer" PR).

## Done-when

- The feature is delivered as a series of shippable slices, each verified and demoed.
- No "integration hell" at the end — integration happened continuously.
