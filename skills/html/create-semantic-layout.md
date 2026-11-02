---
name: Create Semantic Layout
description: Build page/section markup with correct semantic landmarks, heading hierarchy and media handling — no div-soup, verified by outline and keyboard.
tier: core
tags:
    - html
    - ui
---

# Create Semantic Layout

Markup that describes meaning first — screen readers, SEO and CSS all key off
this skeleton.

## When To Use

- A page, screen or section is created (standalone HTML or inside a framework component).
- Existing markup is a div-soup and needs semantic restructuring.

## Method

1. **Outline before markup**: name the page's regions (header, nav, main,
   footer, aside) and their headings — this is the accessibility tree and
   SEO structure at once.
2. **Landmarks**: one `main`; `nav` per distinct navigation list; `section`
   only with a heading; `article` only for self-contained content. Redundant
   landmarks (`role="main"` on `<main>`) — don't.
3. **Headings**: exactly one `h1`; levels don't skip; heading text stands
   alone. If styling wants a smaller "heading", restyle it — don't demote it.
4. **Content elements**: lists are `ul/ol/li`; dates in `<time datetime>`;
   abbreviations in `<abbr>`; quotations in `blockquote/q/cite`.
5. **Media**: images sized (`width/height`), `alt` policy applied (decorative
   → `alt=""`); LCP image never lazy; video has captions.
6. **Verify**: run the accessibility tree (axe or DevTools) — landmarks and
   headings match the outline from step 1; keyboard tab order is logical.
7. **Responsive semantics decide the source order**: DOM order is the
   reading and tab order — visual reordering (grid `order`, positioned
   panels) must not scramble it; two landmark-free "columns" that swap
   across breakpoints are one flow, not two.

## Checkpoints

- Landmark/heading outline matches the intended page structure.
- No clickable divs; natives before ARIA; lists are lists.
- Media sized + alt policy; lazy-loading only below the fold.
- Source order reads correctly at every breakpoint, not just visually.

## Done-when

- Markup passes outline/semantic review and an axe run, and every
  interaction is a native element (or has a documented reason not to be).
