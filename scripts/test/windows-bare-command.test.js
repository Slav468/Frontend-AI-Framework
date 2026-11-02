// scripts/test/windows-bare-command.test.js — a registry stores a logical agent
// command; the runtime resolves the executable the OS can actually run.
//
// The failure this locks: on Windows a bare name such as `cline` is not executable.
// An npm global directory holds `cline` (a POSIX `sh` shim CreateProcess cannot
// run), `cline.cmd` and `cline.ps1` side by side, so spawning the bare name fails
// with ENOENT — the agent CLI was installed and working, and the runtime still
// could not start it. The registry must stay agent-agnostic and OS-independent, so
// the resolution belongs to the spawn layer, not to the registry.
//
// What is locked:
//   W1        a bare Windows command resolves to the real executable (any host)
//   W1-spawn  that resolved shim actually runs (Windows only — needs cmd.exe)
//   W1b       a real .exe on PATH wins the bare name and needs no ComSpec hop
//   W2        a name that already carries an extension is never doubled
//   W3        POSIX resolution is untouched — no Windows extensions leak in
//   W4        an unresolvable command keeps the error contract (no false success)
//   W5        resolution does not weaken the metacharacter rules
//   W6        the installed real agent CLI starts (Windows only, skipped elsewhere)
//
// The resolution contract and the process launch are deliberately separate tests.
// Resolution is platform-injected and runs everywhere, so CI on Linux still proves
// the Windows mapping; only the launch needs a real `cmd.exe` and is skipped
// honestly where there is none.
//
// Run: node --test scripts/test/windows-bare-command.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const { resolveSpawn, tokenize } = require(path.join(ROOT, 'scripts', 'secure-command.js'));

const WINDOWS = { platform: 'win32', comspec: 'C:\\Windows\\system32\\cmd.exe' };
const winEnv = (dir) => ({ pathValue: dir, env: { PATH: dir, PATHEXT: '.COM;.EXE;.BAT;.CMD' } });

// A PATH directory shaped like an npm global dir: the extensionless POSIX shim,
// the real `.cmd` next to it, and a `.ps1` that PATHEXT does not consult.
function npmLikeDir() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-winpath-'));
    fs.writeFileSync(path.join(dir, 'agent'), '#!/bin/sh\nexit 0\n', 'utf8');
    fs.writeFileSync(
        path.join(dir, 'agent.cmd'),
        '@echo off\r\necho AGENT=%~1\r\nexit /b 5\r\n',
        'utf8',
    );
    fs.writeFileSync(path.join(dir, 'agent.ps1'), '# powershell shim\n', 'utf8');
    return dir;
}

test('W1: a bare Windows command resolves to the real executable', () => {
    // The resolution contract, exercised on any host: the platform is injected, so
    // this asserts the Windows semantics without needing a Windows machine. A `.cmd`
    // outranks the extensionless shim, and the program plus its arguments stay
    // separate argv entries — no command string is built.
    const dir = npmLikeDir();
    const plan = resolveSpawn('agent', ['hello world'], { ...WINDOWS, ...winEnv(dir) });
    assert.equal(plan.file, WINDOWS.comspec, 'a .cmd is routed through ComSpec');
    assert.deepEqual(plan.args, ['/d', '/c', path.join(dir, 'agent.cmd'), 'hello world']);
    assert.ok(!plan.args.some((a) => typeof a !== 'string'), 'arguments must stay discrete');
    // the extensionless shim and the .ps1 are not executable answers on Windows
    assert.ok(!plan.args[2].endsWith('.ps1'), 'PATHEXT does not include .ps1');
    assert.ok(path.basename(plan.args[2]) !== 'agent', 'the extensionless shim must not win');
});

test(
    'W1-spawn: the resolved shim actually runs on Windows',
    { skip: process.platform !== 'win32' },
    () => {
        // Requires a real `cmd.exe`; on other platforms the resolution above is the
        // contract that can be checked, and this part is honestly skipped.
        const dir = npmLikeDir();
        const plan = resolveSpawn('agent', ['hello world'], { ...WINDOWS, ...winEnv(dir) });
        const r = spawnSync(plan.file, plan.args, { encoding: 'utf8', timeout: 30000 });
        assert.equal(
            r.status,
            5,
            `the resolved shim must run and report its exit code, stderr: ${r.stderr}`,
        );
        assert.match(r.stdout, /AGENT=hello world/);
    },
);

test('W1b: a real .exe on PATH wins the bare name and needs no ComSpec hop', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-winexe-'));
    fs.writeFileSync(path.join(dir, 'tool.exe'), '', 'utf8');
    const plan = resolveSpawn('tool', [], { ...WINDOWS, ...winEnv(dir) });
    assert.equal(path.basename(plan.file).toLowerCase(), 'tool.exe', 'an .exe is spawned directly');
    assert.ok(!plan.args.includes('/c'), 'a real executable must not be routed through cmd.exe');
});

test('W2: a name that already carries an extension is never doubled', () => {
    assert.deepEqual(resolveSpawn('agent.cmd', ['-v'], { ...WINDOWS, pathValue: '/nowhere' }), {
        file: WINDOWS.comspec,
        args: ['/d', '/c', 'agent.cmd', '-v'],
    });
    assert.deepEqual(resolveSpawn('C:\\tools\\agent.exe', ['-v'], WINDOWS), {
        file: 'C:\\tools\\agent.exe',
        args: ['-v'],
    });
    assert.deepEqual(
        resolveSpawn('C:\\tools\\agent.BAT', [], { platform: 'win32', comspec: 'cmd.exe' }),
        {
            file: 'cmd.exe',
            args: ['/d', '/c', 'C:\\tools\\agent.BAT'],
        },
    );
});

test('W3: POSIX resolution is untouched', () => {
    // No Windows extensions may be consulted, and a bare name stays a bare name.
    assert.deepEqual(resolveSpawn('cline', ['-v'], { platform: 'linux' }), {
        file: 'cline',
        args: ['-v'],
    });
    assert.deepEqual(resolveSpawn('cline', ['-v'], { platform: 'darwin' }), {
        file: 'cline',
        args: ['-v'],
    });
    assert.deepEqual(resolveSpawn('/usr/local/bin/cline', ['-v'], { platform: 'darwin' }), {
        file: '/usr/local/bin/cline',
        args: ['-v'],
    });
    if (process.platform !== 'win32')
        assert.deepEqual(resolveSpawn('agent', []), { file: 'agent', args: [] });
});

test('W4: an unresolvable command keeps the error contract and never fakes success', () => {
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-nopath-'));
    const plan = resolveSpawn('definitely-not-installed', [], { ...WINDOWS, ...winEnv(empty) });
    assert.deepEqual(
        plan,
        { file: 'definitely-not-installed', args: [] },
        'an unresolvable name is handed back unchanged',
    );
    const r = spawnSync(plan.file, plan.args, { encoding: 'utf8', timeout: 30000 });
    assert.equal(r.status, null);
    assert.ok(r.error, 'a missing executable must report an error, not a zero exit');
});

test('W5: resolution does not weaken the metacharacter rules', () => {
    assert.throws(() => tokenize('agent a & calc'), /UNSAFE_COMMAND_SYNTAX/);
    assert.throws(() => tokenize('agent a | more'), /UNSAFE_COMMAND_SYNTAX/);
    assert.throws(() => tokenize('agent a; calc'), /UNSAFE_COMMAND_SYNTAX/);
    // Resolution happens after tokenising, so an unsafe command never reaches it.
    const dir = npmLikeDir();
    assert.throws(() => {
        const [file, ...rest] = tokenize('agent a & calc');
        resolveSpawn(file, rest, { ...WINDOWS, ...winEnv(dir) });
    }, /UNSAFE_COMMAND_SYNTAX/);
    // a quoted Windows path with spaces survives tokenising intact
    assert.deepEqual(tokenize('"C:\\Program Files\\x\\agent.cmd" "a task with spaces"'), [
        'C:\\Program Files\\x\\agent.cmd',
        'a task with spaces',
    ]);
});

test(
    'W6: the installed real agent CLI now starts through the spawn layer',
    { skip: process.platform !== 'win32' },
    () => {
        // Live proof on this host. Before the fix this call was ENOENT: the CLI was
        // installed and working, and the runtime still could not start it.
        const plan = resolveSpawn('cline', ['--version']);
        assert.equal(
            path.basename(plan.args[2] || '').toLowerCase(),
            'cline.cmd',
            `a bare registered command must resolve to its shim, got ${JSON.stringify(plan)}`,
        );
        const r = spawnSync(plan.file, plan.args, { encoding: 'utf8', timeout: 120000 });
        assert.equal(r.status, 0, `the installed agent CLI must start, stderr: ${r.stderr}`);
        assert.match(r.stdout, /\d+\.\d+\.\d+/, 'the CLI must report its version');
    },
);
