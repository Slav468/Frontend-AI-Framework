---
name: Vite Rules
description: Vite configuration rules — multi-page via rollupOptions.input, SCSS via css.preprocessorOptions, VITE_ environment variables, base for deployment, aliases aligned with ESLint and tsconfig.
---

# Vite Rules

Rules for configuring Vite in FAIF projects. These apply whenever Vite is the build tool (detected via `vite` in `package.json` dependencies).

## Entry Points (Multi-Page)

Configure multiple HTML entry points via `rollupOptions.input` when the project has more than one HTML page:

```javascript
// vite.config.js
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin/index.html'),
        dashboard: resolve(__dirname, 'dashboard/index.html'),
      },
    },
  },
});
```

Each entry point gets its own entry chunk and is built independently.

## SCSS via css.preprocessorOptions

Pass global SCSS variables to every stylesheet via `css.preprocessorOptions`:

```javascript
// vite.config.js
export default defineConfig({
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `@use "src/styles/variables.scss" as *;`,
      },
    },
  },
});
```

This avoids repeating `@import` in every `.scss` file.

## Environment Variables

Vite exposes environment variables prefixed with `VITE_` to client code. Never hardcode values that differ between environments:

```javascript
// ✅ Environment variable
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// ❌ Hardcoded
const apiUrl = 'https://api.example.com/v1';
```

Access via `import.meta.env.VITE_*` (not `process.env` — Vite replaces these at build time).

## base for Deployment

Set `base` for projects deployed to a subpath (e.g., GitHub Pages, a CDN subdirectory):

```javascript
// vite.config.js
export default defineConfig({
  base: process.env.VITE_BASE_URL || '/',
});
```

For GitHub Pages deployment to `https://user.github.io/repo/`, set `base: '/repo/'`.

## Aliases Aligned with ESLint and tsconfig

Vite path aliases must match ESLint `import/resolver` and TypeScript `tsconfig.json` paths so imports resolve consistently across build, lint, and type-check:

```javascript
// vite.config.js
export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@components': resolve(__dirname, 'src/components'),
      '@utils': resolve(__dirname, 'src/utils'),
    },
  },
});
```

Corresponding `tsconfig.json`:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@components/*": ["src/components/*"],
      "@utils/*": ["src/utils/*"]
    }
  }
}
```

And ESLint resolver config (e.g., `eslint-plugin-import/resolver`):

```javascript
// .eslintrc.js
module.exports = {
  settings: {
    'import/resolver': {
      alias: {
        [['@', 'src']]: true,
        [['@components', 'src/components']]: true,
        [['@utils', 'src/utils']]: true,
      },
    },
  },
};
```

All three (Vite, TypeScript, ESLint) must declare the same aliases — drift between them causes import errors that only appear in one tool.

## Checkpoints

- Multi-page projects use `rollupOptions.input` for each HTML entry.
- SCSS variables are injected via `css.preprocessorOptions.scss.additionalData`, not per-file `@import`.
- Environment values use `import.meta.env.VITE_*` — never hardcoded.
- `base` is set for subpath deployments.
- Vite `resolve.alias`, TypeScript `paths`, and ESLint import resolver all declare the same aliases.

## Done-when

- `vite.config.js` builds all HTML entry points correctly.
- SCSS files can use shared variables without `@import`.
- Environment variables are read via `import.meta.env.VITE_*`.
- Builds to a subpath work with the correct `base`.
- `import '@/components/Button'` resolves in Vite, `tsc`, and ESLint without errors.
