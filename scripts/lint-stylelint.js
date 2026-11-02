#!/usr/bin/env node
// Stylelint lint script
// Usage: node scripts/lint-stylelint.js [--fix]
//        npm run lint:stylelint
//        npm run lint:fix (combined with lint:eslint)

const { execSync } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FIX = process.argv.includes('--fix');

try {
  let command = 'stylelint';
  if (FIX) {
    command += ' --fix';
  }
  command += ' "**/*.css" "**/*.scss" "**/*.sass" "**/*.less"';

  execSync(command, { cwd: ROOT, encoding: 'utf8' });
  process.exit(0);
} catch (err) {
  process.exit(1);
}
