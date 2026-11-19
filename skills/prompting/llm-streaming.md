---
name: LLM Streaming
description: Consume streamed completions correctly — incremental rendering, backpressure and memory bounds, abort handling, and error recovery mid-stream. Use when a UI shows tokens as they arrive or a long generation must not block the caller.
tier: extended
tags:
  - prompting
  - ai
  - streaming
category: prompting
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{ts,tsx,js,py,md}'
alwaysApply: false
anti-patterns:
  - 'Do NOT buffer the whole response before rendering — that is a slow
     request with extra steps, not streaming.'
  - 'Do NOT accumulate chunks without bounds — an unbounded array grows for
     the length of the stream and leaks on long sessions.'
  - 'Do NOT treat a mid-stream failure as a total loss — the partial text is
     valid output and the protocol usually supports a resumable continuation.'
examples:
  - label: 'Chat bubble with live typing'
    input: 'User sends a message, the answer renders as tokens arrive'
    output: 'Stream consumed chunk-by-chunk into bounded state, render
      throttled to animation frames, abort wired to the stop button'
  - label: 'Resilient long generation'
    input: 'Network drops halfway through a long answer'
    output: 'Partial text kept and marked, error surfaced with a retry that
      continues rather than restarts'
---

# LLM Streaming

Streaming is a UX contract, not a transport detail: the user sees progress,
abort is always available, and a failure costs the partial work — not
everything. This skill covers the consumer side of a completion stream:
accumulation, rendering, backpressure, abort and recovery.

## When To Use

- A chat or assistant UI renders tokens as they arrive
- Perceived latency of long generations must come down
- Partial output should be usable before the stream ends
- The stream can be aborted mid-generation (stop button, navigation, timeout)
- Long sessions must not grow memory with every streamed token

## Method

1. **Consume chunks incrementally into bounded state.** Append decoded text
   to a capped structure; if the session can outlive one response, spill
   finished text out of the hot buffer instead of growing the array.
2. **Render on a schedule, not per chunk.** Token events arrive faster than
   frames; coalesce them with rAF or a small timer so the DOM updates at
   display speed and the main thread stays responsive.
3. **Wire abort from day one.** The stop control must cancel the underlying
   request (AbortController or provider equivalent) and finalise what is
   already rendered — a stop that silently keeps streaming is worse than no
   stop.
4. **Plan the mid-stream failure.** On error, keep the partial text visible
   and marked, surface the reason, and offer a continuation where the
   protocol allows it; a restart that resends the whole conversation is the
   fallback, not the default.
5. **Finalise explicitly.** When the stream ends, flush pending renders,
   validate the assembled text against the output contract (see
   `skills/prompting/prompt-engineering.md`) and persist it once — not per
   chunk.

## Checkpoints

- [ ] Chunks accumulated with a memory bound; finished text leaves the hot path
- [ ] Rendering coalesced (rAF/timer), no per-chunk DOM writes
- [ ] Abort control cancels the request and finalises partial output
- [ ] Mid-stream error keeps partial text, shows the reason, offers retry
- [ ] Final text validated against the output contract before persistence

## Done-when

- First token renders fast; perceived latency visibly lower than a buffered call
- Long streams do not grow memory linearly with token count
- Stop and navigation abort cleanly with no zombie streams or console errors
- A mid-stream failure loses nothing that was already shown

## See also

- `skills/prompting/prompt-engineering.md` — the output contract the final text must satisfy
- `skills/api/create-api-service.md` — typed service wrapping the transport
