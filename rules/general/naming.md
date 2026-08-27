# Naming Conventions

Consistent naming makes the codebase self-documenting.

## General

- Names should say what something is/does, not how it's implemented.
- Avoid abbreviations except very common ones (id, url, ref, props).
- Boolean variables/functions read as a question: `isLoading`, `hasError`, `canSubmit`.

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
