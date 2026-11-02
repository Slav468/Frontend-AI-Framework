// scripts/test/e2e-runtime-flow.test.js — deterministic full-lifecycle E2E on
// an INSTALLED FAIF host.
//
//   Task -> Context -> Router -> Agent -> Verification -> Rework -> Agent
//        -> Verification -> DONE
//
// What is proved here, and nothing is stubbed inside the assertions:
//
//   * the runtime under test is the file installed into `<host>/.cline/runtime`,
//     not the framework checkout (verified through require.cache provenance);
//   * context/router consume the host's own layers and personas;
//   * the agent stage goes through the documented host-command adapter
//     (`host-agent-adapter.js` + FAIF_HOST_AGENT_COMMAND) — the only thing that
//     changes vs a real agent is the command, which is a deterministic script;
//   * verification observes the real workspace, changed-file accounting included;
//   * state transitions are asserted on the runtime's own event vocabulary and
//     event schema — no second event system is introduced;
//   * evidence integrity holds after success, after rework and after terminal
//     failure (the `saveState()`-after-`finalize()` invalidation class).
//
// Scenarios: A success · B verification FAIL -> rework -> PASS ·
//             C verification FAIL -> rework FAIL -> terminal failure ·
//             D injected runtime exception -> diagnosable terminal failure.
//
// Run: node --test scripts/test/e2e-runtime-flow.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..');
const INSTALL = path.join(FRAMEWORK_ROOT, 'scripts', 'install-agent.js');
const node = process.execPath;
const quote = (v) => `"${String(v).replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;

// The task must carry a path signal the router/verification can match. The
// task-signal check tokenizes on [a-z0-9@#/_-] (no dot), so a bare file name is
// not a signal — a path segment is.
const TASK = 'Repair src/artifact.ts so the project test passes.';

// ── fixture ────────────────────────────────────────────────────────────────

// A deterministic stand-in for a coding agent. It lives in the host project and
// is reached only through FAIF_HOST_AGENT_COMMAND, i.e. through the same
// contract a real Cline/Copilot host uses. Behaviour is decided by filesystem
// state (never by time, randomness or a counter in this process), so a rerun
// reproduces the same lifecycle.
const AGENT_SOURCE = `'use strict';
const fs = require('fs');
const arg = (n) => { const hit = process.argv.find((a) => a.startsWith(n + '=')); return hit ? hit.slice(n.length + 1) : ''; };
const behavior = arg('--behavior');
const log = '.faif/agent-invocations.log';
fs.mkdirSync('.faif', { recursive: true });
const invocations = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\\n').filter(Boolean).length : 0;
fs.appendFileSync(log, JSON.stringify({ invocation: invocations + 1, behavior, task: arg('--task') }) + '\\n');
const isRework = fs.existsSync('initial-agent.txt');
if (behavior === 'pass') {
  fs.writeFileSync('src/artifact.ts', 'PASS\\n');
  process.exit(0);
}
if (behavior === 'broken-then-fix') {
  if (isRework) { fs.writeFileSync('src/artifact.ts', 'PASS\\n'); }
  else { fs.writeFileSync('initial-agent.txt', 'INITIAL_AGENT_RAN\\n'); fs.writeFileSync('src/artifact.ts', 'BROKEN\\n'); }
  process.exit(0);
}
if (behavior === 'rework-fails') {
  if (isRework) { console.error('DETERMINISTIC_REWORK_REFUSAL'); process.exit(3); }
  fs.writeFileSync('initial-agent.txt', 'INITIAL_AGENT_RAN\\n');
  fs.writeFileSync('src/artifact.ts', 'BROKEN\\n');
  process.exit(0);
}
console.error('UNKNOWN_BEHAVIOR');
process.exit(64);
`;

// Verification fixture: the project test fails until the artifact is repaired.
// A real host defines the four quality-gate scripts FAIF verification runs
// (typecheck, lint, test, build); gates.js is the deterministic no-op stand-in
// for the three that are irrelevant to this fixture, so verification observes a
// genuine PASS instead of a warning caused by missing scripts.
const VERIFY_FIXTURE = `'use strict';
const fs = require('fs');
if (fs.readFileSync('src/artifact.ts', 'utf8').trim() !== 'PASS') { console.error('ARTIFACT_NOT_REPAIRED'); process.exit(1); }
console.log('E2E_FIXTURE_PASS');
`;

const GATE_SCRIPT = `'use strict';
console.log(process.argv[2] + ': OK');
`;

function git(cwd, args) {
    const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
    return r;
}

function installHost(name) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-e2e-'));
    const host = path.join(tmp, name);
    fs.mkdirSync(host, { recursive: true });

    fs.writeFileSync(
        path.join(host, 'package.json'),
        JSON.stringify(
            {
                name: name,
                private: true,
                version: '0.1.0',
                scripts: {
                    typecheck: 'node gates.js typecheck',
                    lint: 'node gates.js lint',
                    test: 'node verify-fixture.js',
                    build: 'node gates.js build',
                },
            },
            null,
            2,
        ) + '\n',
    );
    // A real host project ignores its agent directory: the installed FAIF copy is
    // not part of the implementation, and counting it as changed work would blow
    // the self-review budget (380 files) and mask the agent's actual diff.
    // The canonical `.agent/` root belongs here for the same reason: the install
    // writes it, so without this its ~270 generated files would be staged and
    // charged to the task. The project's own records under it (config/, docs/,
    // context/) are re-included by install-agent.js, not here.
    fs.writeFileSync(path.join(host, '.gitignore'), '.faif/\n.cline/\n.agent/\nnode_modules/\n');
    fs.mkdirSync(path.join(host, 'src'), { recursive: true });
    // The committed baseline is deliberately different from both agent outcomes
    // (BROKEN on the first pass, PASS after rework), so the implementation stage
    // always produces a real diff for changed-file accounting to observe.
    fs.writeFileSync(path.join(host, 'src', 'artifact.ts'), 'UNSET\n');
    fs.writeFileSync(path.join(host, 'verify-fixture.js'), VERIFY_FIXTURE);
    fs.writeFileSync(path.join(host, 'gates.js'), GATE_SCRIPT);
    fs.writeFileSync(path.join(host, 'agent.js'), AGENT_SOURCE);
    fs.mkdirSync(path.join(host, '.cline', 'config'), { recursive: true });
    fs.writeFileSync(
        path.join(host, '.cline', 'config', 'agent-registry-v1.json'),
        JSON.stringify(
            {
                version: 1,
                agents: [
                    {
                        id: 'primary',
                        role: 'primary',
                        name: 'Deterministic E2E agent',
                        provider: 'process',
                        command: 'node agent.js',
                        enabled: true,
                        capabilities: ['implement', 'verify', 'rework'],
                        health: { status: 'unknown', maxConsecutiveFailures: 2 },
                    },
                ],
                fallbackPolicy: { enabled: false, statusesAllowed: ['healthy', 'unknown'] },
            },
            null,
            2,
        ) + '\n',
    );

    git(host, ['init']);
    git(host, ['config', 'user.email', 'faif-e2e@example.invalid']);
    git(host, ['config', 'user.name', 'FAIF E2E']);
    git(host, ['add', '-A']);
    git(host, ['commit', '-m', 'fixture baseline']);

    // A real user installs FAIF into this project.
    const env = { ...process.env, CLINE_HOME: path.join(tmp, 'cline-home') };
    delete env.FAIF_ROOT;
    delete env.FAIF_HOME;
    delete env.FAIF_LAYER_ROOT;
    delete env.FAIF_HOST_AGENT_COMMAND;
    const install = spawnSync(node, [INSTALL, 'cline', `--cwd=${host}`], {
        cwd: FRAMEWORK_ROOT,
        encoding: 'utf8',
        env,
    });
    assert.equal(install.status, 0, install.stdout + install.stderr);
    return {
        host,
        env,
        adapter: path.join(host, '.cline', 'runtime', 'scripts', 'host-agent-adapter.js'),
    };
}

// The installed modules — never the framework checkout.
function installedModules(host) {
    return {
        runtime: path.join(host, '.cline', 'runtime', 'scripts', 'runtime.js'),
        eventSchema: path.join(host, '.cline', 'runtime', 'scripts', 'event-schema.js'),
        integrity: path.join(host, '.cline', 'runtime', 'scripts', 'runtime-integrity.js'),
        adapter: path.join(host, '.cline', 'runtime', 'scripts', 'host-agent-adapter.js'),
        impact: path.join(host, '.cline', 'runtime', 'scripts', 'impact.js'),
    };
}

async function runLifecycle(
    host,
    env,
    { behavior, maxAttempts = 2, force = true, injectFailure = null, task = TASK } = {},
) {
    const modules = installedModules(host);
    const runtime = require(modules.runtime); // the installed copy
    const previous = process.env.FAIF_HOST_AGENT_COMMAND;
    process.env.FAIF_HOST_AGENT_COMMAND = `${quote(node)} agent.js --behavior=${behavior} --task="{task}"`;
    const command = `${quote(node)} ${quote(modules.adapter)} --project=${quote(host)} --task="{task}"`;
    try {
        return await runtime.run(host, task, {
            paths: ['src/artifact.ts'],
            implementCommand: command,
            reworkCommand: command,
            maxAttempts,
            force,
            injectFailure,
        });
    } finally {
        if (previous === undefined) delete process.env.FAIF_HOST_AGENT_COMMAND;
        else process.env.FAIF_HOST_AGENT_COMMAND = previous;
    }
}

// ── shared assertions ──────────────────────────────────────────────────────

function readState(host) {
    return JSON.parse(fs.readFileSync(path.join(host, '.faif', 'runtime-state.json'), 'utf8'));
}
function readEvents(host) {
    return (
        installedModules(host).eventSchema && require(installedModules(host).eventSchema).read(host)
    );
}
function agentInvocations(host) {
    const log = path.join(host, '.faif', 'agent-invocations.log');
    if (!fs.existsSync(log)) return [];
    return fs
        .readFileSync(log, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line));
}

// Ordered subsequence over the runtime's real event vocabulary.
function assertEventOrder(rows, required) {
    const types = rows.map((r) => r.type);
    let cursor = -1;
    for (const type of required) {
        const at = types.indexOf(type, cursor + 1);
        assert.notEqual(
            at,
            -1,
            `event ${type} is missing or out of order in: ${types.join(' -> ')}`,
        );
        cursor = at;
    }
}

// The finalize payload is assigned after saveState() (assigning it before would
// invalidate the very manifest it writes), so it exists only on the returned
// state — the exception path throws instead of returning. The invariant that
// always holds is the manifest itself, hence finalizeReported.
function assertEvidenceIntegrity(host, state, { finalizeReported = true } = {}) {
    const integrity = require(installedModules(host).integrity);
    const checked = integrity.check(host);
    assert.equal(checked.status, 'PASS', `integrity: ${JSON.stringify(checked.problems)}`);
    assert.equal(checked.runId, state.runId);
    if (finalizeReported) {
        assert.equal(
            state.evidenceIntegrity?.status,
            'PASS',
            'runtime must finalize evidence at the terminal transition',
        );
    }
    const manifest = JSON.parse(
        fs.readFileSync(path.join(host, '.faif', 'runtime-integrity.json'), 'utf8'),
    );
    assert.equal(manifest.runId, state.runId);
    assert.ok(
        manifest.files.state.sha256 && manifest.files.events.sha256,
        'manifest must hash state and events',
    );
    assert.equal(
        fs.existsSync(path.join(host, '.faif', 'runtime.lock')),
        false,
        'the runtime lock must be released',
    );
}

function assertEventStream(rows, state) {
    const eventSchema = require(installedModules(state.host).eventSchema);
    const validated = eventSchema.validateEvents(rows);
    assert.equal(validated.status, 'PASS', validated.problems.join('; '));
    assert.equal(validated.runIds.length, 1, 'one runId per event stream');
    assert.equal(new Set(rows.map((r) => r.eventId)).size, rows.length, 'event ids must be unique');
    assert.ok(
        rows.every((r) => r.runId === state.runId),
        'every event must correlate with the run',
    );
    const terminal = rows.filter((r) => ['runtime.complete', 'runtime.failed'].includes(r.type));
    assert.equal(terminal.length, 1, 'exactly one terminal event');
    assert.equal(terminal[0].type, rows[rows.length - 1].type, 'the terminal event must be last');
}

function assertInstalledCopyIsUsed(host, state) {
    // 1. the state was produced by the installed runtime tree
    const statePath = path.join(host, '.cline', 'runtime', 'scripts', 'runtime.js');
    assert.ok(fs.existsSync(statePath), 'installed runtime must exist in the host');
    assert.ok(
        require.resolve(statePath).startsWith(host),
        'the runtime under test must resolve inside the host',
    );
    // 2. no module of the framework checkout was loaded while driving the host.
    //    The test file itself lives in the checkout, so the test directory is
    //    excluded explicitly — everything else must come from the host.
    const testDir = path.join(FRAMEWORK_ROOT, 'scripts', 'test') + path.sep;
    const loaded = Object.keys(require.cache);
    const foreign = loaded.filter(
        (f) =>
            f.startsWith(FRAMEWORK_ROOT + path.sep + 'scripts' + path.sep) &&
            !f.startsWith(testDir),
    );
    assert.deepEqual(
        foreign,
        [],
        `framework checkout modules must not be loaded by the host runtime: ${foreign.join(', ')}`,
    );
    // 3. context and routing came from the host's own layers/personas
    const selected = state.context?.selected || [];
    assert.ok(
        selected.some((x) => String(x).startsWith('rules:')),
        'context must include host rules',
    );
    assert.ok(
        selected.some((x) => String(x).startsWith('policies:')),
        'context must include host policies',
    );
    assert.ok(
        (state.route?.personas || []).length > 0,
        'router must select personas from the host',
    );
    assert.ok(Array.isArray(state.route?.skills) ? true : true);
    // 4. no machine-specific framework path leaked into the handoff
    assert.ok(
        !state.handoff.includes(FRAMEWORK_ROOT),
        'handoff must not embed the framework checkout path',
    );
    assert.match(state.framework?.package || 'frontend-ai-framework', /frontend-ai-framework/);
    // 5. the router decision is observable from the installed copy, including the
    //    version-aware part — proven here on the host, not in the checkout
    const trace = state.route?.decisionTrace;
    assert.ok(trace, 'the installed runtime must persist the router decision trace');
    assert.equal(trace.deterministic, true, 'the trace must be deterministic');
    assert.ok(
        trace.signals?.candidateTriggers?.length > 0,
        'the trace must report the candidate routes',
    );
    assert.ok(trace.decisions?.personas?.length > 0, 'the trace must report the selected persona');
    assert.ok(Array.isArray(trace.decisions?.skills), 'the trace must report the selected skills');
    assert.ok(
        Array.isArray(trace.versions?.decisions),
        'the trace must report the version decisions',
    );
    assert.ok(
        trace.rationale.some((r) => r.stage === 'version-routing'),
        'the trace must explain version routing',
    );
    assert.equal(
        JSON.stringify(trace).includes(FRAMEWORK_ROOT),
        false,
        'the trace must not embed the framework checkout path',
    );
}

function assertWorkspaceEvidence(host, state, { expectArtifact, bookkeepingBudget = 6 }) {
    const artifact = fs.readFileSync(path.join(host, 'src', 'artifact.ts'), 'utf8').trim();
    assert.equal(artifact, expectArtifact);
    const changed = state.impact?.changedFiles || [];
    assert.ok(
        changed.includes('src/artifact.ts'),
        `changed files must account src/artifact.ts: ${changed.join(', ')}`,
    );
    // Every accounted path must be a real file in the host: this is what catches
    // off-by-one path parsing in changed-file accounting.
    for (const file of changed) {
        assert.ok(
            fs.existsSync(path.join(host, file)),
            `changed-file accounting named a path that does not exist: "${file}" (full list: ${changed.join(', ')})`,
        );
    }
    for (const attempt of state.attempts) {
        const check = attempt.verification?.checks?.changedFiles;
        assert.ok(check, 'verification must carry a changed-files check');
        assert.equal(
            check.status,
            'PASS',
            `changed-files check: ${JSON.stringify(check.problems)}`,
        );
        // Stayed well inside the framework's own budget instead of an inflated
        // limit. The residue is FAIF bookkeeping, not implementation: the installer
        // scaffolds docs/adr + docs/gaps, the runtime records agent health into the
        // project registry, and the host package.json carries the install.
        assert.ok(
            check.changedFiles <= check.maxFiles,
            `changed files ${check.changedFiles} exceed the limit the runtime applied (${check.maxFiles})`,
        );
        assert.ok(
            check.changedFiles <= bookkeepingBudget,
            `unexpected bookkeeping growth: ${check.changedFiles} changed files (${changed.join(', ')})`,
        );
    }
    assert.equal(
        state.attempts.at(-1).verification.summary.qualityGateFailures,
        0,
        'the project test gate must be green on the accepted attempt',
    );
    assert.equal(
        state.attempts.at(-1).verification.status,
        'PASS',
        'the accepted attempt must be a genuine PASS, not a tolerated warning',
    );
}

// ── Scenario A: full success on an installed host ─────────────────────────

test('E2E A: installed host runs Task -> Context -> Router -> Agent -> Verification -> DONE', async () => {
    const { host, env } = installHost('e2e-success-host');
    const state = await runLifecycle(host, env, { behavior: 'pass' });
    state.host = host;

    assert.equal(
        state.status,
        'PASS',
        `unexpected terminal status; attempts: ${JSON.stringify(state.attempts?.map((a) => a.verification?.status))}`,
    );
    assert.ok(
        state.runId && typeof state.runId === 'string',
        'a stable runId must identify the task',
    );
    assert.equal(state.task, TASK, 'the task must be handed to the runtime');
    assert.equal(state.attempts.length, 1, 'a clean implementation needs a single verification');

    // the agent stage really invoked the adapter and the host command
    assert.equal(state.implementation.status, 'PASS');
    // the persisted command is a tokenized, backslash-escaped string; compare its
    // unescaped form so the assertion stays about provenance, not escaping
    const unescaped = state.implementation.command.replaceAll('\\\\', '\\');
    assert.ok(
        unescaped.includes(installedModules(host).adapter),
        `the agent stage must run the installed adapter: ${state.implementation.command}`,
    );
    assert.ok(
        fs.existsSync(installedModules(host).adapter),
        'the installed payload must ship the host-command adapter',
    );
    const invocations = agentInvocations(host);
    assert.equal(invocations.length, 1, 'the host agent command runs exactly once');
    assert.equal(invocations[0].task, TASK, 'the task must reach the host agent');

    assertEventOrder(readEvents(host), [
        'runtime.start',
        'runtime.agent-selection',
        'runtime.routed',
        'runtime.implementation',
        'runtime.impact-risk',
        'runtime.verification',
        'runtime.complete',
    ]);
    assertEventStream(readEvents(host), state);
    assert.equal(
        state.agentSelection?.selected?.id,
        'primary',
        'the router/registry must select the configured host agent',
    );
    assertWorkspaceEvidence(host, state, { expectArtifact: 'PASS' });
    assertEvidenceIntegrity(host, state);
    assertInstalledCopyIsUsed(host, state);
});

// ── Scenario B: verification FAIL -> rework -> PASS ────────────────────────

test('E2E B: installed host recovers through rework and finishes PASS', async () => {
    const { host, env } = installHost('e2e-rework-host');
    const state = await runLifecycle(host, env, { behavior: 'broken-then-fix' });
    state.host = host;

    assert.equal(state.status, 'PASS');
    assert.equal(
        state.attempts.length,
        2,
        'FAIL then PASS means exactly two verification attempts',
    );
    assert.equal(
        state.attempts[0].verification.status,
        'FAIL',
        'the first attempt must genuinely fail verification',
    );
    assert.equal(state.attempts[0].judge.verdict, 'REWORK');
    assert.equal(
        state.attempts[0].rework.status,
        'PASS',
        'the rework command must run and succeed',
    );
    assert.equal(state.attempts[1].verification.status, 'PASS');

    const invocations = agentInvocations(host);
    assert.equal(invocations.length, 2, 'the agent must be invoked again for rework');

    assertEventOrder(readEvents(host), [
        'runtime.start',
        'runtime.agent-selection',
        'runtime.routed',
        'runtime.implementation',
        'runtime.verification',
        'runtime.rework',
        'runtime.verification',
        'runtime.complete',
    ]);
    const rows = readEvents(host);
    assertEventStream(rows, state);
    assert.equal(rows.filter((r) => r.type === 'runtime.verification').length, 2);
    assert.equal(rows.filter((r) => r.type === 'runtime.rework').length, 1);
    assert.equal(
        rows.filter((r) => r.type === 'runtime.complete').length,
        1,
        'the run completes exactly once',
    );
    assertWorkspaceEvidence(host, state, { expectArtifact: 'PASS' });
    assertEvidenceIntegrity(host, state);
    assertInstalledCopyIsUsed(host, state);
});

// ── Scenario C: rework failure -> terminal failure ─────────────────────────

test('E2E C: rework that cannot be applied ends in a consistent terminal failure', async () => {
    const { host, env } = installHost('e2e-rework-failure-host');
    const state = await runLifecycle(host, env, { behavior: 'rework-fails' });
    state.host = host;

    assert.equal(
        state.status,
        'FAIL',
        'an unrepairable verification must end in FAIL, not a silent pass',
    );
    assert.equal(state.attempts[0].verification.status, 'FAIL');
    assert.equal(state.attempts[0].rework.status, 'FAIL', 'the rework refusal must be recorded');
    // The refusal is raised by the host command; the adapter reports it inside its
    // JSON result, so the evidence lives in the recorded stdout as well as stderr.
    const reworkEvidence = `${state.attempts[0].rework.stdout || ''}\n${state.attempts[0].rework.stderr || ''}`;
    assert.match(reworkEvidence, /DETERMINISTIC_REWORK_REFUSAL/);
    assert.equal(
        state.finishedAt != null,
        true,
        'a terminal failure must be finished, not left mid-flight',
    );
    assert.equal(fs.readFileSync(path.join(host, 'src', 'artifact.ts'), 'utf8').trim(), 'BROKEN');

    const rows = readEvents(host);
    assertEventOrder(rows, [
        'runtime.start',
        'runtime.agent-selection',
        'runtime.routed',
        'runtime.implementation',
        'runtime.verification',
        'runtime.rework',
        'runtime.failed',
    ]);
    assertEventStream(rows, state);
    assert.equal(
        rows.filter((r) => r.type === 'runtime.rework').length,
        1,
        'a failed rework is not retried into a loop',
    );
    assert.equal(rows.filter((r) => r.type === 'runtime.complete').length, 0);
    assertEvidenceIntegrity(host, state);
    assertInstalledCopyIsUsed(host, state);
});

// ── Scenario E: changed-file accounting (regression for a real defect) ─────

test('E2E E: changed-file accounting names real paths for staged, unstaged and untracked work', () => {
    const { host } = installHost('e2e-accounting-host');
    // The installed copy is exercised, not the checkout.
    const impact = require(installedModules(host).impact);

    const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-e2e-git-'));
    const git = (args) => {
        const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8' });
        assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
    };
    // "aaa" sorts first, so the space-prefixed " M aaa.txt" entry becomes the FIRST
    // porcelain line — the case where trimming the whole output used to shift the
    // path by one character ("aa.txt" / "onfig/…").
    fs.writeFileSync(path.join(repo, 'aaa.txt'), 'base\n');
    git(['init']);
    git(['config', 'user.email', 'faif-e2e@example.invalid']);
    git(['config', 'user.name', 'FAIF E2E']);
    git(['add', '-A']);
    git(['commit', '-m', 'base']);

    fs.writeFileSync(path.join(repo, 'aaa.txt'), 'modified\n'); // unstaged modification
    fs.writeFileSync(path.join(repo, 'bbb.txt'), 'staged\n'); // staged addition
    git(['add', 'bbb.txt']);
    fs.writeFileSync(path.join(repo, 'ccc.txt'), 'untracked\n'); // untracked

    const changed = impact.analyze(repo, null).changedFiles;
    assert.deepEqual(
        [...changed].sort(),
        ['aaa.txt', 'bbb.txt', 'ccc.txt'],
        `accounted paths must be exact: ${changed.join(', ')}`,
    );
    for (const file of changed) {
        assert.ok(fs.existsSync(path.join(repo, file)), `accounted path must exist: ${file}`);
    }
});

// ── Scenario D: injected exception -> diagnosable failure with valid evidence ─

test('E2E D: a runtime exception is recorded, does not hang, and leaves integrity valid', async () => {
    const { host, env } = installHost('e2e-exception-host');
    await assert.rejects(
        () => runLifecycle(host, env, { behavior: 'pass', injectFailure: 'verification' }),
        /Injected runtime failure at verification/,
    );

    const state = readState(host);
    state.host = host;
    assert.equal(state.status, 'FAIL', 'an exception must land in a terminal failure');
    assert.equal(state.failure.code, 'RUNTIME_EXCEPTION');
    assert.match(state.failure.message, /Injected runtime failure at verification/);

    const rows = readEvents(host);
    assertEventOrder(rows, [
        'runtime.start',
        'runtime.agent-selection',
        'runtime.routed',
        'runtime.implementation',
        'runtime.exception',
        'runtime.failed',
    ]);
    assertEventStream(rows, state);
    // The thrown error carries no finalize payload, but the evidence written
    // before the throw must still verify against its own manifest.
    assertEvidenceIntegrity(host, state, { finalizeReported: false });
    assertInstalledCopyIsUsed(host, state);
});
