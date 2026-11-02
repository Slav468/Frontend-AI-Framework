// scripts/validate-parallel.js — the release-gate validator set, run in two phases.
//
// SCOPE: this is the BLOCKING RELEASE GATE (config/release-gates-v1.json), not a
// faster `npm run validate`. It must cover every validator `npm run validate` runs —
// run-tests.js enforces that parity. Its coverage is a deliberate subset ONLY of the
// per-validator invocation style (flags and arguments), never of the check set.
//
// "Parallel" in the filename is historical: every validator here is spawned with
// spawnSync, so both phases execute sequentially. That is intentional — the whole gate
// costs ~2.7 s, and the measured ceiling of real concurrency is ~1.4 s, which does not
// justify the cross-platform spawn machinery. Do not "fix" the name without fixing the
// claim in the header, and do not drop a validator without updating the parity test.
//
// Usage:
//   node scripts/validate-parallel.js          // run the gate, report
//   node scripts/validate-parallel.js --check  // exit 1 on failure (CI mode)
//
// Dependencies: none (pure Node.js, no npm install needed).

const { spawnSync } = require('child_process');
const { resolve } = require('path');
const { cwd } = require('process');

const root = resolve(__dirname, '..');
const scriptsDir = __dirname;
const node = process.execPath;

// Validator definitions:
// - name: display name
// - script: filename in scripts/
// - args: CLI arguments
// - timeout: ms before we give up (default 60s)
// Phase 1 — independent validators. Every one of these MUST also appear in the
// `npm run validate` chain in package.json; the parity test in run-tests.js
// fails the build if a validator is added to one list and not the other.
const VALIDATORS = [
    { name: 'mdcheck', script: 'mdcheck.js', args: [] },
    { name: 'fmcheck', script: 'fmcheck.js', args: [] },
    { name: 'yamlcheck', script: 'yamlcheck.js', args: [] },
    { name: 'simcheck', script: 'simcheck.js', args: [] },
    { name: 'scan-contract', script: 'scan-contract.js', args: [] },
    { name: 'linkcheck', script: 'linkcheck.js', args: [] },
    { name: 'stylecheck', script: 'stylecheck.js', args: [] },
    { name: 'workspace', script: 'workspace-check.js', args: [] },
    { name: 'evals', script: 'evals-check.js', args: [] },
    { name: 'evals-stale', script: 'evals-staleness.js', args: [] },
    { name: 'regression', script: 'regression.js', args: ['validate'] },
    { name: 'dependency-guardrail', script: 'dependency-guardrail.js', args: [] },
    { name: 'usage-sync', script: 'usage-sync-check.js', args: [] },
];

// Phase 2 — these resolve references and read the whole-repo inventory, so they run
// after phase 1 regardless of the gate's own sequencing.
const SEQUENTIAL = [
    { name: 'refscheck', script: 'refscheck.js', args: ['.', 'root'] },
    { name: 'coverage', script: 'coverage.js', args: ['--check'] },
    { name: 'count', script: 'count.js', args: ['--check'] },
];

function runValidator(v) {
    const start = Date.now();
    const r = spawnSync(node, [resolve(scriptsDir, v.script), ...v.args], {
        cwd: root,
        encoding: 'utf8',
        timeout: 60000,
    });
    const elapsed = Date.now() - start;
    const passed = r.status === 0;
    const status = passed ? '✓' : '✗';
    console.log(`  ${status} ${v.name.padEnd(14)} (${elapsed}ms)`);
    if (!passed && r.stderr) process.stderr.write(r.stderr);
    if (!passed && r.stdout) process.stderr.write(r.stdout);
    return passed;
}

const isCheck = process.argv.includes('--check');

console.log(
    `⚡ Release-gate validation (${VALIDATORS.length} phase-1 + ${SEQUENTIAL.length} phase-2, sequential)\n`,
);

// -- Phase 1: independent validators -----------------------------------
console.log('-- Phase 1: independent validators --');
const parallelResults = VALIDATORS.map((v) => runValidator(v));
const parallelPassed = parallelResults.every(Boolean);

// -- Phase 2: reference + inventory validators ---------------------------
console.log('\n-- Phase 2: reference + inventory validators --');
const sequentialResults = SEQUENTIAL.map((v) => runValidator(v));
const sequentialPassed = sequentialResults.every(Boolean);

// ── Summary ──────────────────────────────────────────────────────────────
const allPassed = parallelPassed && sequentialPassed;
const total = VALIDATORS.length + SEQUENTIAL.length;
const failed =
    parallelResults.filter((r) => !r).length + sequentialResults.filter((r) => !r).length;

console.log(`\n── Summary: ${total} validators, ${failed} failed ──`);
if (allPassed) {
    console.log('✅ All validators passed.');
} else {
    console.log(`❌ ${failed} validator(s) failed.`);
}

if (isCheck) process.exit(allPassed ? 0 : 1);
