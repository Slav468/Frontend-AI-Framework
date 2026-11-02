# Writing Skills

A Skill describes how to perform one focused capability. Skill files are
**deltas** on top of the shared process in `skills/CONTRACT.md` — they must
not repeat CONTRACT's generic steps, only state what is specific to this
capability.

## Frontmatter (validated by `scripts/fmcheck.js`)

```yaml
---
name: Human-readable title
description: One sentence a router/human can match the skill against. Non-empty.
tier: core | extended # core = commonly loaded; extended = niche/situational
tags:
    - domain-tag
---
```

`name` and a non-empty `description` are required; `tier` defaults to
`extended` when omitted, and must be one of the two values above.

## Body sections

- **Purpose** — one line: the outcome this skill delivers.
- **When To Use** — the concrete signs this skill is the right one.
- **Process** — normally just "Follow `skills/CONTRACT.md`. Apply the
  checkpoints below inside each step." Do not restate CONTRACT's 8 steps.
- **Checkpoints** — the handful of things that must be true for output in
  this domain, checked inside CONTRACT's Implement/Validate/Review steps.
- **Domain specifics** — the actual how-to content: decisions, trade-offs,
  common pitfalls, code shape.
- **Done-when** — the verifiable finish condition specific to this skill
  (this is where "validation"/"prerequisites" concerns from older drafts of
  this guide now live — as a concrete, checkable condition, not a checklist).

See `skills/react/data-fetching.md` for a fully worked example of this shape.
