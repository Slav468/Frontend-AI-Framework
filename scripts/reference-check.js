#!/usr/bin/env node
// reference-check.js — dead-reference gate for live markdown layers.
//
// Every `npm run <x>` and `scripts/<name>.js` mention in a live .md file must
// resolve: the script to an entry in package.json, the command to an npm
// script. Rot of this class is real: docs have taught agents to run removed
// commands (evidence:events, repro:audit, scripts/mdcheck.js,
// scripts/hook-pre-commit.js) and skills have carried npm scripts lifted from
// a different project entirely.
//
// Skipped by design:
//   - CHANGELOG.md, docs/archive/**, docs/evals/results/** — historical
//     records legitimately mention removed commands;
//   - docs/NPM-SCRIPTS-AUDIT.md — an audit snapshot whose tables document
//     fixture-local gates and historical plan rows;
//   - generated snapshots (docs/MODULE-AUDIT.md is hand-kept/generated mix —
//     it is scanned; only pure snapshots are skipped).
//
// GENERIC_NAMES are user-project commands a skill may legitimately reference
// without this repository having them ("run the project's own checks").

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.zcode',
  '.faif',
  'examples',
  'dist',
  'coverage',
]);
const SKIP_FILES = new Set([
  'CHANGELOG.md',
  // audit snapshots: the tables document fixture-local gates (gates.js lives
  // inside a fixture package) and historical plan rows
  'docs/NPM-SCRIPTS-AUDIT.md',
  // decision/plan records are history by definition — entries reference the
  // scripts that existed when the decision was made
  'context/decisions.md',
  'docs/AUDIT-PLAN-REMAINING.md',
]);
const SKIP_PREFIXES = [
  'docs/archive/',
  'docs/foundation/',
  'docs/evals/results/',
  'benchmarks/fixture',
  'benchmarks/fixture-vanilla',
];

// Commands that legitimately refer to the *user project's* own scripts rather
// than to this repository's — skills and personas direct the agent at the
// host project's build/test/typecheck, which this repo need not define.
const GENERIC_NAMES = new Set([
  'build',
  'test',
  'lint',
  'dev',
  'typecheck',
  'type-check',
  'start',
  'preview',
  'format',
  'serve',
  'storybook',
  'lhci',
]);

function listMarkdown(dir, rel, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    const r = rel ? rel + '/' + name : name;
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(name) || SKIP_DIRS.has(r)) continue;
      listMarkdown(p, r, acc);
    } else if (name.endsWith('.md') && !SKIP_DIRS.has(r)) acc.push(r);
  }
  return acc;
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const npmScripts = new Set(Object.keys(pkg.scripts));

  const files = listMarkdown(ROOT, '')
    .filter((f) => !SKIP_FILES.has(f))
    .filter((f) => !SKIP_PREFIXES.some((p) => f === p || f.startsWith(p)))
    .sort();

  const problems = [];
  for (const file of files) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const m of text.matchAll(/npm run ([a-z][a-z0-9:_-]+)/g)) {
      const name = m[1].replace(/(--.*|[ `].*)$/, '');
      if (npmScripts.has(name) || GENERIC_NAMES.has(name)) continue;
      problems.push(`${file}: npm run ${name} — no such npm script`);
    }
    for (const m of text.matchAll(/scripts\/[a-z0-9-]+\.js/g)) {
      if (fs.existsSync(path.join(ROOT, m[0]))) continue;
      problems.push(`${file}: ${m[0]} — no such script file`);
    }
  }

  if (problems.length) {
    console.log(`reference-check: ${problems.length} problem(s)`);
    for (const p of problems.slice(0, 40)) console.log(` - ${p}`);
    process.exit(1);
  }
  console.log(
    `reference-check: OK (${files.length} files scanned, ${npmScripts.size} npm scripts known)`,
  );
}

if (require.main === module) main();
module.exports = { GENERIC_NAMES };
