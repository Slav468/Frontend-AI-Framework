#!/usr/bin/env node
// benchmarks/faif-run.js — the FAIF protocol for one benchmark task.
//
//   node benchmarks/faif-run.js "{task}" --project=<dir>
//
// The FAIF variant differs from the baseline in exactly one way: FAIF is installed
// into the project and the coding step is executed through the FAIF runtime
// lifecycle (Context → Router → Agent → Verification → Rework). The coding agent
// itself is the *same* command and the same model as the baseline run — this script
// only adds the runtime around it. Nothing about the task text changes.
//
// Installation is timed separately from task execution, so the one-off install
// cost is never mixed into the cost of doing the task.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const arg = (name, fallback = null) => {
    const p = `${name}=`;
    const hit = process.argv.find((a) => a.startsWith(p));
    return hit ? hit.slice(p.length) : fallback;
};
const task = process.argv[2];
const project = path.resolve(arg('--project', '.'));
// The agent command arrives as a JSON argv array rather than a pre-quoted string.
// A nested quoted string would have to survive two levels of tokenisation, and a
// silent quoting bug there would compare two different commands instead of two
// different workflows. An array cannot be mis-split.
const agentArgvRaw = arg('--agent-command-argv');
const maxAttempts = Number(arg('--max-attempts', '2'));

function fail(message, detail) {
    console.error(`faif-run: ${message}`);
    if (detail) console.error(String(detail).slice(0, 2000));
    process.exit(1);
}
if (!task) fail('no task given');
if (!agentArgvRaw) fail('no --agent-command-argv given');

let agentArgv;
try {
    agentArgv = JSON.parse(agentArgvRaw);
    if (!Array.isArray(agentArgv) || !agentArgv.length)
        throw new Error('expected a non-empty array');
} catch (err) {
    fail('--agent-command-argv is not a valid JSON array', err.message);
}
// The task text is never embedded in the JSON: it is natural language and may
// contain quotes (one task literally says data-testid="badge"), which would break
// the array. The profile passes this marker instead and the real text is
// substituted here, from the positional argument that is quoted by the shell.
const TASK_MARKER = '__FAIF_TASK__';
agentArgv = agentArgv
    .map((part) => (String(part) === TASK_MARKER ? task : String(part)))
    .map((part) => part.replaceAll('{project}', project));
// Resolve argv[0] to the file that will actually be executed.
//
// FAIF's runtime spawns the agent command with its own `resolveSpawn`, which routes
// `.cmd`/`.bat` through ComSpec but only when the program name already carries the
// extension. A bare `cline` therefore never starts on Windows: an npm global dir
// holds both a POSIX shell shim (extensionless) and `cline.cmd`, and neither is
// executable by CreateProcess as a bare name. That is a real limitation of the
// runtime for any Windows host using a bare agent command — recorded as a finding,
// not fixed here, because a production change is out of scope for a benchmark.
//
// The benchmark resolves the binary here instead, so the FAIF variant can drive the
// same real agent the baseline variant uses. On a platform where the bare name
// already resolves, this is a no-op.
function resolveOnPath(file, env = process.env) {
    if (file.includes('/') || file.includes('\\') || path.extname(file)) return file;
    const dirs = (env.PATH || env.Path || '').split(path.delimiter).filter(Boolean);
    const exts = (env.PATHEXT || '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean);
    const candidates =
        process.platform === 'win32' ? [...exts.map((e) => file + e.toLowerCase()), file] : [file];
    for (const dir of dirs) {
        for (const candidate of candidates) {
            const full = path.join(dir, candidate);
            try {
                if (fs.statSync(full).isFile()) return full;
            } catch {}
        }
    }
    return file;
}
agentArgv[0] = resolveOnPath(agentArgv[0]);
// Quote only what needs quoting, so the runtime re-tokenises to the same argv the
// baseline run used.
const agentCommand = agentArgv
    .map((part) => (/[\s"]/.test(part) ? JSON.stringify(part) : part))
    .join(' ');

// ── 1. install FAIF (timed on its own) ───────────────────────────────────
const installStarted = Date.now();
const install = spawnSync(
    process.execPath,
    [path.join(ROOT, 'scripts', 'install-agent.js'), 'cline', `--cwd=${project}`, '--mode=lite'],
    {
        cwd: project,
        encoding: 'utf8',
        timeout: 10 * 60 * 1000,
        env: { ...process.env, CLINE_HOME: path.join(project, '.cline-home') },
    },
);
const installMs = Date.now() - installStarted;
if (install.status !== 0) fail('FAIF install failed', install.stdout + install.stderr);

// The install writes project-level scaffolding (an agent registry, docs stubs and a
// package.json entry) alongside the runtime. Those are installation, not task work.
// Committing the post-install state makes the harness measure the agent's diff from
// here, so the two variants are compared on the same unit: what the agent changed.
// Installation stays visible — it is timed separately above and it is in the history.
//
// The repository is CREATED when absent, not merely used when present. The harness
// copies the fixture into <framework>/.faif/benchmarks/<run>/<task>-faif, so with
// no .git here every git call walked up into the framework checkout itself, whose
// .gitignore excludes .faif/ — the agent's real edits became invisible and
// changedFiles was reported as 0 on every FAIF run, while the baseline arm (which
// does `git init`) counted 1-3. That was a measurement artefact of running inside
// the checkout, not a runtime result, and it made the changed-files comparison
// meaningless. Both arms now measure against a repository of their own.
const gitOpts = ['-c', 'user.email=benchmark@faif.invalid', '-c', 'user.name=FAIF Benchmark'];
spawnSync('git', ['init', '-q'], { cwd: project, encoding: 'utf8' });
fs.writeFileSync(path.join(project, '.gitignore'), '.faif/\nnode_modules/\n', 'utf8');
spawnSync('git', ['add', '-A'], { cwd: project, encoding: 'utf8' });
spawnSync('git', [...gitOpts, 'commit', '-qm', 'FAIF installed (installation, not task work)'], {
    cwd: project,
    encoding: 'utf8',
});

// ── 2. run the lifecycle with the very same coding agent ────────────────
const runtime = require(path.join(project, '.cline', 'runtime', 'scripts', 'runtime.js'));
// The rework step gets the same agent as the implementation step. Without a
// reworkCommand the runtime cannot act on a judge verdict that asks for rework and
// stops at REWORK_REQUIRED — which would silently disable exactly the part of the
// lifecycle this benchmark is meant to exercise.
const runPromise = runtime.run(project, task, {
    implementCommand: agentCommand,
    reworkCommand: agentCommand,
    maxAttempts,
    maxFiles: 25,
    agentTimeoutMs: 10 * 60 * 1000,
    force: true,
});

runPromise
    .then((state) => {
        const record = {
            mode: 'faif',
            installMs,
            taskExecutionMs: Date.now() - installStarted - installMs,
            status: state.status,
            implementation: state.implementation?.status ?? null,
            attempts: state.attempts?.length ?? 0,
            finalVerification: state.attempts?.at(-1)?.verification?.status ?? null,
        };
        fs.writeFileSync(
            path.join(project, '.faif', 'benchmark-run.json'),
            JSON.stringify(record, null, 2) + '\n',
            'utf8',
        );
        console.log(
            `faif-run: ${record.status} (install ${installMs}ms, attempts ${record.attempts})`,
        );
        // The benchmark compares the workspace, not the runtime's exit status: a failed
        // lifecycle is a data point, not a harness error.
        process.exit(0);
    })
    .catch((err) => fail('FAIF lifecycle threw', err && err.stack ? err.stack : err));
