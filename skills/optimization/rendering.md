---
name: Skill: Optimize Rendering Performance
description: Skill reference for: **Skill: Optimize Rendering Performance**.
---

# Skill: Optimize Rendering Performance

Skill reference for: **Skill: Optimize Rendering Performance**.

## When to Use

- Reducing wasted render work in a React app.

## Steps

- Profile to confirm which components re-render unnecessarily before applying any fix (see `skills/react/optimize-render.md`).
- Split state so unrelated UI doesn't re-render together (avoid one giant state object driving the whole tree).
- Virtualize long lists instead of rendering every item.

## Checklist Before Finishing

- Profiler confirms fewer/faster re-renders after the change.
