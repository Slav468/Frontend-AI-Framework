// Stylelint config — the only Stylelint config in this repo.
// Formatting of stylesheets is Prettier's job; Stylelint checks correctness only.

module.exports = {
  ignoreFiles: ['**/node_modules/**', 'docs/evals/fixtures/**'],
  overrides: [{ files: ['**/*.scss'], customSyntax: 'postcss-scss' }],
  rules: {
    // Core `at-rule-no-unknown` only knows CSS, so the Sass at-rules must be listed.
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'at-root',
          'content',
          'debug',
          'each',
          'else',
          'error',
          'extend',
          'for',
          'forward',
          'function',
          'if',
          'import',
          'include',
          'mixin',
          'return',
          'use',
          'warn',
          'while',
        ],
      },
    ],
    'block-no-empty': true,
    'comment-no-empty': true,
    // `height: 100vh; height: 100dvh;` is a deliberate fallback, not a duplicate.
    'declaration-block-no-duplicate-properties': [
      true,
      { ignore: ['consecutive-duplicates-with-different-values'] },
    ],
  },
};
