// scripts/test/adapter-registry.test.js — adapter identity has exactly one source.
//
// The failure this locks: adapter identity was declared in four places at once
// (agent-paths AGENTS, adapter-runtime LABELS/DEFAULT_ROOTS/SPECS, doctor
// ADAPTER_ROOTS, E2E ADAPTER_SPECS). They had already drifted — adapter-runtime
// called Codex `Codex` while the other two called it `Codex CLI` — and adding an
// adapter meant editing every table by hand.
//
// What is locked:
//   R1  every adapter is registered, with a complete and well-formed descriptor
//   R2  the public shape of each existing adapter is preserved (ids, labels,
//       roots, env vars, bootstrap specs, skills layout)
//   R3  every consumer is a DERIVED view: no module restates adapter identity
//   R4  config/agents/<id>.config.json nativeConfigDir agrees with adapterRoot
//   R5  the installer layer overrides point at directories that exist
//   R6  the registry carries no per-host / per-run state
//   R7  the E2E harness reads the registry instead of keeping a private table
//
// Run: node --test scripts/test/adapter-registry.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const registry = require(path.join(SCRIPTS, 'adapter-registry.js'));

// The adapters that existed before the registry was introduced. A rename or a
// dropped adapter must be a deliberate, visible change here.
const EXPECTED_IDS = ['cline', 'claude', 'cursor', 'gemini', 'codex', 'copilot'];

// The identity each adapter had before consolidation, recorded verbatim. These
// are the values callers and installed hosts depend on.
const EXPECTED = {
    cline: {
        name: 'Cline',
        env: 'CLINE_HOME',
        adapterRoot: '.cline',
        runtimeRoot: '.cline/runtime',
        file: '00-faif-runtime.md',
        dir: '.cline/rules',
    },
    claude: {
        name: 'Claude Code',
        env: 'CLAUDE_HOME',
        adapterRoot: '.claude',
        runtimeRoot: '.claude/runtime',
        file: 'CLAUDE.md',
        dir: '',
    },
    cursor: {
        name: 'Cursor',
        env: 'CURSOR_HOME',
        adapterRoot: '.cursor',
        runtimeRoot: '.cursor/runtime',
        file: '00-faif-runtime.mdc',
        dir: '.cursor/rules',
    },
    gemini: {
        name: 'Gemini CLI',
        env: 'GEMINI_HOME',
        adapterRoot: '.gemini/framework',
        runtimeRoot: '.gemini/framework/runtime',
        file: 'GEMINI.md',
        dir: '',
    },
    codex: {
        name: 'Codex CLI',
        env: 'CODEX_HOME',
        adapterRoot: '.agents/framework',
        runtimeRoot: '.agents/framework/runtime',
        file: 'AGENTS.md',
        dir: '',
    },
    copilot: {
        name: 'GitHub Copilot',
        env: 'FAIF_COPILOT_HOME',
        adapterRoot: '.github',
        runtimeRoot: '.github/runtime',
        file: 'agents/faif.agent.md',
        dir: '.github',
    },
};

test('R1: every adapter is registered with a complete descriptor', () => {
    assert.deepEqual(
        [...registry.ADAPTER_IDS].sort(),
        [...EXPECTED_IDS].sort(),
        'the adapter set must not change silently',
    );
    for (const id of registry.ADAPTER_IDS) {
        const a = registry.get(id);
        assert.ok(a, `${id} must resolve`);
        assert.equal(a.id, id, `${id}: key and id must agree`);
        for (const field of [
            'name',
            'env',
            'default',
            'adapterRoot',
            'runtimeRoot',
            'bootstrap',
            'layers',
        ]) {
            assert.ok(a[field] !== undefined, `${id}: ${field} is required`);
        }
        assert.equal(typeof a.default, 'function', `${id}: default must be a function`);
        assert.ok(path.isAbsolute(a.default()), `${id}: default must be absolute`);
        assert.equal(typeof a.bootstrap.file, 'string', `${id}: bootstrap.file required`);
        assert.equal(typeof a.bootstrap.dir, 'string', `${id}: bootstrap.dir required`);
        assert.equal(typeof a.layers, 'object', `${id}: layers must be an object`);
    }
    assert.equal(registry.isAdapter('cline'), true);
    assert.equal(registry.isAdapter('nope'), false);
    assert.equal(registry.get('nope'), null);
});

test('R2: the pre-consolidation identity of every adapter is preserved', () => {
    for (const [id, want] of Object.entries(EXPECTED)) {
        const a = registry.get(id);
        assert.equal(a.name, want.name, `${id}: label`);
        assert.equal(a.env, want.env, `${id}: env override`);
        assert.equal(a.adapterRoot, want.adapterRoot, `${id}: adapter root`);
        assert.equal(a.runtimeRoot, want.runtimeRoot, `${id}: runtime root`);
        assert.equal(a.bootstrap.file, want.file, `${id}: bootstrap file`);
        assert.equal(a.bootstrap.dir, want.dir, `${id}: bootstrap dir`);
    }
    // Copilot is the one adapter that needs a globalDir: a global install must not
    // write into the caller's project.
    assert.equal(
        registry.get('copilot').bootstrap.globalDir,
        '',
        'copilot keeps its globalDir contract',
    );
    // Cline is the one adapter that must not copy skills per project.
    assert.deepEqual(registry.skipLayersPerProject('cline'), ['skills']);
    assert.deepEqual(registry.skipLayersPerProject('claude'), []);
    // Cursor reads skills only as <skills-root>/**/<name>/SKILL.md, so the raw
    // layer is skipped the same way Cline's is — export-to-cursor.js delivers
    // the converted form instead.
    assert.deepEqual(registry.skipLayersPerProject('cursor'), ['skills']);
});

test('R3: every consumer is a derived view, not a restated table', () => {
    const agentPaths = require(path.join(SCRIPTS, 'agent-paths.js'));
    const adapterRuntime = require(path.join(SCRIPTS, 'adapter-runtime.js'));

    // The legacy public shapes still exist and still carry the same values.
    for (const [id, want] of Object.entries(EXPECTED)) {
        assert.equal(agentPaths.AGENTS[id].name, want.name, `${id}: agent-paths label`);
        assert.equal(agentPaths.AGENTS[id].env, want.env, `${id}: agent-paths env`);
        assert.equal(
            agentPaths.AGENTS[id].adapterRoot,
            want.adapterRoot,
            `${id}: agent-paths root`,
        );
        assert.equal(adapterRuntime.SPECS[id].file, want.file, `${id}: adapter-runtime spec file`);
        assert.equal(
            adapterRuntime.DEFAULT_ROOTS[id],
            want.runtimeRoot,
            `${id}: adapter-runtime runtime root`,
        );
    }

    // ...and each module computes them from the registry instead of declaring them.
    for (const [file, pattern, why] of [
        ['agent-paths.js', /const AGENTS = \{/, 'AGENTS must not be a literal table'],
        [
            'adapter-runtime.js',
            /const (LABELS|DEFAULT_ROOTS|SPECS) = \{/,
            'adapter identity must not be a literal table',
        ],
        ['doctor.js', /ADAPTER_ROOTS = \[/, 'ADAPTER_ROOTS must not be a literal list'],
    ]) {
        const src = fs.readFileSync(path.join(SCRIPTS, file), 'utf8');
        assert.doesNotMatch(src, pattern, `${file}: ${why}`);
        assert.match(
            src,
            /require\(["']\.\/adapter-registry["']\)/,
            `${file} must read the canonical registry`,
        );
    }

    // doctor's roots are the first path segment of each adapter root.
    const roots = registry.adapterRootsView();
    assert.deepEqual(roots, ['.cline', '.claude', '.cursor', '.gemini', '.agents', '.github']);
    assert.equal(new Set(roots).size, roots.length, 'roots must be de-duplicated');
});

test('R4: config/agents/<id>.config.json agrees with the registry', () => {
    for (const id of registry.ADAPTER_IDS) {
        const file = path.join(ROOT, 'config', 'agents', `${id}.config.json`);
        assert.ok(fs.existsSync(file), `missing agent config for ${id}`);
        const cfg = JSON.parse(fs.readFileSync(file, 'utf8'));
        assert.equal(cfg.agentId, id, `${id}: config agentId must match the registry id`);
        assert.equal(
            cfg.agentSettings.nativeConfigDir,
            registry.get(id).adapterRoot,
            `${id}: nativeConfigDir has drifted from the canonical adapterRoot`,
        );
    }
});

test('R5: installer layer overrides name a real destination and a real layer', () => {
    // The values are DESTINATIONS relative to the adapter root (where a layer is
    // written inside <root>/<adapter>/…), so they are not repo paths and must not
    // be existence-checked against the checkout. What must hold is that each key
    // is a real framework layer and each value is a sane relative destination.
    const layers = fs.readFileSync(path.join(SCRIPTS, 'install-agent.js'), 'utf8');
    const declared = (layers.match(/const LAYERS = \[([\s\S]*?)\]/) || [])[1] || '';
    const known = new Set(
        declared
            .split(',')
            .map((s) => s.trim().replace(/^"|"$/g, ''))
            .filter(Boolean),
    );

    for (const id of registry.ADAPTER_IDS) {
        for (const [layer, dest] of Object.entries(registry.layersView(id))) {
            assert.ok(known.has(layer), `${id}: override targets an unknown layer "${layer}"`);
            assert.ok(
                !path.isAbsolute(dest),
                `${id}: override destination for ${layer} must stay relative`,
            );
            assert.ok(
                !dest.includes('..'),
                `${id}: override destination for ${layer} must not escape the adapter root`,
            );
        }
    }
    // Cline's command layer must be the canonical `commands/` directory. It used
    // to be `prompts/commands`, which does not exist anywhere, so the Cline command
    // install silently wrote nothing.
    assert.equal(registry.layersView('cline').commands, 'commands');
    assert.equal(
        fs.existsSync(path.join(ROOT, 'prompts', 'commands')),
        false,
        'prompts/commands must not reappear',
    );
    // The canonical command layer itself must exist and be non-empty.
    const cmdDir = path.join(ROOT, 'commands');
    assert.ok(fs.existsSync(cmdDir), 'commands/ must exist');
    assert.ok(
        fs.readdirSync(cmdDir).filter((f) => f.endsWith('.md')).length > 0,
        'commands/ must contain commands',
    );
});

test('R6: the registry holds no per-host or per-run state', () => {
    const forbidden = [
        'health',
        'status',
        'ready',
        'readiness',
        'detected',
        'executable',
        'temp',
        'tmp',
        'runid',
        'state',
        'candidates',
    ];
    for (const id of registry.ADAPTER_IDS) {
        for (const key of Object.keys(registry.get(id))) {
            for (const bad of forbidden) {
                assert.ok(
                    !key.toLowerCase().includes(bad),
                    `${id}: registry must not carry ${bad} state (${key})`,
                );
            }
        }
    }
});

test('R7: the E2E harness has no private adapter table', () => {
    const src = fs.readFileSync(path.join(SCRIPTS, 'test', 'e2e-real-agent.js'), 'utf8');
    assert.doesNotMatch(
        src,
        /const ADAPTER_SPECS = \{/,
        'the harness must not declare its own adapter table',
    );
    assert.match(src, /adapter-registry\.js/, 'the harness must read the canonical registry');
    // The registry is probed in a child process on purpose: a direct require would
    // populate require.cache and fail the harness's foreignModules === 0 gate.
    assert.match(
        src,
        /spawnSync\(process\.execPath/,
        'the registry probe must run in a child process',
    );
    assert.match(src, /readAdapterSpecsFromRegistry/, 'the probe helper must be used');
});
