#!/usr/bin/env node
// Deterministic long-running runtime harness. It exercises runtime ownership,
// timeout boundaries, and completion without invoking a real coding agent.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { run } = require('./runtime');

const ROOT = path.resolve(__dirname, '..');
const durationMs = Number(
    (process.argv.find((a) => a.startsWith('--duration-ms=')) || '').split('=')[1] || 2500,
);
const staleMs = Number(
    (process.argv.find((a) => a.startsWith('--stale-ms=')) || '').split('=')[1] || 500,
);
const task = 'Long-running runtime ownership fixture';

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

async function main() {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-runtime-long-run-'));
    const fixture = path.join(ROOT, 'scripts', 'runtime-long-run-fixture.js');
    const implementCommand = `"${process.execPath}" ${fixture} --duration-ms=${durationMs}`;
    const childScript = `const { run } = require(${JSON.stringify(path.join(ROOT, 'scripts', 'runtime.js'))}); run(${JSON.stringify(tmp)}, ${JSON.stringify(task)}, { implementCommand: ${JSON.stringify(implementCommand)}, lockStaleMs: ${staleMs}, maxAttempts: 1 }).then(r => { console.log(JSON.stringify(r)); process.exit(r.status === 'PASS' ? 0 : 1); }).catch(e => { console.error(e.message); process.exit(1); });`;

    const startedAt = Date.now();
    const first = require('child_process').spawn(process.execPath, ['-e', childScript], {
        cwd: ROOT,
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    first.stdout.on('data', (b) => {
        stdout += b.toString();
    });
    first.stderr.on('data', (b) => {
        stderr += b.toString();
    });

    const lockFile = path.join(tmp, '.faif', 'runtime.lock');
    const deadline = Date.now() + 5000;
    while (!fs.existsSync(lockFile) && Date.now() < deadline)
        await new Promise((r) => setTimeout(r, 25));
    assert(fs.existsSync(lockFile), 'long-running fixture did not acquire runtime lock');

    let contenderError = null;
    try {
        await run(tmp, 'Concurrent long-running contender', {
            implementCommand: `"${process.execPath}" ${fixture} --duration-ms=1`,
            lockStaleMs: staleMs,
            maxAttempts: 1,
            force: true,
        });
    } catch (e) {
        contenderError = e;
    }
    assert(
        contenderError && /RUNTIME_BUSY/.test(contenderError.message),
        `expected RUNTIME_BUSY, got ${contenderError?.message || 'no error'}`,
    );

    const exitCode = await new Promise((resolve) => first.on('close', resolve));
    const elapsedMs = Date.now() - startedAt;
    let result = null;
    try {
        result = JSON.parse(stdout.trim().split('\n').filter(Boolean).at(-1));
    } catch {}
    assert(exitCode === 0, `long-running owner exited ${exitCode}: ${stderr}`);
    assert(result?.status === 'PASS', `long-running owner status ${result?.status || 'missing'}`);
    assert(
        elapsedMs >= durationMs,
        `fixture completed too early: ${elapsedMs}ms < ${durationMs}ms`,
    );
    assert(!fs.existsSync(lockFile), 'runtime lock remained after long-running completion');
    assert(
        fs.existsSync(path.join(tmp, '.faif', 'runtime-integrity.json')),
        'runtime integrity manifest missing',
    );

    const report = {
        schemaVersion: 1,
        audit: 'FAIF_LONG_RUNNING_RUNTIME_HARNESS',
        status: 'PASS',
        invokesRealAgent: false,
        durationMs,
        staleMs,
        elapsedMs,
        assertions: [
            'live owner remains authoritative beyond stale threshold',
            'concurrent contender is blocked with RUNTIME_BUSY',
            'owner completes successfully after prolonged command execution',
            'runtime lock is released after completion',
            'terminal integrity manifest is produced',
        ],
    };
    console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => {
    console.error(e.message);
    process.exit(1);
});
