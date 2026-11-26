---
name: Data Fetching
description: Choose the right data-fetching layer per use case — RSC-first, TanStack Query for client state, server actions for mutations — with cancellation, dedup and cache keys.
tags:
  - react
  - api
tier: extended
---

# Data Fetching

## Purpose

Deliver the outcome for **Data Fetching** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- A feature needs data: initial load, polling, pagination, infinite scroll, optimistic mutations.

## Process

Follow `skills/CONTRACT.md`. Apply the checkpoints below inside each step.

## Checkpoints

- Typed contracts at the boundary — request/response schemas, no raw `any` payloads.
- Error normalization: transport vs validation vs business errors are distinguishable.
- Timeouts and `AbortSignal` wiring for long/cancellable requests.

## Domain specifics

- **Layer decision, in order**: (1) RSC fetch in Server Components for
  initial render / SEO content; (2) TanStack Query (or project equivalent)
  for client-owned state — polling, window refocus, infinite queries,
  optimistic updates; (3) `useEffect`+`fetch` only for one-off,
  non-shared, user-triggered reads — it's a smell in all other cases.
- Query keys are the cache address: derive them (`['post', id]`), keep them
  in one factory per domain; a mutation invalidates every key whose data it
  changed — trace the graph, don't guess.
- Requests dedupe by key; ensure `staleTime` is a decision (0 = refetch on
  every mount is rarely intended); polling intervals stop when the tab is
  hidden (`refetchIntervalInBackground: false` default — know it).
- Cancellation: pass the query's `AbortSignal` to fetch; mutations guard
  double submits; retries only for idempotent methods with backoff.
- Mutations update the cache they changed (set-query-data / optimistic with
  rollback) — the next render must not show stale data the user just wrote.

## Done-when

- The fetching layer matches the use case (server-first where possible),
  cache keys are derived and invalidated correctly, and no duplicate/stale
  data paths remain.
