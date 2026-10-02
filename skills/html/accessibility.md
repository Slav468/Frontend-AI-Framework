---
name: HTML Accessibility
description: Writing accessible HTML — semantic elements, landmark structure, heading hierarchy, labels, focus management, images and tables — before CSS or JavaScript.
tier: core
tags:
  - html
---

# HTML Accessibility

Writing accessible HTML — before CSS or JavaScript, before testing.

## Native Semantic Elements

- Use semantic HTML elements (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`) instead of `<div>` with ARIA
- Let HTML do the work — it has built-in keyboard navigation and accessibility semantics

## Landmark Structure

- Exactly one `<main>` per page (excludes repeated navigation)
- `<nav>` for major navigation regions only (not every list of links)
- `<header>` and `<footer>` scoped to their sectioning content

## Heading Hierarchy

- Headings must follow a logical order — `h1` → `h2` → `h3`
- Never skip heading levels (no `h1` then `h3`)
- Use `h1` once (per document) — typically the page or section title

## Labels and Descriptions

- Every form control must have a `<label>` — use `for` + `id`, not wrapping only
- Use `aria-label` only when visible text isn't possible
- Use `aria-describedby` for supplementary instructions

```html
<!-- ✅ Good: explicit label -->
<label for="email">Email address</label>
<input
    type="email"
    id="email"
    required
/>

<!-- ✅ Good: describedby for instructions -->
<label for="password">Password</label>
<p id="password-hint">Must be 8 characters with a number.</p>
<input
    type="password"
    id="password"
    aria-describedby="password-hint"
/>
```

## Focus Management

- Use native focusable elements (`<button>`, `<a>`, `<input>`) unless there's a strong reason not to
- If using `tabindex`, use `tabindex="0"` for adding to tab order and `tabindex="-1"` for programmatic focus only
- Never use `tabindex` > 0 — it breaks natural tab order

## Images

- `alt=""` for decorative images (empty alt — tells screen readers to skip)
- `alt` with descriptive text for meaningful images
- `alt` with empty string on `<img>` inside `<figure>` if caption serves as alt text

## Tables

- Use `<caption>` for table titles
- Use `<th scope="col">` / `<th scope="row">` to associate headers with cells
- Avoid tables for layout — only for actual tabular data
