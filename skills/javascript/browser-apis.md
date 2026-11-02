---
name: Browser Apis
description: Use browser APIs deliberately — storage, observers, visibility, clipboard, geolocation — with permission checks, fallbacks and privacy in mind.
tier: core
tags:
    - javascript
---

# Browser Apis

Platform APIs are free superpowers — and each has a failure mode (denied
permission, quota, unsupported, private mode). Plan the fallback first.

## When To Use

- Persisting client state, observing element/viewport changes, integrating
  clipboard/notifications/geolocation/media.

## The APIs that matter

- **Storage**: `localStorage` (durable, ~5MB, sync — never for large or
  sensitive data), `sessionStorage` (per-tab), IndexedDB (large/structured,
  async). Always JSON-guard reads: stored data is untrusted input from the
  past (schema may have changed) — parse with a schema or `try/catch`.
  Check quota and handle the `QuotaExceededError`.
- **Observers**: `IntersectionObserver` (visibility/lazy-load/infinite
  scroll), `ResizeObserver` (element sizing — not `window.resize`),
  `MutationObserver` (last resort — prefer re-architecture over DOM
  diffing). Disconnect on teardown, always.
- **Page lifecycle**: `document.visibilityState` to pause polling/animation
  when hidden; `pagehide`/`visibilitychange` to flush state — `beforeunload`
  is unreliable on mobile.
- **Clipboard**: `navigator.clipboard.writeText` requires focus + secure
  context; feature-detect and provide the `execCommand` fallback or a
  visible "copied" state either way.
- **Permissions & hardware** (geolocation, notifications, camera): ask in
  context of a user action, never on page load; handle deny/blocked states
  with a visible fallback; `try/catch` everything.
- **Network**: `navigator.onLine` is a hint, not truth — real status comes
  from request failures; react to `online`/`offline` events for UX only.

## Rules

- Every API call states its fallback: what does the user see when it's
  unavailable or denied? No silent feature loss.
- Storage keys namespaced per app (`app:feature:key`) with a version field
  for migrations.
- Cleanup: observers disconnected, timers cleared on teardown.

## Checkpoints

- Permission-denied and unsupported paths have designed UI, not console errors.
- Stored data validated on read; quota errors handled.
- Observers/timers disconnected on teardown.

## Done-when

- Each API use has a verified fallback path, and teardown leaves no
  observers, timers or listeners behind.
