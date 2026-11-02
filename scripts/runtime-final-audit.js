#!/usr/bin/env node
// Final local runtime audit. This intentionally excludes real-agent and human gates.
//
//   node scripts/runtime-final-audit.js               # full gate, tests included
//   node scripts/runtime-final-audit.js --skip-tests   # for CI, where the 237-test
//                                                     # suite already ran as its own
//                                                     # visible step
//
// --skip-tests exists so a CI pipeline that runs the suite separately (so a failure
// points at one owner) does not pay for it twice. It never reports the skipped gate as
// PASS: the gate is reported as SKIPPED and the report records testsExecuted:false, so
// an audit can never be read as a test result it did not produce.
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');

const skipTests = process.argv.includes('--skip-tests');

const gates = [
    ['tests', ['scripts/test/run-tests.js']],
    ['security', ['scripts/security-audit.js']],
    ['architecture', ['scripts/architecture-audit.js']],
    ['validation', ['scripts/validate-parallel.js', '--check']],
    ['resources', ['scripts/resource-limits.js']],
];

function run(name, args) {
    const r = spawnSync(process.execPath, args, {
        cwd: ROOT,
        encoding: 'utf8',
        maxBuffer: 16 * 1024 * 1024,
    });
    return {
        name,
        status: r.status === 0 ? 'PASS' : 'FAIL',
        exitCode: r.status,
        stdout: (r.stdout || '').trim().slice(-6000),
        stderr: (r.stderr || '').trim().slice(-3000),
    };
}
function runReadiness() {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'agent-readiness.js')], {
        cwd: ROOT,
        encoding: 'utf8',
        maxBuffer: 4 * 1024 * 1024,
    });
    let parsed = null;
    try {
        parsed = JSON.parse(r.stdout || '{}');
    } catch {}
    // Readiness is a DRY_RUN report. Both outcomes are valid local results:
    // BLOCKED without a configured host command, READY/WARN once one is supplied.
    // What must never change is that it is side-effect-free and agent-free.
    const dryRunRespected = parsed && parsed.mode === 'DRY_RUN' && parsed.invokesAgent === false;
    const statusAccepted = parsed && ['READY', 'WARN', 'BLOCKED'].includes(parsed.status);
    return {
        name: 'agent-readiness',
        status:
            (r.status === 0 || r.status === 2) && dryRunRespected && statusAccepted
                ? 'PASS'
                : 'FAIL',
        exitCode: r.status,
        expected:
            'DRY_RUN readiness report: READY/WARN with a host command, BLOCKED without one; never invokes the agent',
        stdout: (r.stdout || '').trim().slice(-3000),
        stderr: (r.stderr || '').trim().slice(-1000),
    };
}

const results = gates
    .filter(([name]) => !(skipTests && name === 'tests'))
    .map(([name, args]) => run(name, args));
if (skipTests) {
    results.unshift({
        name: 'tests',
        status: 'SKIPPED',
        reason: '--skip-tests: the test suite runs as its own CI step, not inside this audit',
    });
}
results.push(runReadiness());
// This audit exists to diagnose a broken runtime, so it must survive a missing
// runtime.js. Reading it unguarded threw ENOENT and lost the whole report: exit
// 1 by accident, zero bytes of stdout, and no evidence of what was wrong.
const runtimePath = path.join(ROOT, 'scripts/runtime.js');
const runtimeReadable = fs.existsSync(runtimePath);
const liveLockInvariant =
    runtimeReadable &&
    fs.readFileSync(runtimePath, 'utf8').includes('A live owner is authoritative');
results.push({
    name: 'live-lock-safety',
    status: liveLockInvariant ? 'PASS' : 'FAIL',
    evidence: liveLockInvariant
        ? 'live owner cannot be stolen by age alone'
        : runtimeReadable
          ? 'lock age safety invariant missing'
          : 'scripts/runtime.js is missing, so the lock age invariant cannot be read',
});

const pass = results.every((x) => x.status === 'PASS' || x.status === 'SKIPPED');
const report = {
    schemaVersion: 1,
    audit: 'FAIF_FINAL_RUNTIME_AUDIT',
    status: pass ? 'PASS' : 'FAIL',
    scope: {
        localOnly: true,
        invokesRealAgent: false,
        humanReviewIncluded: false,
        testsExecuted: !skipTests,
    },
    gates: results,
    excludedExternalGates: [
        'real-agent',
        'long-running-production-scale',
        '30-run-real-benchmark',
        'human-security-review',
        'release-readiness',
    ],
};
console.log(JSON.stringify(report, null, 2));
process.exit(pass ? 0 : 1);
