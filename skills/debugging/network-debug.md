---
name: Network Debug
description: Diagnose failed or wrong frontend network traffic — request, response, timing, cache, and race conditions with Network-panel evidence.
tags:
    - debugging
tier: core
---

# Network Debug

## Purpose

Find why a request fails or returns wrong data: headers,
status, payload, timing, cache, auth, or a race between
requests — proved with Network-panel evidence.

## When To Use

- A request fails, returns wrong shape, or never fires.
- CORS, auth, cache, or retry behavior is suspect.
- Two requests race and the slower one wins.
- Backend says OK but the UI shows stale or empty data.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process
(Inspect → Conventions → Reuse → Design → Implement → States →
Validate → Review). Apply the network checkpoints below.

## Network triage

- Open the Network panel on the failing case: status, timing
  waterfall, request headers, payload, and response body.
- Read the error properly: the message, the stack, and the first
  frame in your own code — a stack starting in a library usually
  means a bad value passed in earlier.
- Separate layers: DNS and CORS preflight, auth (401 and 403),
  contract (400 and 422), server (500), and client timeout.
- Check the race: overlapping requests with no abort or dedupe
  let a stale response overwrite fresh state — confirm with
  request start and end order, not with guesses.
- Check the cache: stale query-cache or HTTP cache serving old
  data after a mutation — verify invalidation, not just refetch.

## Checkpoints (network)

- Failing request captured with status, headers, and payload.
- Layer named: transport, auth, contract, server, or client race.
- One hypothesis tested with a single minimal change.
- Fix verified in the Network panel plus a regression guard.

## Done-when

- Root request cause named with trace evidence; fix re-checked
  in the panel; a guard covers the contract or the race.
