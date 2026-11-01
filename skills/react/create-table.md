---
name: Create Table
description: Build a data table that handles real data — sorting, selection, empty/loading/error, sticky headers, row identity — per templates/react/table.md, without a
spreadsheet library's weight.
tags:
  - react
tier: extended
---

# Create Table

Tables grow features one PR at a time until they're unmanageable. Decide the
scope now, build the states, and keep row identity airtight.

## When To Use

- A tabular data view (list with columns, sorting, selection, actions) is
  needed.
- The existing table chokes on data volume or loses selection on refetch.

## Method

1. **Start from `templates/react/table.md`.** Column definitions as data
   (array of `{key, header, render, sortable, width}`) — not 15 columns of
   hand-written `<th><td>` pairs that drift.
2. **Row identity is the contract**: stable `rowKey` from the data (id), and
   everything — selection, expansion, animations — keys off it. Index keys
   make selection jump rows after sort/filter; that's the bug to prevent.
3. **States per table**: loading (skeleton rows matching layout), empty
   (differentiated: no data vs no results for filters — with a "clear
   filters" action), error (retry), and the happy path.
4. **Selection semantics decided**: `header checkbox` = all *filtered* rows
   or all pages? Selection survives refetch/sort or resets? Both are valid —
   pick and make it observable.
5. **Scale**: sorting/filtering client-side only under a threshold (a few
   hundred rows); beyond, server-side with URL-driven state
   (`api/pagination`). Sticky header, `overflow-x` wrapper for narrow
   viewports, and a mobile fallback (cards or column priorities) if used on
   phones.
6. **Actions and truncation**: row actions reachable without hover
   (focusable, announced), and long-cell overflow decided once (wrap,
   truncate-with-title, expand row) — not per column by accident.

## Checkpoints

- Columns as config; stable row identity across sort/filter/refetch.
- All four data states + selection semantics explicit and tested.
- Header checkbox reflects filtered-vs-all semantics and survives refetch.

## Done-when

- Sorting, filtering, selection and pagination (as scoped) verified in the
  running app, including the empty-after-filter and error states.
