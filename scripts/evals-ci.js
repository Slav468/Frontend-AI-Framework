// evals-ci.js — CI gate for the eval reports in docs/evals/results/.
//
// Usage:
//   node scripts/evals-ci.js                 # report, exit 0 on green
//   node scripts/evals-ci.js --json          # machine-readable report
//   node scripts/evals-ci.js --threshold=0.8 # score threshold (0..1)
//   node scripts/evals-ci.js --ignore-unverified
//
// The gate fails when:
//   1. the eval catalog (docs/evals/) is invalid — node scripts/evals-check.js;
//   2. reports are stale or unverified — node scripts/evals-staleness.js --strict;
//   3. the latest verified score of an eval is below the threshold.
// Unverified reports are ignored by step 3 unless --ignore-unverified is used.

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const node = process.execPath;
const { parseProvenance, parseScore } = require(
    path.join(__dirname, 'shared', 'eval-provenance.js'),
);

function parseArgs(argv) {
    const opts = { root: null, json: false, threshold: 0.8, ignoreUnverified: false };
    for (const a of argv) {
        if (a === '--json') {
            opts.json = true;
        } else if (a.startsWith('--threshold=')) {
            const v = Number(a.slice('--threshold='.length));
            if (!Number.isFinite(v) || v < 0 || v > 1) {
                console.error(`evals-ci: --threshold must be in [0, 1], got ${a}`);
                process.exit(1);
            }
            opts.threshold = v;
        } else if (a === '--ignore-unverified') {
            opts.ignoreUnverified = true;
        } else if (!opts.root) {
            opts.root = a;
        } else {
            console.error(`evals-ci: unexpected argument: ${a}`);
            process.exit(1);
        }
    }
    if (!opts.root) opts.root = path.join(__dirname, '..');
    return {
        root: path.resolve(opts.root),
        json: opts.json,
        threshold: opts.threshold,
        ignoreUnverified: opts.ignoreUnverified,
    };
}

function runGate(root, name, args = []) {
    const r = spawnSync(node, [path.join(root, 'scripts', name), ...args], {
        cwd: root,
        encoding: 'utf8',
    });
    return { name, status: r.status, stdout: r.stdout || '', stderr: r.stderr || '' };
}

function analyzeResults(root) {
    const resultsDir = path.join(root, 'docs', 'evals', 'results');
    const files = fs.existsSync(resultsDir)
        ? fs
              .readdirSync(resultsDir)
              .filter((f) => f.endsWith('.md'))
              .sort()
        : [];
    const rows = [];
    for (const file of files) {
        const text = fs.readFileSync(path.join(resultsDir, file), 'utf8');
        const prov = parseProvenance(text);
        rows.push({ file, score: parseScore(text), valid: prov.valid, reason: prov.reason });
    }
    return rows;
}

function latestPerEval(rows) {
    const byEval = new Map();
    for (const r of rows) {
        const m = r.file.match(/^(EVAL-\d+)-/);
        if (!m) continue;
        const id = m[1];
        if (!byEval.has(id) || r.file > byEval.get(id).file) byEval.set(id, r);
    }
    return byEval;
}

/** Eval ids the staleness gate marked as [STALE] in its report. */
function staleEvalIds(stdout) {
    const ids = [];
    const re = /^\s*\[STALE\]\s+(EVAL-\d+)/gm;
    let m;
    while ((m = re.exec(stdout || '')) !== null) ids.push(m[1]);
    return ids;
}

function buildReport(opts) {
    const failures = [];
    const notes = [];
    const root = opts.root;

    const catalog = runGate(root, 'evals-check.js');
    if (catalog.status !== 0) {
        failures.push({
            gate: 'catalog',
            file: 'scripts/evals-check.js',
            stdout: catalog.stdout,
            stderr: catalog.stderr,
        });
    }

    const staleness = runGate(root, 'evals-staleness.js', ['--strict']);
    if (staleness.status !== 0) {
        failures.push({
            gate: 'staleness',
            kind: 'stale-or-unverified',
            // The eval ids are structured, not just a blob of output: a CI consumer
            // must be able to name which evals need a fresh run.
            evals: staleEvalIds(staleness.stdout),
            stdout: staleness.stdout,
            stderr: staleness.stderr,
        });
    }

    const rows = analyzeResults(root);
    const latest = latestPerEval(rows);
    for (const [id, r] of latest) {
        if (opts.ignoreUnverified && !r.valid) {
            notes.push(`${id}: newest result is unverified — ignored`);
            continue;
        }
        if (!r.valid) {
            failures.push({
                gate: 'score',
                eval: id,
                file: r.file,
                reason: r.reason,
                kind: 'unverified',
            });
            continue;
        }
        if (r.score && r.score.total > 0) {
            const ratio = r.score.have / r.score.total;
            if (ratio < opts.threshold) {
                failures.push({
                    gate: 'score',
                    eval: id,
                    file: r.file,
                    score: `${r.score.have}/${r.score.total}`,
                    threshold: `${Math.round(opts.threshold * 100)}%`,
                    kind: 'below-threshold',
                });
            } else {
                notes.push(
                    `${id}: ${r.score.have}/${r.score.total} above ${Math.round(opts.threshold * 100)}% (${r.file})`,
                );
            }
        } else if (r.valid) {
            notes.push(`${id}: no score recorded (${r.file})`);
        }
    }
    if (rows.length === 0)
        notes.push('no eval results yet — run `node scripts/run-evals.js EVAL-XX` first');

    return { ok: failures.length === 0, threshold: opts.threshold, failures, notes };
}

function main() {
    const opts = parseArgs(process.argv.slice(2));
    const report = buildReport(opts);

    if (opts.json) {
        process.stdout.write(JSON.stringify(report) + '\n');
        process.exit(report.ok ? 0 : 1);
        return;
    }

    if (report.ok) {
        console.log('evals-ci: OK — ' + report.notes.join('; '));
        return;
    }

    console.error(`evals-ci: FAIL — ${report.failures.length} problem(s):`);
    for (const f of report.failures) {
        if (f.gate === 'catalog') {
            console.error(`  - ${f.gate} ${f.file}`);
        } else if (f.gate === 'staleness') {
            const ids = f.evals && f.evals.length ? f.evals.join(', ') : 'unknown';
            console.error(`  - ${f.gate} ${f.kind} — ${ids}`);
        } else {
            console.error(`  - ${f.gate} ${f.eval}/${f.file}`);
        }
        if (f.reason) console.error(`    reason: ${f.reason}`);
        if (f.kind === 'below-threshold')
            console.error(`    score: ${f.score} below threshold ${f.threshold}`);
    }
    for (const n of report.notes) console.log(`  - ${n}`);
    process.exit(1);
}

if (require.main === module) main();
