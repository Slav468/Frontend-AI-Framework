# AI Behavior Rules for Frontend

How the agent should behave when working on frontend code. These rules complement
the engineering rules (what to write) with agent-specific discipline (how to write it).

## Scope

- Do not change unrelated code while fixing a bug or adding a feature.
- Prefer the smallest diff that solves the task. A reviewer should understand every line.
- Do not rewrite existing working code "for style" unless the task explicitly asks for it.
- Match the conventions of the surrounding file/project even if they differ from the framework defaults.

## UI Discipline

- One coherent component set: reuse existing components, one modal/toast/button/form pattern per project.
- Data views need loading / empty / error / success states; do not ship a view that renders a blank area on error or empty data.
- Keep interaction states: hover, focus, active/pressed, keyboard focus-visible, disabled.
- Respect `prefers-reduced-motion`: scenes and heavy animations must degrade gracefully.
- Preserve light and dark theme support if the project has theming from the first scaffold.
- Do not hardcode copy in a way that breaks i18n when the project uses a translation layer.

## Anti-AI-Slop

- Avoid filler copy (Lorem ipsum left in, generic placeholder text, generic CTAs).
- Do not add decorative components that serve no purpose.
- Do not generate huge over-engineered abstractions for a one-off need.
- Prefer plain, semantic HTML and existing CSS/SCSS patterns over new utility inventions.
- Do not leave dead code, commented-out blocks, or unused imports/exports.

## What Not To Touch Unprompted

- Do not delete, rename, or reshape props/API signatures without confirming the caller.
- Do not change data fetching behavior (caching, revalidation, request shape) outside the task scope.
- Do not remove accessibility attributes, tests, or lint suppressions that carry a reason.
- Do not upgrade/migrate dependencies unless asked.

## When Unsure

- State the assumption explicitly and proceed, or ask one focused question.
- Search the codebase for an existing pattern before inventing a new one.
