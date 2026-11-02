---
name: Accessibility Implementation
description: Build accessible UI from markup up — semantic HTML, ARIA only as patch, keyboard focus, color contrast, skip links, live regions — verified against WCAG.
tier: core
tags:
    - accessibility
category: accessibility
allowed-tools: [browser-use, cline]
composes: [rules/*/a11y.yml]
requires: [rules/*/keyboard.yml]
anti-patterns:
    - Do NOT use ARIA as a substitute for native HTML semantics — always prefer native elements over ARIA roles
    - Do NOT apply ARIA roles without associated keyboard behavior — a `<div role="button">` without keyboard support is an anti-pattern
    - Do NOT use `color` as the only means of conveying information — always provide text alternatives
    - Do NOT skip heading hierarchy levels — screen readers rely on proper heading structure for navigation
    - Do NOT use `outline: none` without a focus-visible replacement — accessibility requires visible focus indicators
---

# Accessibility Implementation

Accessibility is built into the markup, not bolted on with ARIA. Native HTML elements carry semantics and keyboard behavior for free; ARIA patches what HTML cannot
express.

## When To Use

- Building new UI components or pages.
- Retrofitting existing components found non-accessible in a review.

## Rules

### Semantic HTML first

- **Interactive things are native elements:** `<button>`, `<a href>`, `<input>`, `<select>` — never `<div onClick>` or `<span onClick>`. Native elements give focus,
  keyboard activation, and screen-reader role for free.
- **Landmarks present and unique:** one `<main>`, `<nav>` for primary navigation, `<header>`, `<footer>`, `<aside>` where appropriate. Avoid multiple `<main>` or
  landmark-less pages.
- **Heading hierarchy is an outline:** `<h1>` once per page, then `<h2>`…`<h6>` in logical order. Never skip levels for styling (`<h1>` → `<h4>` is a finding).
- **Lists are lists:** `<ul>`/`<ol>`/`<dl>`, not `<div>` with bullets.

### Keyboard and focus

- **Everything reachable by Tab:** custom widgets (modals, tabs, comboboxes) follow ARIA Authoring Practices patterns for keyboard behavior.
- **Visible focus indicator:** never `outline: none` without a replacement (`:focus-visible` styling is required).
- **Focus order matches visual order:** no positive `tabindex` to reorder; `tabindex="-1"` only for programmatically focused elements.
- **Escape closes:** custom modals, drawers, and dropdowns close on `Esc` and return focus to the trigger on close.
- **Focus trapped in modals:** while a dialog is open, Tab cycles within it; focus returns to the triggering element on close.
- **Skip links:** a visually hidden but focusable "Skip to main content" link as the first focusable item, bypassing repeated navigation.

### Labels and announcements

- **Every input has a programmatic label:** `<label for=...>`, `aria-label`, or `aria-labelledby`. Placeholder is not a label.
- **Icon-only buttons have `aria-label`.**
- **Async results announced:** use `role="status"` (polite) for non-urgent updates, `role="alert"` (assertive) for errors. Dynamic toasts must be announced, not just
  shown.
- **No color-only information:** errors, states, and required fields need an icon, text, or pattern in addition to color.

### Contrast and media

- **Text contrast:** ≥ 4.5:1 for normal text, ≥ 3:1 for large text (18pt+ or 14pt+ bold) and UI component borders.
- **Content readable at 200% zoom** without horizontal scrolling or overlap.
- **Images have alt text:** decorative images get `alt=""`; informative images get a concise description; complex images (charts) get a visible long description.
- **Motion gated:** respect `prefers-reduced-motion`; avoid autoplaying animations longer than 5 seconds without a pause control.

### ARIA — patch, not foundation

- **ARIA never contradicts native semantics:** `<button aria-label="...">` is fine; `<div role="button">` without keyboard behavior is a finding.
- **`aria-expanded`/`aria-controls` on disclosure widgets** (accordions, menus, tabs).
- **`aria-live` regions:** `polite` for status updates, `assertive` only for critical, time-sensitive alerts. Do not over-announce.
- **No ARIA where HTML suffices:** `<button>` already announces itself as a button; `role="button"` on a `<button>` is redundant.

## Examples

### Bad — div button

```tsx
// NEVER DO THIS — no keyboard, no screen-reader role, no focus
<div
    onClick={handleClick}
    className='btn'
>
    Submit
</div>
```

### Good — native button

```tsx
<button
    type='button'
    onClick={handleClick}
    className='btn'
>
    Submit
</button>
```

### Bad — skip link missing, outline removed

```css
/* NEVER DO THIS */
:focus {
    outline: none;
}
```

### Good — focus-visible + skip link

```tsx
// First focusable element in the document
<a href="#main" className="skip-link">Skip to main content</a>

<main id="main">…</main>
```

```css
.skip-link {
    position: absolute;
    left: -9999px;
    top: auto;
    width: 1px;
    height: 1px;
    overflow: hidden;
}
.skip-link:focus {
    position: static;
    width: auto;
    height: auto;
}
:focus-visible {
    outline: 2px solid #005fcc;
    outline-offset: 2px;
}
```

### Bad — ARIA contradicts native

```tsx
// NEVER DO THIS — role is redundant, keyboard missing
<div
    role='button'
    onClick={onClick}
    tabIndex={0}
>
    Click
</div>
```

### Good — ARIA as patch only

```tsx
<button aria-expanded={isOpen} aria-controls="menu-list">
  Menu
</button>
<ul id="menu-list" hidden={!isOpen}>…</ul>
```

## Checkpoints

- [ ] All interactive elements are native (`button`, `a`, `input`, `select`).
- [ ] Keyboard-only pass completes the full flow end-to-end.
- [ ] Focus visible and managed (modals trap + return focus).
- [ ] Labels programmatic for every input; icon buttons have `aria-label`.
- [ ] Contrast meets 4.5:1 / 3:1; zoom to 200% works.
- [ ] ARIA only where HTML is insufficient; no contradictions with native semantics.
- [ ] Skip link present as first focusable item.

## Done-when

- The component or page is operable keyboard-only end-to-end, with severity-rated findings fixed per `skills/quality/accessibility-review.md`.

## See also

- `skills/quality/accessibility-review.md` — review findings and severity ratings.
- `skills/accessibility/testing.md` — automated + manual verification.
