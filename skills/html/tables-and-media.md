---
name: Tables and Media
description: Semantic HTML tables (captions, scopes, merged cells) and native media elements — images, audio/video, lazy loading done accessibly.
tier: extended
tags:
  - html
  - a11y
---

# Tables and Media

HTML has native elements for tabular data and media. Using them
semantically gets accessibility and behavior for free; faking them costs
double (CSS to look right, ARIA to act right).

## When To Use

- Marking up data tables or embedding images/audio/video, choosing native
  vs custom players, wiring lazy loading.

## Data tables

- Full semantics: `<caption>` (visible title, announced first),
  `<thead>/<tbody>/<tfoot>`, `<th scope="col|row">` on every header cell.
  Two-dimensional headers (both row and column) get explicit
  `headers`/`id` wiring — screen readers must resolve any cell to its
  headers.
- `colspan`/`rowspan` sparingly — merged cells break the implicit grid walk;
  verify the table still "reads" linearly.
- Layout via CSS, never tables. Tabular data that is *interactive* (sort,
  filter) still starts as a real table — interaction rides on top
  (`skills/scss/tables` owns interaction states).
- `<caption>` vs heading: the caption describes the table; a section heading
  above it can exist — both, not either, when context demands.

## Images

- `alt` is content: meaningful for informative images, `alt=""` for
  decorative, absent alt is a failure. Charts/diagrams: short `alt` +
  long description in adjacent text/table.
- Responsive: `srcset` + `sizes` for resolution switching; `<picture>` for
  art direction/format (AVIF/WebP with fallback); `loading="lazy"`
  below-the-fold (never on LCP images), `decoding="async"`, explicit
  `width`/`height` to kill CLS (`skills/optimization/images` owns perf
  policy).
- Logo/linked images: `alt` names the destination, not the file.

## Audio and video

- Native `<audio>`/`<video>` first — free keyboard/AT support. Custom
  players must re-implement full keyboard control and screen-reader state
  announcements; justify before building.
- Attributes: `controls` (visible UI requirement — no controls-less
  autoplay), `muted` + `playsinline` for background/autoplay loops,
  `preload="metadata"` default (not `auto`), `poster` for video, and
  `<track kind="captions">` for any spoken content — captions are an
  a11y requirement, not decoration (`skills/a11y/implementation`).
- Media without captions or with autoplaying sound is a review blocker.

## Rules

- `<table>` only for data; `<img>` only with an alt decision made.
- No autoplay with sound; background media muted+playsinline or none.
- Third-party embeds (iframes) get `title` attributes and lazy loading.

## Checkpoints

- Caption + scopes on every table; complex header wiring verified by a
  screen-reader walk of one row/cell.
- Images: alt policy applied, responsive attributes present, lazy off LCP.
- Media: captions/`controls`/`preload` deliberate.

## Done-when

- Tables and media use the native semantics with full accessibility wiring,
  media never autoplays sound or blocks without captions, and images scale
  responsively without layout shift.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
