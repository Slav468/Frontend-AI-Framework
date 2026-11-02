// scripts/test/real-agent-resolution.test.js — regressions for host-agent
// command resolution and execution.
//
// Both defects here were found by driving a real agent CLI on Windows, not by
// reading code: a real agent (Cline 3.0.65) was installed and working, yet FAIF
// could not execute it.
//
//   1. detection resolved the extensionless `sh` sibling that npm installs next
//      to `<name>.cmd`; CreateProcess cannot run it (ENOENT).
//   2. even with a correct `.cmd` path, Node refuses to spawn a batch shim
//      without a shell, so the agent stage failed before the process started.
//
// The fixes are agent-agnostic: the suffix order is a platform concern, and the
// ComSpec hop is decided from the resolved file extension.
//
// Run: node --test scripts/test/real-agent-resolution.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const detection = require(path.join(ROOT, 'scripts', 'agent-detection.js'));
const { resolveSpawn, tokenize } = require(path.join(ROOT, 'scripts', 'secure-command.js'));

// A PATH entry that mimics an npm install on Windows: a POSIX `sh` shim plus the
// batch shim that Windows can actually execute.
function npmShimDir() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-shim-'));
    for (const name of ['tool', 'tool.cmd', 'tool.ps1'])
        fs.writeFileSync(path.join(dir, name), '#!/bin/sh\n');
    fs.chmodSync(path.join(dir, 'tool'), 0o755);
    return dir;
}

test('RAR 1: on Windows a real executable extension wins over the extensionless shim', () => {
    const dir = npmShimDir();
    const resolved = detection.findExecutable('tool', {
        platform: 'win32',
        pathValue: dir,
        env: { PATH: dir, PATHEXT: '.COM;.EXE;.BAT;.CMD' },
    });
    assert.equal(path.basename(resolved || ''), 'tool.cmd', `resolved ${resolved}`);
    assert.ok(resolved.toLowerCase().endsWith('.cmd'));
});

test('RAR 2: on POSIX resolution is unchanged (no Windows extensions are considered)', () => {
    // The contract that changed is which extensions are consulted, not how a file
    // is judged executable (that stays platform-native). A `.cmd` alone resolves on
    // Windows and is invisible on POSIX, which is the behaviour CI depends on.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-cmd-only-'));
    fs.writeFileSync(path.join(dir, 'tool.cmd'), '@echo off\r\n');
    const posix = detection.findExecutable('tool', {
        platform: 'linux',
        pathValue: dir,
        env: { PATH: dir },
    });
    assert.equal(posix, null, 'POSIX must not resolve a .cmd shim');
    const win = detection.findExecutable('tool', {
        platform: 'win32',
        pathValue: dir,
        env: { PATH: dir, PATHEXT: '.COM;.EXE;.BAT;.CMD' },
    });
    assert.equal(path.basename(win || ''), 'tool.cmd');
});

test('RAR 3: a .cmd/.bat program is routed through ComSpec on Windows', () => {
    const shim = resolveSpawn('C:\\tools\\agent.cmd', ['--task', 'do it'], {
        platform: 'win32',
        comspec: 'C:\\Windows\\system32\\cmd.exe',
    });
    assert.equal(shim.file, 'C:\\Windows\\system32\\cmd.exe');
    assert.deepEqual(shim.args, ['/d', '/c', 'C:\\tools\\agent.cmd', '--task', 'do it']);
    // the program and its arguments stay separate argv entries: no command string
    // is built, so nothing is re-parsed as shell syntax
    assert.ok(!shim.args.some((a) => typeof a !== 'string'));
    const bat = resolveSpawn('C:\\tools\\agent.BAT', [], { platform: 'win32', comspec: 'cmd.exe' });
    assert.equal(bat.file, 'cmd.exe');
    assert.deepEqual(bat.args, ['/d', '/c', 'C:\\tools\\agent.BAT']);
});

test('RAR 4: real executables and non-Windows hosts are untouched', () => {
    assert.deepEqual(resolveSpawn('C:\\tools\\agent.exe', ['-v'], { platform: 'win32' }), {
        file: 'C:\\tools\\agent.exe',
        args: ['-v'],
    });
    assert.deepEqual(resolveSpawn('/usr/local/bin/cline', ['-v'], { platform: 'darwin' }), {
        file: '/usr/local/bin/cline',
        args: ['-v'],
    });
    assert.deepEqual(resolveSpawn('cline', ['-v'], { platform: 'linux' }), {
        file: 'cline',
        args: ['-v'],
    });
});

test('RAR 5: the routed command still rejects shell metacharacters', () => {
    // Security is not weakened by the ComSpec hop: unsafe syntax is refused first.
    assert.throws(() => tokenize('agent.cmd a & calc'), /UNSAFE_COMMAND_SYNTAX/);
    assert.throws(() => tokenize('agent.cmd a | more'), /UNSAFE_COMMAND_SYNTAX/);
    assert.deepEqual(tokenize('"C:\\Program Files\\x\\agent.cmd" "a task with spaces"'), [
        'C:\\Program Files\\x\\agent.cmd',
        'a task with spaces',
    ]);
});

test(
    'RAR 6: an adapter command whose program is a Windows shim actually runs',
    { skip: process.platform !== 'win32' },
    () => {
        // End-to-end proof of the fix on this host: a .cmd shim is spawned through
        // ComSpec, the argument survives, and the exit code is reported back.
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-cmd-'));
        const script = path.join(dir, 'echo-arg.cmd');
        fs.writeFileSync(script, '@echo off\r\necho ARG=%~1\r\nexit /b 7\r\n');
        const plan = resolveSpawn(script, ['hello world'], { platform: 'win32' });
        const r = spawnSync(plan.file, plan.args, { encoding: 'utf8', timeout: 30000 });
        assert.equal(r.status, 7, `exit code must be reported, stderr: ${r.stderr}`);
        assert.match(r.stdout, /ARG=hello world/);
    },
);
