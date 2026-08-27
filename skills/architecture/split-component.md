---
name: Skill: Split an Oversized Component/Module
description: Skill reference for: **Skill: Split an Oversized Component/Module**.
---

# Skill: Split an Oversized Component/Module

Skill reference for: **Skill: Split an Oversized Component/Module**.

## When to Use

- A component or module has grown too large or mixes multiple responsibilities.

## Steps

- Identify distinct responsibilities (rendering sub-sections, data-fetching, form logic) within the file.
- Extract stateful/logic concerns into hooks first; extract visual sub-sections into child components second.
- Verify behavior is unchanged after the split (tests, or manual check if none exist).

## Checklist Before Finishing

- Each resulting piece has a single, clear responsibility.
- No behavior regression introduced by the split.
