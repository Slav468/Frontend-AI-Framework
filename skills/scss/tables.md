---
name: Tables
description: Table craft — semantic HTML tables, responsive strategies, sorting/filtering UI states and accessible complex headers.
tier: extended
tags:
  - css
  - ui
---

# Tables

Tables are the hardest responsive element and the most abused semantically.
The rule: real tabular data uses `<table>` with full semantics; layout never
does.

## When To Use

- Building/reviewing data tables: responsive behavior, complex headers,
  sortable/filterable UI states, or calling out a div-grid pretending to be
  a table.

## Semantics first

- Full set: `<table>` → `<caption>` (visible table title — the first thing a
  screen reader announces), `<thead>/<tbody>`, `<th scope="col|row">` for
  every header cell; multi-level headers get `scope` on each level and
  `headers`/`id` wiring only when scopes alone are ambiguous.
- `<th>` is a header, not a bold `<td>`; `colspan`/`rowspan` used sparingly
  and with `scope` verified — merged cells break the implicit grid a screen
  reader walks.
- Layout via CSS Grid/flex, never `<table>` (and never `display: table` for
  layout).
- Numbers right-aligned, tabular numerals (`font-variant-numeric: tabular-nums`)
  so digits line up.

## Responsive strategies (pick one, deliberately)

- **Horizontal scroll container** — wrap in `overflow-x: auto` with visible
  scroll affordance; zero data loss, the default for wide tables.
- **Stacked cards** — each row becomes a card via CSS only:
  `td::before { content: attr(data-label) }`; works for few columns, breaks
  with merged cells; labels duplicated in markup.
- **Priority columns** — hide secondary columns at breakpoints
  (`skills/scss/responsive-layout`); hiding must not remove meaning —
  provide the data elsewhere (detail view).
- Never rely on shrinking fonts to fit — that's data loss with extra steps.

## Interaction states (sorting/filtering)

- Sortable headers are `<button>` inside `<th>` with `aria-sort`
  (`ascending`/`descending`/`none`) kept in sync with actual order; sort
  icon + text, not icon alone.
- Filtering/sorting runs on the *data*, not by DOM manipulation — the table
  renders from state (`skills/vue/state-management`,
  `skills/react/component-composition`); a sort that mutates the DOM dies on
  the next re-render.
- Row actions: whole-row click is a trap — keep a real control in the row
  (link/button) for keyboard and a11y.
- Loading/empty states designed: skeleton rows matching final layout, honest
  empty state with the active filters named (`skills/ui/empty-states`).

## Rules

- Every data table has `caption`, scoped `<th>`s, and passes a screen-reader
  walk (header announced per cell).
- Responsive strategy stated per table; no font-shrink-to-fit.
- Sort/filter operate on state; `aria-sort` truthful.

## Checkpoints

- Semantics complete (caption/scope/headers) on complex tables.
- Responsive approach chosen explicitly and verified at 320px.
- Interactive headers are buttons with `aria-sort`; states render from data.

## Done-when

- Tables are semantic, survive 320px without data loss, interactive features
  are accessible and state-driven, and no layout table exists in the diff.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
