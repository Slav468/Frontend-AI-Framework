# HTML Rules

Semantic markup discipline — the foundation all CSS, a11y and SEO build on.

## Structure

- Use semantic landmarks and elements for meaning: `header`, `nav`, `main` (one per page), `footer`, `section` (with heading), `article` (self-contained content),
  `aside`. `<div>`/`<span>` only when no semantic element fits.
- Heading hierarchy: one `h1`, no skipped levels; headings describe structure, not styling.
- Prefer native interactive elements before ARIA: `button` (not clickable `div`), `a` with real `href` for navigation, `dialog` for modals, `details/summary` for
  disclosure widgets, `datalist` for comboboxes. ARIA only where natives can't reach (see `rules/ui/accessibility.md`).
- See `skills/html/accessibility` for detailed landmark structure and heading hierarchy guidance.

## Forms

- Every input has a programmatic label (`<label for>` or wrapping); group related inputs in `fieldset/legend`.
- Use semantic input types (`email`, `tel`, `number`, `date`) — they give free mobile keyboards and native validation; add `autocomplete` attributes (`name`, `email`,
  `current-password`).
- Native validation first (`required`, `minlength`, `pattern`); JS validation enhances, not replaces.
- See `skills/html/forms-and-validation` for form UX patterns and `skills/html/security` for form security considerations.

## Media & performance

- Images: explicit `width`/`height` (or `aspect-ratio`) to prevent CLS; `loading="lazy"` below the fold only — never on the LCP image; `alt` mandatory (`alt=""` for
  decorative, no alt = screen reader announces filename).
- Video/audio: `muted` + `autoplay` together or neither; provide captions for content.
- Iframes: `title` attribute; lazy-load below the fold.

## Document head

- `<html lang>` correct; page `title` unique per page; `<meta name="viewport">` present once.
- Open Graph/Twitter meta per page (or via framework metadata API — see `rules/frontend/nextjs.md`).

## Anti-patterns

- Clickable `<div>`/`<span role="button">` instead of `<button>`.
- `<div class="heading">` instead of real headings; heading chosen by font size.
- Disabled submit to "prevent double submit" — use in-flight state instead (see `skills/html/forms-and-validation.md`).
- Lists built from divs — screen readers lose list navigation.
