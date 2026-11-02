#!/usr/bin/env node
// Retention for eval results: keep only the last N result files per eval.
// Called automatically after `npm run evals:run`. Root: FAIF_ROOT or cwd.
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.env.FAIF_ROOT || process.cwd();
const RESULTS_DIR = path.join(ROOT, 'docs', 'evals', 'results');

/** Results directory for a given framework root. */
function resultsDir(root) {
    return path.join(root, 'docs', 'evals', 'results');
}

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

/**
 * Prune old results.
 *
 * @param {number} keep      how many result files to keep per eval id
 * @param {string} [root]    framework root; defaults to FAIF_ROOT or cwd
 * @returns {{deleted: string[], kept: number}}
 */
function prune(keep, root = ROOT) {
    const dir = resultsDir(root);
    if (!fs.existsSync(dir)) return { deleted: [], kept: 0 };
    const files = fs
        .readdirSync(dir)
        .filter((f) => /^EVAL-\d+-\d{4}-\d{2}-\d{2}\.md$/.test(f))
        .map((f) => {
            const p = path.join(dir, f);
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

/** Print the retention report for a prune() result. */
function report(result, keep) {
    if (result.deleted.length === 0) {
        console.log(`evals: retention OK (keep=${keep}, nothing to prune)`);
    } else {
        console.log(
            `evals: retention keep=${keep}, pruned ${result.deleted.length} old result(s):`,
        );
        for (const f of result.deleted) console.log(`  - ${f}`);
    }
    console.log(`evals: ${result.kept} result file(s) retained`);
}

function main() {
    const keep = parseArgs(process.argv);
    const result = prune(keep);
    report(result, keep);
}

module.exports = { prune, report, resultsDir, RESULTS_DIR };

if (require.main === module) main();
