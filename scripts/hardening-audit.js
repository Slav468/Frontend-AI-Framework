#!/usr/bin/env node
const { spawnSync } = require('child_process');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const gates = [
    ['security', 'security-audit.js'],
    ['resource', 'resource-limits.js'],
    ['architecture', 'architecture-audit.js'],
    ['large-repo', 'large-repo-smoke.js'],
    ['integration', 'integration-suite.js'],
];
// A gate that crashed and a gate that ran and legitimately failed both exit 1, so
// "status: FAIL" alone could not tell them apart — the only trace was a stack
// trace buried in stderr that a reader had to decode by hand. These gates print
// their verdict as JSON on stdout, so a stack frame in stderr means the gate did
// not finish. Either way the aggregate stays fail-closed; what changes is that
// the report can now say which of the two happened.
const crashedStderr = (text) => /^\s+at\s+\S+:\d+:\d+/m.test(text || '');
const results = [];
for (const [name, script] of gates) {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', script)], {
        cwd: ROOT,
        encoding: 'utf8',
    });
    const couldNotRun = Boolean(r.error) || Boolean(r.signal) || crashedStderr(r.stderr);
    results.push({
        name,
        status: couldNotRun ? 'ERROR' : r.status === 0 ? 'PASS' : 'FAIL',
        ran: !couldNotRun,
        stdout: r.stdout.trim().slice(-4000),
        stderr: r.stderr.trim().slice(-2000),
    });
}
const pass = results.every((x) => x.status === 'PASS');
console.log(
    JSON.stringify({ schemaVersion: 1, status: pass ? 'PASS' : 'FAIL', gates: results }, null, 2),
);
process.exit(pass ? 0 : 1);
