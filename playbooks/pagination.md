---
name: Pagination
type: playbook
version: 0.7.0
---

# Pagination

## Purpose

Server/client pagination with correct semantics and cache keys.

## Scenario specifics

- Model: page/cursor/offset; know total-count availability and ordering stability.
- UI: numbered pages, prev/next, page size, jump-to; links if SEO matters.
- State: current page, sort, filters — mirrored in URL where shareable.
- Loading: skeleton on page change; guard against fast-switch races.
- Cache key: (page, filter, sort); invalidate on mutation.

## Common pitfalls

- Array index as key after page change; stale page data shown when filters change.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
