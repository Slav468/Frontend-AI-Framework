#!/usr/bin/env node
// Prettier check (config: .prettierrc.json, scope: .prettierignore).
// Usage: node scripts/format-check.js
//        npm run format:check
// Fix with `npm run format:fix`.

const { runTool } = require('./shared/run-tool');

process.exit(runTool('prettier', 'prettier', ['--check', '.']));
