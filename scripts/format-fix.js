#!/usr/bin/env node
// Prettier write (config: .prettierrc.json, scope: .prettierignore).
// Usage: node scripts/format-fix.js
//        npm run format:fix

const { runTool } = require('./shared/run-tool');

process.exit(runTool('prettier', 'prettier', ['--write', '.']));
