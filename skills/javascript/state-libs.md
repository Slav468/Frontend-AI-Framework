---
name: State Libraries
description: Choosing and using state libraries outside framework defaults — Redux, Zustand, MobX selection criteria, store discipline and hydration.
tier: extended
tags:
  - javascript
  - architecture
---

# State Libraries

Redux, Zustand, MobX (and kin) solve different state problems: predictable
event-sourced state, minimal atom stores, or reactive observable graphs.
Pick by team size and state shape, then enforce one style.

## When To Use

- App state outgrowing framework defaults (React context re-renders, Vue
  provide/inject sprawl — see `skills/vue/state-management`) or a codebase
  already standardizing on one of these libraries.

## Selection

- **Zustand** — small store, minimal ceremony, selectors for render scoping.
  Default for small/medium apps without strict event-sourcing needs.
- **Redux Toolkit** — large teams needing strict conventions, time-travel
  debugging, middleware ecosystems, normalized entities. Use RTK
  (`createSlice`, `createAsyncThunk`) — never hand-rolled legacy Redux.
- **MobX** — complex interdependent reactive graphs (forms, editors, canvas
  apps) where derivations should auto-track. Observability everywhere is the
  trade.
- Server-cache state (fetch dedupe, invalidation) belongs to a query layer
  (React Query/SWR pattern), not hand-rolled into these stores — mixing the
  two is the classic anti-pattern.

## Store discipline

- State shape is normalized where lists are filtered/joined (entities by id +
  order arrays), denormalized where read-mostly.
- Updates go through store API only (`setState`/actions/mutations) — no
  component edits a shared object in place (mutation is invisible to
  subscribers and devtools).
- Selectors are pure and fine-grained: components subscribe to the slice they
  render (`useStore(s => s.items.length)`), preventing whole-store re-renders.
- Async: actions own loading/error slices (or the query layer owns them);
  abort in-flight requests on supersede (`skills/javascript/race-conditions`).
- Persistence: versioned, schema-validated on read, sensitive data excluded
  (`skills/javascript/browser-apis`, `skills/security/client-data-protection`).

## Rules

- One primary state library per app; a second only with a written rationale.
- Derived data is computed (selectors/observables), never stored twice —
  duplicated state drifts.
- Store tests cover reducers/actions and the async error paths; time-travel
  or snapshot tooling is a bonus, not a substitute.

## Checkpoints

- Library choice matches team/state shape and is recorded (ADR or context
  note).
- Components subscribe via narrow selectors; no store-wide renders.
- All mutations flow through the store API; async races handled.

## Done-when

- The chosen library matches the state problem, updates are traceable and
  single-pathed, renders are selector-scoped, and server cache is not
  hand-mimicked inside the store.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
