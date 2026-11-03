#!/usr/bin/env node
// markdownlint runner (config: .markdownlint.json) — the only Markdown gate.
// Usage: node scripts/lint-markdown.js [globs...]
//        npm run markdown
// Both default globs are required: `**/*.md` skips dot-directories, so without
// `.github/**/*.md` the issue/PR templates would go unchecked.

const { runTool } = require('./shared/run-tool');

const args = process.argv.slice(2);
if (!args.some((a) => !a.startsWith('-'))) args.push('**/*.md', '.github/**/*.md');
args.push('--config', '.markdownlint.json', '--ignore', '**/node_modules/**');
process.exit(runTool('markdownlint-cli', 'markdownlint', args));
