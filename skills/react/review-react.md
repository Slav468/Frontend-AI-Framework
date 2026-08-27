---
name: Skill: Review a React Component/PR
description: Skill reference for: **Skill: Review a React Component/PR**.
---

# Skill: Review a React Component/PR

Skill reference for: **Skill: Review a React Component/PR**.

## When to Use

- Reviewing React code for correctness, quality, and adherence to conventions.

## Steps

- Check hooks are called correctly (top-level, no conditionals) and dependency arrays are accurate.
- Check for accessibility basics: semantic elements, labels, keyboard support.
- Check for unnecessary state (derivable values duplicated into state) and unnecessary re-render risks.
- Check props are typed, no `any`, and the component matches the project's file/naming conventions.
- Check async operations handle loading/error states.

## Checklist Before Finishing

- All must-fix issues are called out explicitly, separate from nice-to-haves.
- Feedback references the specific rule/skill file where relevant.
