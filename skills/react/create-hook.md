---
name: Skill: Create a Custom Hook
description: Skill reference for: **Skill: Create a Custom Hook**.
---

# Skill: Create a Custom Hook

Skill reference for: **Skill: Create a Custom Hook**.

## When to Use

- Stateful or side-effect logic is duplicated across 2+ components, or a component's logic should be separated from its rendering.

## Steps

- Name it `use<Thing>` and put it in the feature's `hooks/` folder (or shared `hooks/` if used across features).
- Define a clear, minimal return value — an object or tuple with only what consumers need.
- Move the relevant `useState`/`useEffect`/logic out of the component(s) into the hook.
- Type the hook's parameters and return value explicitly.
- Follow the Rules of Hooks — no conditional calls, top-level only (see `rules/frontend/hooks.md`).

## Checklist Before Finishing

- Hook works identically to the inline logic it replaced (existing tests pass, or new ones added).
- No component-specific concerns leaked into the hook (keep it reusable).
- Cleans up any subscriptions/timers/listeners it sets up.
