// scripts/syntax-check.js — every script under scripts/ must parse.
//
// Usage:
//   node scripts/syntax-check.js   (exit 0 clean / 1 problem)
//
// Zero-dependency, plain Node.js.
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const scriptsDir = path.join(root, 'scripts');
const node = process.execPath;

function walk(dir, arr) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== 'node_modules' && e.name !== '.git') walk(p, arr);
    } else if (e.name.endsWith('.js')) {
      arr.push(p);
    }
  }
}

const files = [];
walk(scriptsDir, files);
files.sort();

let problems = 0;
for (const file of files) {
  const r = spawnSync(node, ['--check', file], { encoding: 'utf8' });
  if (r.status !== 0) {
    problems += 1;
    console.log(`syntax-check: FAIL — ${path.relative(root, file)}`);
    console.log(r.stderr);
  }
}

if (problems === 0) {
  console.log(`syntax-check: ${files.length} file(s) OK`);
  process.exit(0);
}
console.log(`syntax-check: ${problems} file(s) with syntax errors`);
process.exit(1);
