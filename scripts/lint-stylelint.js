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
    let command = path.join(ROOT, 'node_modules/.bin/stylelint');
    if (FIX) {
        command += ' --fix';
    }
    command += ' "**.css" "**.scss" "**.sass" "**.less" --custom-syntax postcss-scss';

    execSync(command, { cwd: ROOT, encoding: 'utf8' });
    process.exit(0);
} catch (err) {
    process.exit(1);
}
