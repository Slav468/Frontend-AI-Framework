# Naming Conventions

Consistent naming makes the codebase self-documenting.

## General

- Names should say what something is/does, not how it's implemented.
- Names must be pronounceable and searchable — one clear token per concept (`customerRecord`, not `rcrdCstmr`).
- Avoid abbreviations except very common ones (id, url, ref, props).
- Boolean variables/functions read as a question: `isLoading`, `hasError`, `canSubmit`.

## Classes and Modules

- Class/component names are nouns or noun phrases (`Customer`, `WikiPage`, `Account`), not verbs.
- Avoid empty suffixes that add no meaning: `Data`, `Info`, `Manager` — prefer the
  precise noun (`user` over `userData`, `session` over `sessionManager`) unless the
  suffix is established project vocabulary.

## Casing

- camelCase for variables and functions.
- PascalCase for components, classes, types, and interfaces.
- UPPER_SNAKE_CASE for true constants (config values, enum-like maps).
- kebab-case for file names, except React component files which use PascalCase matching the component.

## Functions

- Verb-first for actions: `fetchUser`, `calculateTotal`, `handleSubmit`.
- Event handlers prefixed with `handle` (internal) or `on` (props): `onClick`, `handleClick`.

## Avoid

- Generic names like `data`, `temp`, `item`, `value` when a more specific name is available.
- Hungarian notation and type suffixes the type system already gives you (e.g. `userObj`, `arrList`).
- Single-letter names outside short loop counters (`i`, `j` in a bounded loop); everywhere else a letter is a lost search result.
