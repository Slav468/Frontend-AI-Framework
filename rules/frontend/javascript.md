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

## Arrays/Objects

- Prefer immutable operations (`map`, `filter`, spread) over mutating methods when working with state.
- Use destructuring for extracting multiple properties/values.

## Modules

- One responsibility per file/module; export only what's needed externally.
- Use ES module `import`/`export`, not CommonJS, unless the project targets Node in CommonJS mode.
