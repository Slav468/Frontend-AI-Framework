#!/usr/bin/env node
// Stylelint runner (config: stylelint.config.js).
// Usage: node scripts/lint-stylelint.js [--fix] [globs...]
//        npm run lint:stylelint
//        npm run lint:fix (ESLint + Stylelint)
// Exit code is Stylelint's own: 0 clean, 2 lint errors, 1 crash/config error.

const { runTool } = require('./shared/run-tool');

const args = process.argv.slice(2);
// `**.css` only matches the repo root; the real pattern is **/*.ext.
if (!args.some((a) => !a.startsWith('-'))) args.push('**/*.{css,scss,sass,less}');
// A repo without stylesheets is not a failure.
if (!args.includes('--allow-empty-input')) args.push('--allow-empty-input');
process.exit(runTool('stylelint', 'stylelint', args));
