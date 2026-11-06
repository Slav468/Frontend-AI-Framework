// ESLint 10 flat config — the only ESLint config in this repo.
// (.eslintrc.* is not read by ESLint 10, and ESLint never loads eslint.config.json.)
//
// Division of labour (see LINTERS-UNIFICATION-REPORT.md §3.2):
//   Prettier  — formatting: indent, quotes, semicolons, trailing commas, line length.
//   ESLint    — code quality only. Formatting rules are deliberately NOT enabled here;
//               they would fight Prettier (e.g. `comma-dangle: never` vs Prettier's
//               trailing commas). scripts/consistency-check.js enforces this.
//   Stylelint — CSS/SCSS (stylelint.config.js).

const nodeGlobals = Object.fromEntries(
  [
    '__dirname',
    '__filename',
    'AbortController',
    'Buffer',
    'clearImmediate',
    'clearInterval',
    'clearTimeout',
    'console',
    'exports',
    'fetch',
    'global',
    'globalThis',
    'module',
    'performance',
    'process',
    'queueMicrotask',
    'require',
    'setImmediate',
    'setInterval',
    'setTimeout',
    'structuredClone',
    'TextDecoder',
    'TextEncoder',
    'URL',
    'URLSearchParams',
  ].map((name) => [name, 'readonly']),
);

module.exports = [
  {
    // Not linted: dependencies, the self-contained examples project (own package.json,
    // ESM + TypeScript), benchmark fixtures, generated/runtime state.
    ignores: [
      '**/node_modules/**',
      'examples/**',
      'benchmarks/fixture/**',
      'benchmarks/fixture-vanilla/**',
      'docs/**',
      'memory/**',
      'feedback/**',
      '.faif/**',
    ],
  },
  {
    files: ['**/*.js', '**/*.cjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: nodeGlobals,
    },
    rules: {
      // `x == null` / `x != null` is the intended "null or undefined" check.
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      // Catch undefined identifiers statically instead of at test runtime.
      // 'warn' (not 'error') so the gate stays green while legacy scripts are
      // migrated; promote to 'error' once no-undef warnings reach zero.
      'no-undef': 'warn',
      // Catch code that can never run (e.g. statements after `return`) — the
      // class of bug that broke `writeStageActivity` in T1.
      'no-unreachable': 'error',
      // Report unused vars, including args used after first definition and
      // caught errors that are referenced.
      'no-unused-vars': [
        'warn',
        {
          args: 'after-used',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      // `no-console` stays off: everything under scripts/ is a CLI that prints.
    },
  },
  {
    files: ['**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: nodeGlobals },
  },
];
