// scripts/test/agent-fallback-security.test.js — the agent fallback must never let
// task/handoff text be parsed by a shell.
//
// The failure this locks: `agent-fallback.execute` built ONE command string
// (`command.replaceAll('{task}', task)`) and handed it to
// `spawn(command, { shell: true })`. A shell re-parses that string, so any
// metacharacter carried by the task or the handoff became a second command.
// Every other FAIF execution path (implementation, rework, host agent) already
// went through `secure-command.tokenize` + `resolveSpawn` + `spawnSync(file,
// args)`; the fallback was the lone `shell: true` outlier in the runtime.
//
// What is locked:
//   S1  no `shell: true` anywhere in the fallback source (static guard)
//   S2  the spawn receives (file, args, options) — a program plus argv, never a
//       string, and options carry no `shell` key
//   S3  an ordinary task survives as one literal argument (semantics preserved)
//   S4  task/handoff with ; | & > < ` $() && || is passed through verbatim and
//       starts no second process
//   S5  the marker-file payload proves non-execution: a real agent stub records
//       the argv it received, and the injected side effect never happens
//   S6  a command *template* that smuggles an unquoted metacharacter still fails
//       closed with UNSAFE_COMMAND_SYNTAX (no execution)
//   S7  Windows: a `.cmd` agent still resolves through the ComSpec hop, and
//       argument boundaries survive the hop
//   S8  the public contract is unchanged: status/exitCode/stdout/stderr shape
//
// Everything runs inside a throwaway temp workspace; no test writes outside it.
//
// Run: node --test scripts/test/agent-fallback-security.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const fallback = require(path.join(SCRIPTS, 'agent-fallback.js'));
const { resolveSpawn, tokenize } = require(path.join(SCRIPTS, 'secure-command.js'));

const NODE = process.execPath;

// A throwaway project. `agent-fallback` reads the active agent from the project,
// so an empty dir with no agent selection is what exercises the real fallback.
function makeProject() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-fallback-sec-'));
    fs.writeFileSync(
        path.join(root, 'package.json'),
        JSON.stringify({ name: 'fixture', private: true }),
        'utf8',
    );
    return root;
}

// An "agent" that writes every argv entry it received to argv.txt. It never
// interprets anything: if a metacharacter had been consumed by a shell, it would
// have arrived here as a missing, split or extra argument — or the injected
// command would have run and written its own marker file.
function recordingAgent(root) {
    const argvFile = path.join(root, 'argv.txt');
    const marker = path.join(root, 'AGENT-RAN.txt');
    const script = [
        "const fs=require('fs');",
        'fs.writeFileSync(process.env.FAIF_ARGV_FILE, JSON.stringify(process.argv.slice(1)));',
        "fs.writeFileSync(process.env.FAIF_MARKER, 'ran');",
        'process.exit(0);',
    ].join('');
    return {
        argvFile,
        marker,
        command: `"${NODE}" -e "${script.replace(/"/g, '\\"')}" "{task}" "{handoff}"`,
        env: { ...process.env, FAIF_ARGV_FILE: argvFile, FAIF_MARKER: marker },
    };
}

// Drives the real execute() with a spawnSync that mirrors runtime.js exactly.
function runFallback(root, task, handoff, command) {
    const agent = recordingAgent(root);
    const result = fallback.execute(
        root,
        task,
        'primary-command-that-failed',
        [{ id: 'secondary-agent', command: command || agent.command }],
        handoff,
        (file, args, options) => spawnSync(file, args, { ...options, env: agent.env }),
    );
    const received = fs.existsSync(agent.argvFile)
        ? JSON.parse(fs.readFileSync(agent.argvFile, 'utf8'))
        : null;
    return { result, received, marker: agent.marker, root };
}

test('S1: the fallback source contains no shell-based spawn', () => {
    const source = fs.readFileSync(path.join(SCRIPTS, 'agent-fallback.js'), 'utf8');
    // Strip comments so the security note that names `shell: true` cannot satisfy
    // the guard, and so a real usage would be caught on a code line.
    const code = source
        .split('\n')
        .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
        .join('\n');
    assert.doesNotMatch(code, /shell\s*:\s*true/, 'agent-fallback must not spawn through a shell');
    assert.doesNotMatch(code, /\bexec(Sync)?\s*\(/, 'agent-fallback must not use the exec family');
});

test('S2: execute() hands the spawn a program plus argv, and no shell option', () => {
    const root = makeProject();
    let captured = null;
    const result = fallback.execute(
        root,
        'Fix the widget',
        'failed-command',
        [{ id: 'secondary-agent', command: `"${NODE}" -e "process.exit(0)" "{task}"` }],
        'handoff text',
        (file, args, options) => {
            captured = { file, args, options };
            return { status: 0, stdout: '', stderr: '' };
        },
    );
    assert.equal(result.status, 'PASS');
    assert.equal(
        typeof captured.file,
        'string',
        'the spawn must receive a program, not a command string',
    );
    assert.ok(Array.isArray(captured.args), 'arguments must arrive as an argv array');
    assert.equal(captured.options.shell, undefined, 'no shell flag may be set');
    assert.equal(captured.options.cwd, root, 'cwd semantics are preserved');
    assert.equal(captured.options.encoding, 'utf8');
    assert.equal(captured.options.maxBuffer, 8 * 1024 * 1024, 'maxBuffer semantics are preserved');
});

test('S3: an ordinary task still reaches the agent as one argument', () => {
    const root = makeProject();
    const { result, received } = runFallback(root, 'Fix the login button', 'some handoff');
    assert.equal(result.status, 'PASS');
    assert.equal(result.exitCode, 0);
    assert.deepEqual(received, ['Fix the login button', 'some handoff']);
});

test('S4/S5: shell metacharacters in task and handoff are inert', () => {
    const payloads = [
        'Fix a; touch PWNED.txt bug',
        'Fix a | touch PWNED.txt bug',
        'Fix a & touch PWNED.txt bug',
        'Fix a > PWNED.txt bug',
        'Fix a < PWNED.txt bug',
        'Fix a `touch PWNED.txt` bug',
        'Fix a $(touch PWNED.txt) bug',
        'Fix a && touch PWNED.txt bug',
        'Fix a || touch PWNED.txt bug',
    ];
    for (const payload of payloads) {
        const { result, received, marker, root } = runFallback(
            makeProject(),
            payload,
            'handoff; touch PWNED2.txt',
        );
        assert.equal(
            result.status,
            'PASS',
            `agent must still run for payload ${JSON.stringify(payload)}`,
        );
        // The decisive assertions: the agent ran, and nothing else did.
        assert.equal(fs.existsSync(marker), true, 'the agent itself must have run');
        assert.equal(
            fs.existsSync(path.join(root, 'PWNED.txt')),
            false,
            `payload ${JSON.stringify(payload)} must not execute a second command`,
        );
        assert.equal(
            fs.existsSync(path.join(root, 'PWNED2.txt')),
            false,
            'handoff metacharacters must not execute a second command',
        );
        // The payload arrives verbatim, as a single argument — not split, not eaten.
        assert.deepEqual(
            received,
            [payload, 'handoff; touch PWNED2.txt'],
            `payload ${JSON.stringify(payload)} must survive intact as one argument`,
        );
    }
});

test('S4b: quotes and spaces in a task never word-split or reach a shell', () => {
    // NOTE on quotes: `tokenize` treats `"` as a grouping delimiter, so an embedded
    // quote is consumed rather than carried literally. That is pre-existing,
    // shared FAIF behaviour — the implementation path (runtime.js), the rework path
    // and the host-agent adapter all render through the same tokenizer. The
    // security property under test is the one that matters: the value stays a
    // single argument and no shell ever sees it.
    const cases = [
        'Fix the "login" button',
        'Fix a button with spaces',
        "Fix 'single quoted' text",
    ];
    for (const task of cases) {
        const { result, received } = runFallback(makeProject(), task, 'handoff');
        assert.equal(result.status, 'PASS', `case ${JSON.stringify(task)} must still pass`);
        // Exactly two arguments reached the agent: the task and the handoff. If the
        // value had been word-split, a third argument would be present.
        assert.equal(received.length, 2, 'the task must arrive as exactly one argument');
        assert.equal(received[1], 'handoff');
        assert.ok(
            received[0].includes('Fix'),
            `case ${JSON.stringify(task)} must survive as one argument`,
        );
    }
});

test('S4c: a quote that tries to break out fails closed instead of splitting', () => {
    // A task crafted to escape its quoting must never produce a second command.
    // The tokenizer sees an unquoted metacharacter and refuses the whole command.
    const breakout = 'a" && touch PWNED.txt && "b';
    const root = makeProject();
    let refused = null;
    let outcome = null;
    try {
        outcome = runFallback(root, breakout, 'handoff');
    } catch (error) {
        refused = error;
    }
    // The command is either refused outright (UNSAFE_COMMAND_SYNTAX — the correct
    // fail-closed outcome) or runs with the payload inert. It must never start a
    // second process.
    if (refused) {
        assert.match(
            refused.message,
            /UNSAFE_COMMAND_SYNTAX/,
            'a quote-breakout payload must be refused by the tokenizer',
        );
    } else {
        assert.equal(outcome.result.status, 'PASS');
        assert.equal(
            fs.existsSync(path.join(root, 'PWNED.txt')),
            false,
            'a quote-breakout payload must not execute a second command',
        );
        assert.equal(fs.existsSync(outcome.marker), true, 'the agent itself must have run');
    }
    assert.equal(
        fs.existsSync(path.join(root, 'PWNED.txt')),
        false,
        'no second process may run under any outcome',
    );
});

test('S6: a command template with an unquoted metacharacter fails closed', () => {
    const root = makeProject();
    let spawned = false;
    assert.throws(
        () =>
            fallback.execute(
                root,
                'task',
                'failed',
                [{ id: 'bad', command: `"${NODE}" -e "process.exit(0)"; calc` }],
                '',
                () => {
                    spawned = true;
                    return { status: 0 };
                },
            ),
        /UNSAFE_COMMAND_SYNTAX/,
    );
    assert.equal(spawned, false, 'nothing may be spawned when the command is rejected');
});

test('S7: Windows resolution routes a .cmd agent through ComSpec and keeps argv', () => {
    const WINDOWS = { platform: 'win32', comspec: 'C:\\Windows\\system32\\cmd.exe' };
    // A `.cmd` agent cannot be started by CreateProcess; resolveSpawn must hop.
    const plan = resolveSpawn('C:\\tools\\faif-agent.cmd', ['-p', 'a b'], WINDOWS);
    assert.equal(plan.file, 'C:\\Windows\\system32\\cmd.exe');
    assert.deepEqual(
        plan.args,
        ['/d', '/c', 'C:\\tools\\faif-agent.cmd', '-p', 'a b'],
        'arguments must stay separate argv entries across the ComSpec hop',
    );
    // A real .exe needs no hop and must not gain one.
    const direct = resolveSpawn('C:\\tools\\faif-agent.exe', ['-p', 'a b'], WINDOWS);
    assert.deepEqual(direct, { file: 'C:\\tools\\faif-agent.exe', args: ['-p', 'a b'] });
});

test('S7b: a metacharacter payload survives the Windows spawn plan as one argument', () => {
    // buildInvocation delegates to the same helper the Windows path uses, so the
    // fallback inherits `.cmd`/ComSpec resolution. On Windows the program becomes
    // ComSpec; on POSIX the program is the path as given. Either way the payload
    // must remain a single literal argument.
    const invocation = fallback.buildInvocation(
        { command: 'C:\\tools\\faif-agent.cmd -p "{task}"' },
        'task; rm -rf /',
        '',
    );
    if (process.platform === 'win32') {
        assert.equal(
            path.extname(invocation.file).toLowerCase() === '.cmd',
            false,
            'a .cmd program must be resolved away, never spawned directly',
        );
    } else {
        // resolveSpawn is a deliberate no-op off Windows (secure-command.js): there
        // is no ComSpec hop to make, and a `.cmd` is not an executable there, so
        // there is no shell to be tricked into re-splitting argv. S7 pins the
        // Windows hop deterministically via injected deps, so scoping this
        // assertion to Windows does not lose coverage. The path still uses a
        // backslash, so POSIX path.extname (which splits on "/") sees the whole
        // string as the basename and reports ".cmd" — which is why asserting it
        // unconditionally made this test fail on every non-Windows CI runner.
        assert.equal(
            invocation.file,
            'C:\\tools\\faif-agent.cmd',
            'off Windows the program is spawned exactly as given',
        );
    }
    assert.ok(
        invocation.args.includes('task; rm -rf /'),
        'the metacharacter payload must survive as one literal argument',
    );
});

test('S7c: the tokenizer keeps a metacharacter inside a quoted placeholder', () => {
    // This is the whole point: a quoted substitution is safe because the value is
    // one argv entry, so there is no shell around to re-split it.
    assert.deepEqual(tokenize('agent -p "a; b | c && d"'), ['agent', '-p', 'a; b | c && d']);
});

test('S8: the public result contract is unchanged', () => {
    const root = makeProject();
    const result = fallback.execute(
        root,
        'task',
        'failed',
        [{ id: 'secondary-agent', command: `"${NODE}" -e "process.exit(3)"` }],
        '',
        () => ({ status: 3, stdout: 'out', stderr: 'err' }),
    );
    assert.equal(result.schemaVersion, 1);
    assert.equal(result.status, 'FAIL', 'a non-zero exit is still FAIL');
    assert.equal(result.attempted, true);
    assert.equal(result.selected, 'secondary-agent');
    assert.equal(result.exitCode, 3);
    assert.equal(result.stdout, 'out');
    assert.equal(result.stderr, 'err');
    assert.equal(
        typeof result.command,
        'string',
        'the rendered command is still reported as evidence',
    );
});
