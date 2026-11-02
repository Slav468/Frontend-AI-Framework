#!/usr/bin/env node
// ESLint lint script
// Usage: node scripts/lint-eslint.js [--fix]
//        npm run lint:eslint
//        npm run lint:fix (combined with lint:stylelint)

const { execSync } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FIX = process.argv.includes('--fix');

try {
  let command = path.join(ROOT, 'node_modules/.bin/eslint');
  if (FIX) {
    command += ' --fix';
  }
  // Run ESLint using the project's config file
  command += ' .';

  // Запуск с кодировкой cp866 для Windows консоли
  const result = execSync(command, { cwd: ROOT, encoding: 'utf8' });
  process.exit(0);
} catch (err) {
  process.exit(1);
}
