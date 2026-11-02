// scripts/test/router-observability.test.js — the Router's decision must be
// reconstructible from one trace: what it received, what it considered, what it
// chose, and why.
//
// The trace itself already existed (D5 in run-tests.js); this suite locks the part
// that was missing — version-aware observability — plus the properties that make
// a trace usable:
//
//   1. the full chain task → signals → candidates → route → persona → skills →
//      reasons is present and machine-readable;
//   2. a version-aware decision is explained from the resolver's own result;
//   3. no machine-specific path leaks into the trace;
//   4. the same input yields the same decision structure;
//   5. the Router stays agent-agnostic.
//
// The router is driven through its real CLI, so what is asserted is an actual
// decision rather than a hand-built object.
//
// Run: node --test scripts/test/router-observability.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const ROUTER = path.join(SCRIPTS, 'route-task.js');

// A project fixture: manifest ranges plus an npm lockfile that resolves them.
// Same shape version-resolver.test.js already uses.
function fixture({ dependencies = {}, resolved = {} } = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-ro-'));
    fs.writeFileSync(
        path.join(dir, 'package.json'),
        JSON.stringify({ name: 'host', version: '1.0.0', private: true, dependencies }, null, 2) +
            '\n',
        'utf8',
    );
    const packages = { '': { dependencies } };
    for (const [pkg, version] of Object.entries(resolved))
        packages[`node_modules/${pkg}`] = { version };
    fs.writeFileSync(
        path.join(dir, 'package-lock.json'),
        JSON.stringify({ name: 'host', lockfileVersion: 3, packages }, null, 2) + '\n',
        'utf8',
    );
    return dir;
}

// Run the real router CLI and return its decision trace. `cwd` selects the project
// whose versions are inspected; FAIF_ROOT keeps the framework layers resolvable
// from an out-of-tree project, which is how a real host is laid out.
function routeTrace(task, { cwd = ROOT, env = {} } = {}) {
    const result = spawnSync(process.execPath, [ROUTER, task, '--json'], {
        cwd,
        encoding: 'utf8',
        timeout: 120000,
        env: { ...process.env, ...env },
    });
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout).decisionTrace;
}

test('RO 1: the trace carries task -> signals -> route -> persona -> skills -> reasons', () => {
    const trace = routeTrace('add react form state', { cwd: ROOT, env: { FAIF_ROOT: ROOT } });

    assert.equal(trace.input.task, 'add react form state');
    assert.equal(typeof trace.classification.taskType, 'string');
    assert.ok(Array.isArray(trace.signals.candidateTriggers), 'candidate routes must be reported');
    assert.ok(
        trace.signals.candidateTriggers.length > 0,
        'the router considered at least one candidate',
    );
    for (const candidate of trace.signals.candidateTriggers) {
        assert.equal(typeof candidate.name, 'string');
        assert.equal(typeof candidate.score, 'number');
        assert.ok(
            Array.isArray(candidate.reasons),
            'each candidate must carry machine-readable reasons',
        );
    }
    assert.equal(typeof trace.decisions.primaryTrigger, 'string');
    assert.ok(trace.decisions.personas.length > 0, 'a persona must be selected');
    assert.ok(Array.isArray(trace.decisions.skills), 'skills must be reported');

    const stages = trace.rationale.map((r) => r.stage);
    for (const required of [
        'classification',
        'trigger-selection',
        'persona-selection',
        'skill-selection',
        'context-selection',
    ]) {
        assert.ok(stages.includes(required), `the trace must explain the ${required} stage`);
    }
    for (const entry of trace.rationale) {
        assert.equal(typeof entry.rule, 'string', `${entry.stage} must name the rule it applied`);
        assert.notEqual(entry.rule, '', `${entry.stage} must name the rule it applied`);
        assert.ok('decision' in entry, `${entry.stage} must record what it decided`);
    }
});

test("RO 2: a version-aware decision is explained from the resolver's own result", () => {
    // React 18 — the resolved major wins and selects the matching rule family
    const eighteen = routeTrace('add react form state', {
        cwd: fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } }),
        env: { FAIF_ROOT: ROOT },
    });
    const r18 = eighteen.versions.decisions.find((d) => d.technology === 'react');
    assert.ok(r18, 'the trace must report the react decision');
    assert.equal(r18.major, 18);
    assert.equal(r18.majorSource, 'resolved');
    assert.equal(r18.ruleFamily, 'frontend/react-18');
    assert.equal(r18.status, 'version-routed');
    assert.ok(r18.reason && r18.reason.length > 0, 'a version decision needs a reason');
    assert.ok(
        eighteen.versions.appliedRules.includes('frontend/react-18'),
        'the selected family must reach the context',
    );

    // React 19 — a different major, a different family
    const nineteen = routeTrace('add react form state', {
        cwd: fixture({ dependencies: { react: '^19.0.0' }, resolved: { react: '19.2.8' } }),
        env: { FAIF_ROOT: ROOT },
    });
    const r19 = nineteen.versions.decisions.find((d) => d.technology === 'react');
    assert.equal(r19.major, 19);
    assert.equal(r19.ruleFamily, 'frontend/react-19');
    assert.notEqual(
        r18.ruleFamily,
        r19.ruleFamily,
        'the trace must reflect the version-aware difference',
    );

    // Unknown version — generic family, no inferred major
    const unknown = routeTrace('add react form state', {
        cwd: fixture({}),
        env: { FAIF_ROOT: ROOT },
    });
    const rNone = unknown.versions.decisions.find((d) => d.technology === 'react');
    assert.equal(rNone.major, null, 'an unknown version must not gain a major');
    assert.equal(rNone.ruleFamily, 'frontend/react', 'an unknown version keeps the generic family');
    assert.equal(rNone.status, 'unresolved');
    assert.equal(unknown.versions.appliedRules.includes('frontend/react-19'), false);

    // …and the reasoning is reachable as a rationale stage, not only as data
    const stage = eighteen.rationale.find((r) => r.stage === 'version-routing');
    assert.ok(stage, 'the trace must explain version routing as a stage');
    assert.ok(
        stage.evidence.some((e) => e.startsWith('react:')),
        'the stage must cite the technology evidence',
    );
});

test('RO 3: the trace contains no machine-specific path', () => {
    const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
    const trace = routeTrace('add react form state', { cwd: project, env: { FAIF_ROOT: ROOT } });
    const text = JSON.stringify(trace);

    assert.doesNotMatch(text, /[A-Za-z]:[\\/]/, 'no Windows absolute path');
    assert.doesNotMatch(
        text,
        /(^|[^A-Za-z0-9])\/(home|Users|root|tmp|var|opt|mnt|private)\//,
        'no POSIX absolute path',
    );
    assert.equal(text.includes(ROOT), false, 'the framework checkout path must not appear');
    assert.equal(text.includes(project), false, 'the project path must not appear');
    assert.ok(trace.decisions.personas.length > 0, 'the routing data itself must stay complete');
    assert.ok(trace.versions.decisions.length > 0);
});

test('RO 4: the same input yields the same decision structure', () => {
    const cwd = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
    const first = routeTrace('add react form state', { cwd, env: { FAIF_ROOT: ROOT } });
    const second = routeTrace('add react form state', { cwd, env: { FAIF_ROOT: ROOT } });

    assert.equal(first.deterministic, true, 'the trace declares itself deterministic');
    assert.deepEqual(second, first, 'a repeated decision must be structurally identical');
    assert.deepEqual(second.decisions.primaryTrigger, first.decisions.primaryTrigger);
    assert.deepEqual(second.decisions.personas, first.decisions.personas);
    assert.deepEqual(second.decisions.skills, first.decisions.skills);
    assert.deepEqual(second.versions, first.versions);
    assert.deepEqual(second.rationale, first.rationale);
});

test('RO 5: the router trace does not depend on a host agent', () => {
    const cwd = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
    const plain = routeTrace('add react form state', { cwd, env: { FAIF_ROOT: ROOT } });

    // The decision is unchanged when a different host agent is configured…
    for (const [id, command] of [
        ['cline', 'cline --version'],
        ['copilot', 'copilot --version'],
        ['claude', 'claude --version'],
        ['cursor', 'cursor-agent --version'],
    ]) {
        const withAgent = routeTrace('add react form state', {
            cwd,
            env: { FAIF_ROOT: ROOT, FAIF_REAL_AGENT_ID: id, FAIF_HOST_AGENT_COMMAND: command },
        });
        assert.deepEqual(withAgent, plain, `the router decision must not depend on ${id}`);
    }

    // …and the router itself never reaches an agent adapter, detector or selector.
    const source = fs.readFileSync(ROUTER, 'utf8');
    for (const match of source.matchAll(/require\(['"]\.\/([^'"]+)['"]\)/g)) {
        assert.doesNotMatch(
            match[1],
            /agent-(adapter|detector|selection|executor)|^host-agent/,
            `route-task must not require ${match[1]}`,
        );
    }
    // the trace describes a routing decision, not a host agent
    const text = JSON.stringify(plain);
    for (const agent of ['cline', 'copilot', 'claude', 'cursor-agent']) {
        assert.equal(
            text.toLowerCase().includes(agent),
            false,
            `the trace must not mention ${agent}`,
        );
    }
});
