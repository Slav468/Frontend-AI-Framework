# Folder Structure Rules

Default project layout. Adapt to what already exists in the repo — don't restructure an existing project without asking.

## Feature-based (preferred for React/Next apps)

- `src/features/<feature>/{components,hooks,api,types,index.ts}` — colocate everything a feature needs.
- `src/components/` for truly shared, reusable UI components (buttons, inputs, modals).
- `src/lib/` or `src/utils/` for generic, feature-agnostic helpers.

## Next.js App Router

- `app/` mirrors routes; keep route files thin — delegate to components/hooks in `src/features`.
- Colocate route-specific components in the route folder only if they're not reused elsewhere.

## Plain HTML/CSS/JS

- `/css`, `/js`, `/assets` at minimum; split `js` into modules by responsibility (e.g. `dom.js`, `api.js`, `state.js`).
- One HTML file per page unless building an SPA, in which case treat it like a small feature-based JS app.

## Always

- Tests live next to the code they test (`Component.test.tsx` beside `Component.tsx`) unless the project already uses a separate `__tests__` convention.
