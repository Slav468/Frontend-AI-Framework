---
name: Configure Path Aliases
description: Synchronize TypeScript path aliases (`@components/*, @features/*, @lib/*, @data/*, @styles/*`) across tsconfig.json, next.config.ts and eslint.config.js (flat config) so imports resolve in the compiler, the bundler and the linter — then validate with tsc, build and lint.
tier: extended
tags:
    - typescript
    - nextjs
---

# Configure Path Aliases

A single `paths` entry in `tsconfig.json` is not enough on its own — Next.js
reads it for the bundler, but ESLint needs its own resolver pointer and SCSS
needs a `sassOptions` mirror. This skill makes all three agree and proves it
with the project's build, lint and type-check gates.

## When To Use

- Initializing a Next.js 16 / React 19 project and writing the first import.
- An existing codebase has `../../../` relative imports that should be aliased.
- `tsc --noEmit`, `npm run build`, or `npm run lint` reports
  `Cannot find module '@/...'` after a rename or restructure.
- ESLint flags `import/no-unresolved` errors that TypeScript resolves fine.

## The five canonical aliases

Source root defaults to `./src/`. Adjust when the project uses `app/`,
`packages/`, or a different source directory — but keep the alias-to-folder
mapping consistent across all three files.

- `@components/*` → `./src/components/*` — shared UI primitives
- `@features/*` → `./src/features/*` — feature-sliced modules
- `@lib/*` → `./src/lib/*` — utilities & helpers
- `@data/*` → `./src/data/*` — data models & schemas
- `@styles/*` → `./src/styles/*` — global tokens & mixins

## Method

### 1. tsconfig.json — the source of truth

```jsonc
{
    "compilerOptions": {
        "baseUrl": ".",
        "paths": {
            "@components/*": ["./src/components/*"],
            "@features/*": ["./src/features/*"],
            "@lib/*": ["./src/lib/*"],
            "@data/*": ["./src/data/*"],
            "@styles/*": ["./src/styles/*"],
        },
    },
}
```

> **Order matters**: specific aliases (`@components/*`) before a catch-all
> `@/*` if one is also defined. TypeScript resolves top-to-bottom.

### 2. next.config.ts — SCSS `sassOptions` mirror

Next.js 16 picks up `tsconfig.json` `paths` for JavaScript/TypeScript
automatically, but SCSS `@use`/`@import` needs an explicit `includePaths`
so `@styles/...` resolves in `.scss` files:

```ts
import { NextConfig } from 'next';

const config: NextConfig = {
    sassOptions: {
        includePaths: ['./src/styles', './src/components', './src/features'],
    },
};

export default config;
```

For other test runners (Vitest / Jest) add the same alias mirror in their
config — see `skills/javascript/testing.md` for the runner-specific snippet.

### 3. eslint.config.js (ESLint 10 flat config)

ESLint does **not** read `tsconfig.json` `paths` by itself — the import
resolver plugin must be pointed at the project's tsconfig so
`import/no-unresolved` and auto-import rules agree with the compiler:

```js
import tseslint from 'typescript-eslint';

export default tseslint.config(
    {
        files: ['**/*.ts', '**/*.tsx'],
        settings: {
            'import/resolver': {
                typescript: {
                    tsconfigPath: './tsconfig.json',
                },
            },
        },
    },
    // ...other shared configs
);
```

If the project uses `eslint-plugin-import` (flat-config compatible fork), the
same `import/resolver` settings block applies. Without this block, ESLint
reports `Unable to resolve path to module '@/components/Button'` even though
`npm run build` succeeds.

### 4. Validate end-to-end

```bash
tsc --noEmit          # type-checker resolves the aliases
npm run lint          # ESLint resolves the same paths
npm run build         # Next.js bundler resolves the same paths
```

### 5. Edge cases

- **Existing aliases** — if a generic `@/*` already exists, add specific
  aliases **before** it and deduplicate to avoid shadowing.
- **No `src/` directory** — project roots at `./` instead of `./src/`.
  Adjust `paths` targets and `sassOptions.includePaths` accordingly.
- **Monorepo** — each package's tsconfig should use `extends` from a shared
  base that carries the `paths`; ESLint `tsconfigPath` points to the
  relevant package tsconfig.
- **Partial config** — if any of the three files is missing the alias block,
  the linter or bundler will fail inconsistently. Verify all three.

## Checkpoints

- [ ] `tsconfig.json` has `baseUrl` + `paths` for all five aliases.
- [ ] `next.config.ts` `sassOptions.includePaths` mirrors the SCSS-relevant
      aliases (`@styles`, `@components`, `@features`).
- [ ] `eslint.config.js` flat config sets `import/resolver.typescript.tsconfigPath`.
- [ ] No `../../../` relative imports in newly written source (grep for them).
- [ ] `tsc --noEmit`, `npm run lint`, and `npm run build` all pass.

## Done-when

All five canonical aliases resolve in the TypeScript compiler, the ESLint
flat config, the Next.js bundler, and the SCSS pipeline — verified by
`tsc --noEmit` + `npm run lint` + `npm run build` all exiting clean.
