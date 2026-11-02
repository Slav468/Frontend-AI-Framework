---
name: HTML Accessibility
description: Writing accessible HTML — semantic elements, landmark structure, heading hierarchy, labels, focus management, images and tables — before CSS or JavaScript.
tier: extended
tags:
    - html
---

# HTML Accessibility

Accessibility is won or lost in the markup: semantics, structure and native
behavior carry most of the a11y burden before any ARIA or script runs. Fix the
HTML first — code that needs ARIA to be accessible is usually the wrong HTML.

## When To Use

- Writing or reviewing page/section markup, forms, navigation, content tables.
- An accessibility audit flags landmarks, headings, labels or focus order.

## Method

1. **Native semantic elements over div+ARIA**: `header`, `nav`, `main`,
   `aside`, `footer`, `button`, `a`, `label` ship keyboard behavior and
   roles for free. A `<div role="button">` must then re-implement keyboard,
   focus and semantics — and usually misses one. Reach for ARIA only to fill
   a real gap, per the first rule of ARIA: don't use ARIA when HTML can do it.
2. **Landmark structure**: exactly one `<main>` per page (the unique main
   content); `nav` for major navigation regions only — not every link list;
   `header`/`footer` scoped to their sectioning content so multiple
   content-level headers do not collide for screen-reader users.
3. **Heading hierarchy as the document outline**: `h1` → `h2` → `h3`, no
   skipped levels; one `h1` per document (page/section title). Many screen
   reader users navigate by heading — a skipped level breaks that map. Visual
   size is CSS's job; the level is structure.
4. **Labels and descriptions on every control**: explicit `<label for>` +
   `id` pairs (wrapping alone is fragile with complex controls); `aria-label`
   only when a visible label is impossible (icon buttons — and prefer
   visible); `aria-describedby` for supplementary instructions that should
   announce after the label.

```html
<!-- ✅ Explicit label + described-by instructions -->
<label for="password">Password</label>
<p id="password-hint">Must be 8 characters with a number.</p>
<input
    type="password"
    id="password"
    aria-describedby="password-hint"
/>
```

1. **Focus management**: prefer native focusable elements; `tabindex="0"` to
   add to the natural order, `tabindex="-1"` for programmatic focus only;
   `tabindex` > 0 is always a bug — it reorders tab order against the visual
   layout. Dynamic UI (modals, route changes) moves focus explicitly and
   restores it on close (`skills/accessibility/implementation.md`).
2. **Images and tables carry meaning in markup**: `alt=""` (empty) marks
   decorative images as skippable; meaningful images get descriptive `alt`;
   `<figure>`/`<figcaption>` when the caption is the description. Tables: real
   tabular data only, `<caption>` for the title, `<th scope="col">` /
   `<th scope="row">` so headers associate with cells — never tables for
   layout.

## Checkpoints

- Landmarks: one `main`, `nav` only for real navigation; headings ascend
  without skips.
- Every control has an explicit label; icon buttons have accessible names.
- No `tabindex` > 0; dynamic UI manages and restores focus.
- Meaningful images described, decorative ones `alt=""`; tables scoped and
  captioned.

## Done-when

- A keyboard-only pass reaches and operates everything in logical order, and
  a screen-reader sweep announces sensible landmarks, headings and labels for
  the page — with no unattributed images or orphaned table cells.
