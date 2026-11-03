#!/usr/bin/env node
// ESLint runner (config: eslint.config.cjs).
// Usage: node scripts/lint-eslint.js [--fix] [paths...]
//        npm run lint:eslint
//        npm run lint:fix (ESLint + Stylelint)
// Exit code is ESLint's own: 0 clean, 1 lint errors, 2 crash/config error.

const { runTool } = require('./shared/run-tool');

const args = process.argv.slice(2);
if (!args.some((a) => !a.startsWith('-'))) args.push('.');
process.exit(runTool('eslint', 'eslint', args));
