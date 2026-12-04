---
name: ES Modules
description: ES module system done right — named/default export discipline, circular dependency handling, dynamic import and module resolution pitfalls.
tier: core
tags:
  - javascript
  - architecture
---

# ES Modules

ESM is the module system of the platform. The skill is export discipline and
diagnosing the failure modes: circular deps, hidden coupling, resolution
quirks.

## When To Use

- Structuring modules in an app or library, diagnosing "undefined is not a
  function" from import order, circular-dependency warnings, or deciding
  export shape for a new module.

## Export discipline

- **Named exports by default** — they tree-shake, grep, and auto-import
  cleanly. `export default` only for a module's single primary value
  (a component file, a page); never mix named + default for the same thing —
  importers diverge and renames break silently.
- **Barrel files** (`index.js` re-exports) are convenience, not free: they
  defeat tree-shaking in some bundler versions and create import cycles.
  Prefer deep imports for internal code; reserve barrels for package public
  API.
- **One responsibility per module** — a module that exports 15 unrelated
  helpers is a folder (`skills/architecture/codebase-design`).
- Side-effect-only imports (`import './polyfill'`) are explicit and rare;
  every other import should state what it uses.

## Circular dependencies

- A cycle means two modules share a concept that belongs in a third — extract
  it (types, constants, the shared helper) and break the edge.
- Cycles "work" until they don't: ESM gives live bindings, so which binding
  is `undefined` depends on entry order — the classic TDZ/undefined bug.
  Detect: `npx madge --circular src/` (add to CI for grown codebases).
- If a cycle is unavoidable (framework registration patterns), import lazily
  inside the function that needs it and document the edge.

## Dynamic import

- `import('./heavy')` is the code-splitting primitive — returns a promise,
  chunk created by the bundler (`skills/optimization/code-splitting` owns
  where to split). Always handle the loading and error states
  (`React.lazy`/`defineAsyncComponent`/manual `catch`).
- `import()` with a variable path: bundlers need a glob pattern
  (`import.meta.glob('./routes/*.js')` in Vite) — fully dynamic strings
  silently break the build.

## Resolution pitfalls

- Extensionless imports work in bundlers, not in raw Node ESM; libraries
  must ship explicit extensions + `exports` map in `package.json`.
- `node_modules` resolution order and dual-package hazard (CJS+ESM both
  shipped ⇒ two instances of a stateful module): prefer `exports` with a
  single entry; warning sign is `instanceof` failing across the boundary.
- Import paths are contracts: `../..` chains break on refactor — use path
  aliases (`skills/typescript/configure-path-aliases`) once depth >2.

## Rules

- No new cycles in reviewed code; existing cycles have a tracked ticket.
- Default exports documented as intentional at the module top.
- Dynamic imports own their loading/error UI — no bare unhandled rejections.

## Checkpoints

- No undefined-from-cycle bugs (madge clean or documented exceptions).
- Exports named by default; barrels limited to package boundaries.
- Dynamic imports split deliberately and handle failure.

## Done-when

- Module graph is acyclic (or exceptions documented), export shape is
  consistent and tree-shakeable, and dynamic imports map to real route/size
  splits with designed loading states.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
