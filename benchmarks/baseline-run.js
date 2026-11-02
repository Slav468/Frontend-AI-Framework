#!/usr/bin/env node
// benchmarks/baseline-run.js — the BASELINE protocol for one benchmark task.
//
//   node benchmarks/baseline-run.js "{task}" --project=<dir> --gate=<cmd> --result=<path>
//
// This is the control arm, and it is the ordinary coding-agent workflow only:
//
//   Task -> Agent -> Tests
//
// The same binary, flags and model as the FAIF arm (benchmarks/agents.cline.json).
// The only difference between the arms is the workflow around the agent: no
// Context, no Router, no Verification, no Rework. The task text is identical and
// mentions none of them.
//
// After the agent returns, the task's acceptance gate runs. That gate alone
// decides success for BOTH arms, so the comparison is measured, never judged.
// Its outcome is written to --result in the shape scripts/benchmark.js reads, so
// the two arms are diffed instead of one being measured and the other empty.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { tokenize, resolveSpawn } = require('../scripts/secure-command');

const arg = (name, fallback = null) => {
    const p = `${name}=`;
    const hit = process.argv.find((a) => a.startsWith(p));
    return hit ? hit.slice(p.length) : fallback;
};
const task = process.argv[2];
const project = path.resolve(arg('--project', '.'));
const gate = arg('--gate', null);
const resultPath = arg('--result', null);
const agentArgvRaw = arg('--agent-command-argv');

function fail(message, detail) {
    console.error(`baseline-run: ${message}`);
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

const TASK_MARKER = '__FAIF_TASK__';
agentArgv = agentArgv
    .map((part) => (String(part) === TASK_MARKER ? task : String(part)))
    .map((part) => part.replaceAll('{project}', project));

// Same PATH resolution the FAIF arm uses, for the same reason: a bare `cline`
// never starts on Windows — the npm global dir holds an extensionless shim and
// cline.cmd, and CreateProcess runs neither as a bare name.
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

// The acceptance gate. scripts/benchmark.js substitutes {task}, {project} and
// {result} but has no per-task command placeholder, so --gate is normally not
// passed. The task id is then derived from the run directory the harness made
// (`<out>/<taskId>-<label>`), which is deterministic and needs no production
// change. The identical gate is run over the FAIF arm afterwards by the
// comparison step, so both arms are judged by exactly the same command.
// The harness names each run directory with a lowercased, slugged task id
// (`safeName` -> "b1-baseline"), while the gate matches the manifest id exactly
// (`node gate.js B1`). Upper-casing restores the manifest form.
const derivedTaskId = path
    .basename(project)
    .replace(/-(baseline|faif)$/, '')
    .toUpperCase();
const gateCommand = gate || `node gate.js ${derivedTaskId}`;

// ── 0. snapshot the starting state ────────────────────────────────────────
// Committed BEFORE the agent runs, so `git diff` afterwards measures exactly what
// the agent changed. The harness already gives this run its own fresh directory,
// so committing here costs nothing and makes changed-files comparable.
const gitOpts = ['-c', 'user.email=benchmark@faif.invalid', '-c', 'user.name=FAIF Benchmark'];
let haveGit = false;
try {
    haveGit = spawnSync('git', ['init', '-q'], { cwd: project, encoding: 'utf8' }).status === 0;
    if (haveGit) {
        fs.writeFileSync(path.join(project, '.gitignore'), '.faif/\nnode_modules/\n', 'utf8');
        spawnSync('git', ['add', '-A'], { cwd: project, encoding: 'utf8' });
        spawnSync('git', [...gitOpts, 'commit', '-qm', 'baseline pre-run'], {
            cwd: project,
            encoding: 'utf8',
        });
    }
} catch {
    haveGit = false;
}

// ── 1. Task -> Agent ──────────────────────────────────────────────────────
const started = Date.now();
const agentStarted = Date.now();
// Spawning the agent must go through the SAME resolution the FAIF arm uses.
// A bare `cline` never starts on Windows — the npm global dir holds an
// extensionless shim and cline.cmd, and CreateProcess runs neither as a bare
// name. And since the CVE-2024-27980 hardening, spawnSync refuses a `.cmd`
// outright with EINVAL: a batch file is only executable through a shell.
// resolveSpawn() is the project's existing answer — it resolves the binary on
// PATH and routes `.cmd`/`.bat` through ComSpec — so both arms spawn the agent
// identically and the comparison stays fair.
const spawnPlan = resolveSpawn(agentArgv[0], agentArgv.slice(1));
const agent = spawnSync(spawnPlan.file, spawnPlan.args, {
    cwd: project,
    encoding: 'utf8',
    timeout: 10 * 60 * 1000,
    maxBuffer: 16 * 1024 * 1024,
});
const agentMs = Date.now() - agentStarted;
// A failed spawn reports `error` and leaves status null; without this the record
// would read as "the agent ran and did nothing".
if (agent.error) {
    console.error(
        `baseline-run: agent could not be spawned (${spawnPlan.file}): ${agent.error.message}`,
    );
}

// ── 2. Tests: the acceptance gate, identical for both arms ─────────────────
const gateStarted = Date.now();
let gateStatus = 'SKIPPED';
let gateExit = null;
let gateOutput = '';
if (gateCommand) {
    const argv = tokenize(gateCommand);
    const r = spawnSync(argv[0], argv.slice(1), {
        cwd: project,
        encoding: 'utf8',
        timeout: 5 * 60 * 1000,
        maxBuffer: 16 * 1024 * 1024,
    });
    gateExit = r.status;
    gateStatus = r.status === 0 ? 'PASS' : 'FAIL';
    gateOutput = `${r.stdout || ''}\n${r.stderr || ''}`.slice(-4000);
}
const gateMs = Date.now() - gateStarted;

// ── 3. what the agent actually changed ─────────────────────────────────────
let changedFiles = [];
if (haveGit) {
    const diff = spawnSync('git', ['diff', '--name-only', 'HEAD'], {
        cwd: project,
        encoding: 'utf8',
    });
    const untracked = spawnSync('git', ['ls-files', '--others', '--exclude-standard'], {
        cwd: project,
        encoding: 'utf8',
    });
    const names = `${diff.stdout || ''}\n${untracked.stdout || ''}`
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    changedFiles = [...new Set(names)].filter((f) => !f.startsWith('.faif/') && f !== '.gitignore');
}

const status = gateStatus === 'PASS' ? 'PASS' : gateStatus === 'FAIL' ? 'FAIL' : 'UNKNOWN';
const record = {
    mode: 'baseline',
    status,
    attempts: 1,
    agentExitCode: agent.status,
    agentSpawnError: agent.error ? agent.error.message : null,
    agentCommand: spawnPlan.file,
    agentMs,
    gate: {
        command: gateCommand,
        status: gateStatus,
        exitCode: gateExit,
        ms: gateMs,
        output: gateOutput,
    },
    changedFiles,
    durationMs: Date.now() - started,
    stdout: (agent.stdout || '').slice(-4000),
    stderr: (agent.stderr || '').slice(-4000),
};

if (resultPath) {
    fs.mkdirSync(path.dirname(resultPath), { recursive: true });
    fs.writeFileSync(
        resultPath,
        JSON.stringify(
            {
                schemaVersion: 4,
                runId: `baseline-${Date.now()}`,
                status,
                // The shape scripts/benchmark.js reads. Verification is the acceptance gate —
                // the only thing that decides this arm's success. No context stage ran, so the
                // budget and routing fields stay null rather than being invented.
                attempts: [
                    {
                        verification: {
                            status: gateStatus,
                            summary: {
                                problems: gateStatus === 'PASS' ? [] : ['acceptance gate failed'],
                            },
                        },
                    },
                ],
                impact: { changedFiles },
                route: { taskType: null, budget: { estimatedTokens: null } },
                benchmark: record,
            },
            null,
            2,
        ) + '\n',
        'utf8',
    );
}
console.log(JSON.stringify(record, null, 2));
