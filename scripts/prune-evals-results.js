#!/usr/bin/env node
// Retention for eval results: keep only the last N result files per eval.
// Called automatically after `npm run evals:run`. Root: FAIF_ROOT or cwd.
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.env.FAIF_ROOT || process.cwd();
const RESULTS_DIR = path.join(ROOT, 'docs', 'evals', 'results');

// keep = N most recent result files per eval id (by mtime, tiebreak by name)
function parseArgs(argv) {
  const keepIdx = argv.indexOf('--keep');
  let keep = 3;
  if (keepIdx !== -1 && argv[keepIdx + 1]) {
    const n = parseInt(argv[keepIdx + 1], 10);
    if (Number.isFinite(n) && n > 0) keep = n;
  }
  return keep;
}

function prune(keep) {
  if (!fs.existsSync(RESULTS_DIR)) return { deleted: [], kept: 0 };
  const files = fs
    .readdirSync(RESULTS_DIR)
    .filter((f) => /^EVAL-\d+-\d{4}-\d{2}-\d{2}\.md$/.test(f))
    .map((f) => {
      const p = path.join(RESULTS_DIR, f);
      return { file: f, path: p, mtime: fs.statSync(p).mtimeMs };
    });

  // group by eval id (EVAL-01, EVAL-02, ...)
  const groups = new Map();
  for (const f of files) {
    const id = f.file.slice(0, f.file.indexOf('-', 5)); // "EVAL-01"
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(f);
  }

  const deleted = [];
  let kept = 0;
  for (const [, group] of groups) {
    group.sort((a, b) => b.mtime - a.mtime || b.file.localeCompare(a.file));
    kept += Math.min(group.length, keep);
    for (const f of group.slice(keep)) {
      fs.unlinkSync(f.path);
      deleted.push(f.file);
    }
  }
  return { deleted, kept };
}

function main() {
  const keep = parseArgs(process.argv);
  const { deleted, kept } = prune(keep);
  if (deleted.length === 0) {
    console.log(`evals: retention OK (keep=${keep}, nothing to prune)`);
  } else {
    console.log(`evals: retention keep=${keep}, pruned ${deleted.length} old result(s):`);
    for (const f of deleted) console.log(`  - ${f}`);
  }
  console.log(`evals: ${kept} result file(s) retained`);
}

module.exports = { prune, RESULTS_DIR };

if (require.main === module) main();
