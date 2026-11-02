---
name: Error Handling
description: Strategies for robust error handling in JavaScript — expected vs unexpected errors, try/catch discipline, typed custom errors, unhandled-rejection and global handlers.
tier: core
tags:
    - javascript
---

# Error Handling

Errors are a product surface, not an afterthought: users see what you decide,
engineers need everything else. The senior bar: expected failures are handled
as flow, unexpected failures are loud, and nothing is silently swallowed.

## When To Use

- Wrapping I/O, async flows, or third-party calls; designing error UX states.
- Reviewing code with empty catches, bare `throw error`, or no global
  reporting.

## Method

1. **Split expected from unexpected before catching**: expected failures
   (network down, 4xx validation, no results) are values of normal flow —
   handle them where recovery is possible (retry UI, inline validation,
   empty state). Unexpected failures (bugs, contract violations, 5xx) are
   signals — log with context and surface to a global reporter, do not paper
   over with a friendly message that hides a real defect. Misclassifying
   unexpected as expected is how outages ship as "something went wrong".
2. **Catch narrowly, rethrow deliberately**: catch by the failure you can
   handle; never blanket `catch {}` an entire handler body. Handle-then-return
   or rethrow-with-context — an empty catch is a bug cemetery. Rethrown errors
   keep their cause (`new Error(msg, { cause })`) so the chain survives.

```javascript
// ✅ Structured: classify, then act
try {
    const data = await fetchData();
    processResult(data);
} catch (error) {
    if (isNetworkError(error)) {
        showMessage('Connection failed. Please try again.');
    } else {
        logError(error); // unexpected — report with context
        showMessage('Something went wrong.');
    }
}

// ❌ Silent swallow — undiagnosable in production
try {
    riskyOperation();
} catch {
    // ...
}
```

1. **Typed errors for domain failures**: extend `Error` with stable `code`
   and context (request ID, affected entity) instead of string-matching
   messages; `instanceof`/`code` checks survive minification and i18n
   (`skills/typescript/type-safe-errors.md`). Serialize only what is safe for
   logs — never tokens or PII.
2. **Close the async gaps**: every promise chain gets `.catch` or an `await`
   inside try/catch — floating rejections are dropped by default until they
   crash the page in a later browser. `Promise.allSettled` when partial
   success must not abort siblings. In libraries, return
   `Promise<Result>`-style or rethrow; in apps, decide UX at the boundary.
3. **Global handlers as the safety net, not the strategy**: `error` event +
   `unhandledrejection` on `window` feed the error reporter (Sentry or
   equivalent) with stack, release, and user context. These fire _because_
   something escaped local handling — investigate each, do not just alert.
   Check the pipeline receives events in production, not only locally.

## Checkpoints

- Expected failures handled at the layer that can recover; user sees an
  actionable state.
- No empty catches; rethrows carry `cause`/context; custom errors have stable
  codes, no secrets.
- All promise chains caught or awaited; global handlers report real events to
  a monitored pipeline.

## Done-when

- Killing the network / forcing a 5xx in the running app produces handled UX
  plus a report in the error tracker with a usable stack — and the console
  shows no unhandled rejections during the main flows.
