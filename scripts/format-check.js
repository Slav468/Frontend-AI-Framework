#!/usr/bin/env node
// Prettier format check script
// Usage: node scripts/format-check.js
//        npm run format:check

const { execSync } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

try {
  execSync('prettier --check .', { cwd: ROOT, encoding: 'utf8' });
  process.exit(0);
} catch (err) {
  process.exit(1);
}
