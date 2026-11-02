#!/usr/bin/env node
// Prettier format fix script
// Usage: node scripts/format-fix.js
//        npm run format:fix

const { execSync } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

try {
    execSync(path.join(ROOT, 'node_modules/.bin/prettier'), '--write . --config .prettierrc.json', {
        cwd: ROOT,
        encoding: 'utf8',
    });
    process.exit(0);
} catch (err) {
    process.exit(1);
}
