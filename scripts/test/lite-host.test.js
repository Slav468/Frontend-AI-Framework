// scripts/test/lite-host.test.js — a lite host installs only the mandatory core.
//
// The install profile is explicit (`--mode=full|lite`), and both profiles come
// from the same canonical planner (scripts/runtime-payload.js). Nothing here
// maintains a second file list.
//
// What is locked:
//   L1  full install is unchanged (core + optional, 61 scripts)
//   L2  lite install succeeds
//   L3  lite contains every core file
//   L4  lite contains no optional capability
//   L5  lite contains no benchmark/eval/audit/guardrail tooling
//   L6  lite config closure is complete
//   L7  lite agent-config closure is complete
//   L8  lite runtime loads no framework-checkout module
//   L9  lite has no missing script and every require resolves
//   L10 both plans are deterministic across repeated installs
//   L11 the mandatory lifecycle runs on a lite host (Task → Context → Router →
//       Agent → Verification), from the installed core, with integrity evidence
//
// Run: node --test scripts/test/lite-host.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const node = process.execPath;
const payload = require(path.join(SCRIPTS, 'runtime-payload.js'));
const INSTALL = path.join(SCRIPTS, 'install-agent.js');

const TOOLING = [
    'benchmark.js',
    'benchmark-matrix.js',
    'run-evals.js',
    'evals-check.js',
    'evals-staleness.js',
    'reproducibility.js',
    'reproducibility-compare.js',
    'architecture-audit.js',
    'security-audit.js',
    'hardening-audit.js',
    'layer-audit.js',
    'runtime-final-audit.js',
    'coverage.js',
    'build-coverage.js',
    'dependency-guardrail.js',
    'agent-adapter-smoke.js',
    'large-repo-smoke.js',
];

// A real project, installed in a throwaway host. Never the developer's project.
function install(mode, name) {
    const host = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-lite-'));
    fs.writeFileSync(
        path.join(host, 'package.json'),
        JSON.stringify({ name: name || 'host', version: '0.1.0', private: true }, null, 2) + '\n',
        'utf8',
    );
    const result = spawnSync(node, [INSTALL, 'cline', `--cwd=${host}`, `--mode=${mode}`], {
        cwd: ROOT,
        encoding: 'utf8',
        timeout: 180000,
        env: { ...process.env, CLINE_HOME: path.join(host, '.cline-home') },
    });
    return {
        host,
        result,
        scripts: path.join(host, '.cline', 'runtime', 'scripts'),
        config: path.join(host, '.cline', 'runtime', 'config'),
    };
}

const listed = (dir) => new Set(fs.readdirSync(dir));
const plan = payload.plan(ROOT);

test('L1: the full install is unchanged — core plus optional capabilities', () => {
    const { result, host, scripts } = install('full', 'full-host');
    assert.equal(result.status, 0, result.stderr);
    const present = listed(scripts);
    for (const name of plan.core.scripts)
        assert.ok(present.has(name), `full host must keep ${name}`);
    for (const name of plan.optional.scripts)
        assert.ok(present.has(name), `full host must keep optional ${name}`);
    assert.equal(
        present.size,
        plan.scripts.length,
        'a full host receives exactly the planned payload',
    );
    // the full bootstrap still advertises the capabilities it installed
    const bootstrap = fs.readFileSync(
        path.join(host, '.cline', 'rules', '00-faif-runtime.md'),
        'utf8',
    );
    assert.match(
        bootstrap,
        /agent-executor\.js/,
        'the full host must still be told about the execution bridge',
    );
    assert.match(
        bootstrap,
        /feedback-command\.js/,
        'the full host must still be told about framework-level operations',
    );
});

test('L2/L3: a lite install succeeds and contains every core file', () => {
    const { result, scripts } = install('lite', 'lite-host');
    assert.equal(result.status, 0, result.stderr);
    const present = listed(scripts);
    for (const name of plan.core.scripts) {
        assert.ok(present.has(name), `lite host must install core file ${name}`);
    }
    assert.equal(
        present.size,
        plan.core.scripts.length,
        'a lite host receives exactly the core closure, nothing more',
    );
    assert.deepEqual(
        plan.core.missingScripts,
        [],
        'the core closure must be complete before installing lite',
    );
});

test('L4/L5: a lite host excludes optional capabilities and all tooling', () => {
    const { result, scripts } = install('lite', 'lite-host');
    assert.equal(result.status, 0, result.stderr);
    const present = listed(scripts);
    for (const name of plan.optional.scripts) {
        assert.equal(
            present.has(name),
            false,
            `${name} is optional and must not be installed in a lite host`,
        );
    }
    for (const name of TOOLING) {
        assert.equal(
            present.has(name),
            false,
            `${name} is tooling and must not be installed in a lite host`,
        );
    }
    // and it is genuinely not reachable any other way: nothing left on disk requires them
    for (const name of plan.core.scripts) {
        const source = fs.readFileSync(path.join(scripts, name), 'utf8');
        for (const match of source.matchAll(/require\(['"]\.\/([^'"]+)['"]\)/g)) {
            const dep = match[1].endsWith('.js') ? match[1] : `${match[1]}.js`;
            assert.ok(
                present.has(dep),
                `lite host: ${name} requires ${dep}, which is not installed`,
            );
        }
    }
});

test('L6/L7: a lite host receives a complete config and agent-config closure', () => {
    const { result, scripts, config } = install('lite', 'lite-host');
    assert.equal(result.status, 0, result.stderr);
    const presentConfig = listed(config);
    for (const name of plan.core.configs) {
        assert.ok(presentConfig.has(name), `lite host must receive config/${name}`);
    }
    for (const name of plan.core.agentConfigs) {
        assert.ok(fs.existsSync(path.join(config, name)), `lite host must receive config/${name}`);
    }
    // every config a lite script requires directly must be there
    for (const name of listed(scripts)) {
        const source = fs.readFileSync(path.join(scripts, name), 'utf8');
        for (const match of source.matchAll(/require\(['"][^'"]*config\/([^'"]+\.json)['"]\)/g)) {
            assert.ok(
                fs.existsSync(path.join(config, match[1])),
                `lite host: ${name} requires config/${match[1]}`,
            );
        }
    }
    // the config closure is derived, never "copy everything": it equals the core one
    assert.deepEqual(
        [...plan.core.configs].sort(),
        [...plan.configs].sort(),
        'core and full share one config closure today',
    );
});

test('L10: both install plans are deterministic', () => {
    const first = install('lite', 'lite-a');
    const second = install('lite', 'lite-b');
    assert.equal(first.result.status, 0, first.result.stderr);
    assert.equal(second.result.status, 0, second.result.stderr);
    assert.deepEqual(
        [...listed(first.scripts)].sort(),
        [...listed(second.scripts)].sort(),
        'two lite installs must agree',
    );
    assert.deepEqual(
        plan.core.scripts,
        payload.coreScripts(ROOT).scripts,
        'the plan must be reproducible',
    );
});

// A deterministic stand-in agent. It lives in the host and is reached only
// through the documented host-agent bridge, exactly as in the installed-host E2E.
const AGENT_SOURCE = `'use strict';
const fs = require('fs');
fs.mkdirSync('src', { recursive: true });
fs.writeFileSync('src/artifact.ts', 'PASS\\n');
`;

const VERIFY_FIXTURE = `'use strict';
const fs = require('fs');
if (fs.readFileSync('src/artifact.ts', 'utf8').trim() !== 'PASS') { console.error('ARTIFACT_NOT_REPAIRED'); process.exit(1); }
console.log('LITE_FIXTURE_PASS');
`;

test('L12: no npm script the installer wires may point at a file it did not ship', () => {
    // report-gap.js is an OPTIONAL module, so a lite host legitimately does not
    // receive it. The installer used to write `npm run report-gap` into the host
    // manifest regardless of profile, leaving every lite host with a script that
    // failed on a module that was never delivered. The rule is general, not
    // specific to that script: whatever the installer wires must exist.
    for (const mode of ['full', 'lite']) {
        const { host, result, scripts } = install(mode, `host-${mode}`);
        assert.equal(
            result.status,
            0,
            `${mode}: install must succeed\n${result.stdout}\n${result.stderr}`,
        );
        const hostPkg = JSON.parse(fs.readFileSync(path.join(host, 'package.json'), 'utf8'));
        for (const [name, command] of Object.entries(hostPkg.scripts || {})) {
            const m = String(command).match(/runtime\/scripts\/([\w.-]+\.js)/);
            if (!m) continue;
            assert.equal(
                fs.existsSync(path.join(scripts, m[1])),
                true,
                `${mode}: npm script "${name}" points at ${m[1]}, which the ${mode} profile did not install`,
            );
        }
        // The two profiles are genuinely different here, so the check above is not
        // passing merely because everything is always shipped.
        if (mode === 'lite') {
            assert.equal(
                fs.existsSync(path.join(scripts, 'report-gap.js')),
                false,
                'lite must not ship the optional report-gap module',
            );
            assert.equal(
                (hostPkg.scripts || {})['report-gap'],
                undefined,
                'lite must not wire an npm script for a module it does not ship',
            );
        } else {
            assert.equal(
                (hostPkg.scripts || {})['report-gap'],
                'node .cline/runtime/scripts/report-gap.js',
                'full must keep wiring the report-gap script it ships',
            );
        }
    }
});

test('L8/L9/L11: the mandatory lifecycle runs on a lite host', async () => {
    const { result, host, scripts } = install('lite', 'lite-runtime-host');
    assert.equal(result.status, 0, result.stderr);
    const present = listed(scripts);
    for (const name of plan.core.scripts)
        assert.ok(present.has(name), `lite host must ship ${name}`);

    // a project whose verification gate is the FAIF project test
    fs.writeFileSync(path.join(host, 'verify-fixture.js'), VERIFY_FIXTURE, 'utf8');
    fs.writeFileSync(
        path.join(host, 'gates.js'),
        "'use strict';\nconsole.log(process.argv[2] + ': OK');\n",
        'utf8',
    );
    fs.writeFileSync(
        path.join(host, 'package.json'),
        JSON.stringify(
            {
                name: 'lite-runtime-host',
                version: '0.1.0',
                private: true,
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
        'utf8',
    );
    fs.writeFileSync(path.join(host, 'agent.js'), AGENT_SOURCE, 'utf8');
    fs.writeFileSync(path.join(host, '.gitignore'), '.faif/\n.cline/\nnode_modules/\n', 'utf8');
    fs.mkdirSync(path.join(host, 'src'), { recursive: true });
    fs.writeFileSync(path.join(host, 'src', 'artifact.ts'), 'BROKEN\n', 'utf8');
    // A real project has history. Without an initial commit every file is untracked
    // and `git status --short` collapses a new directory to `?? src/`, which would
    // hide the agent's edit from the changed-file accounting.
    spawnSync('git', ['init', '-q'], { cwd: host, encoding: 'utf8' });
    spawnSync('git', ['add', '-A'], { cwd: host, encoding: 'utf8' });
    spawnSync(
        'git',
        [
            '-c',
            'user.email=faif@example.invalid',
            '-c',
            'user.name=FAIF',
            'commit',
            '-qm',
            'fixture',
        ],
        { cwd: host, encoding: 'utf8' },
    );

    // L9 — nothing the lite host ships is missing a dependency
    for (const name of present) {
        const source = fs.readFileSync(path.join(scripts, name), 'utf8');
        for (const match of source.matchAll(/require\(['"]\.\/([^'"]+)['"]\)/g)) {
            const dep = match[1].endsWith('.js') ? match[1] : `${match[1]}.js`;
            assert.ok(present.has(dep), `${name} requires ${dep}, missing from the lite host`);
        }
    }

    // run the INSTALLED core — the runtime under test is the lite copy
    const runtimePath = path.join(scripts, 'runtime.js');
    assert.ok(
        require.resolve(runtimePath).startsWith(host),
        'the runtime must resolve inside the lite host',
    );
    const installedRuntime = require(runtimePath);
    const adapter = path.join(scripts, 'host-agent-adapter.js');
    // the agent command reaches the host through the documented bridge, exactly as a
    // real Cline/Copilot host would — never as a baked-in path
    const previous = process.env.FAIF_HOST_AGENT_COMMAND;
    process.env.FAIF_HOST_AGENT_COMMAND = `"${node}" "${path.join(host, 'agent.js')}" "{task}" --cwd "${host}"`;
    let state;
    try {
        state = await installedRuntime.run(
            host,
            'Repair src/artifact.ts so the project test passes.',
            {
                paths: ['src/artifact.ts'],
                implementCommand: `"${node}" "${adapter}" --project="${host}" --task="{task}"`,
                maxAttempts: 1,
                maxFiles: 12,
                agentTimeoutMs: 120000,
                force: true,
            },
        );
    } finally {
        if (previous === undefined) delete process.env.FAIF_HOST_AGENT_COMMAND;
        else process.env.FAIF_HOST_AGENT_COMMAND = previous;
    }

    // L11 — the mandatory lifecycle completed
    const v = state.attempts[0].verification;
    assert.equal(
        state.status,
        'PASS',
        `lite lifecycle failed: ${JSON.stringify(state.implementation)}`,
    );
    assert.equal(state.implementation.status, 'PASS');
    assert.equal(
        v.status,
        'PASS',
        `verification must pass on the lite host: ${JSON.stringify(v.summary)}`,
    );
    assert.equal(
        fs.readFileSync(path.join(host, 'src', 'artifact.ts'), 'utf8').trim(),
        'PASS',
        'the agent must have edited the workspace',
    );
    assert.ok(
        state.route.decisionTrace,
        'the router decision trace must be persisted on a lite host',
    );
    assert.ok(
        fs.existsSync(path.join(host, '.faif', 'runtime-integrity.json')),
        'integrity evidence must be written',
    );
    assert.ok(
        fs.existsSync(path.join(host, '.faif', 'evidence-provenance')),
        'runtime evidence must be written',
    );

    // L8 — provenance: no framework-checkout module took part in the lite lifecycle.
    // Two exclusions, both explicit: the test directory (this file) and
    // `runtime-payload.js`, which this harness loads to compute the plan and which
    // is an installer tool — it is in neither the full payload nor the lite core, so
    // a host can never have it.
    const testDir = path.join(ROOT, 'scripts', 'test') + path.sep;
    const harnessOwn = path.join(ROOT, 'scripts', 'runtime-payload.js');
    const foreign = Object.keys(require.cache).filter(
        (f) =>
            f.startsWith(path.join(ROOT, 'scripts') + path.sep) &&
            !f.startsWith(testDir) &&
            f !== harnessOwn,
    );
    assert.deepEqual(
        foreign,
        [],
        `the lite lifecycle must not load checkout modules: ${foreign.join(', ')}`,
    );
    // and the trace carries no machine-specific path
    assert.equal(JSON.stringify(state.route.decisionTrace).includes(ROOT), false);
});
