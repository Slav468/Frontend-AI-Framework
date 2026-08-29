# JavaScript Rules

Core JS conventions, applicable with or without a framework.

## Modern Syntax

- Use `const`/`let`, never `var`.
- Prefer arrow functions for callbacks; named function declarations for top-level functions.
- Use optional chaining (`?.`) and nullish coalescing (`??`) instead of manual null checks where it improves clarity.
- Use template literals instead of string concatenation.

## Async

- Use `async`/`await` over raw `.then()` chains for readability.
- Always handle rejected promises — wrap in try/catch or attach `.catch`.
- Avoid unnecessary sequential `await`s when calls could run in parallel (`Promise.all`).
- Wire `AbortSignal` through async work tied to UI lifetime (unmount, route
  change, superseded query); create it at the scope that owns the teardown.
- See `skills/javascript/async-best-practices` for throttling, debouncing, and cancellation patterns.
- Heavy CPU work goes off the main thread (Web Worker) or is chunked —
  never freeze the interaction.

## DOM & Events

- Event delegation on stable ancestors for dynamic lists (see `skills/javascript/dom-performance`).
- Read layout properties in batches, then write — no read/write interleaving loops.
- Remove listeners/observers on teardown; one `AbortController` per component scope is enough.
- Query the DOM once and cache the reference; don't re-query inside loops/handlers.

## State & Data

- Prefer immutable operations (`map`, `filter`, spread) over mutating methods when working with state.
- Use destructuring for extracting multiple properties/values.
- Keep a single source of truth per piece of state; derive values, don't copy them.

## Errors

- Distinguish expected failures (network, validation) from bugs; expected ones get user-visible handling, bugs get logged.
- Global safety nets (`window.onerror`, `unhandledrejection`) report — they don't swallow.
- See `skills/javascript/error-handling` for custom error patterns and best practices.

## Modules

- One responsibility per file/module; export only what's needed externally.
- Use ES module `import`/`export`, not CommonJS, unless the project targets Node in CommonJS mode.
