// Configuration Layer v1: ConfigResolver precedence/merge determinism, the
// default configuration probe wired into readiness, and the Config Adapter
// (canonical config -> native agent config) translation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const resolver = require(path.join(SCRIPTS, 'config-resolver.js'));
const probe = require(path.join(SCRIPTS, 'agent-config-probe.js'));
const configAdapterContract = require(path.join(SCRIPTS, 'config-adapter-contract.js'));
const configAdapters = require(path.join(SCRIPTS, 'config-adapter-registry.js'));
const readinessContract = require(path.join(SCRIPTS, 'agent-readiness-contract.js'));

function makeFramework(globalConfig, agentConfigs = {}) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-config-framework-'));
    fs.mkdirSync(path.join(root, 'config', 'agents'), { recursive: true });
    if (globalConfig !== undefined) {
        fs.writeFileSync(
            path.join(root, 'config', 'agents', 'global.config.json'),
            typeof globalConfig === 'string' ? globalConfig : JSON.stringify(globalConfig),
        );
    }
    for (const [agentId, value] of Object.entries(agentConfigs)) {
        fs.writeFileSync(
            path.join(root, 'config', 'agents', `${agentId}.config.json`),
            typeof value === 'string' ? value : JSON.stringify(value),
        );
    }
    return root;
}

function makeProject() {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'faif-config-project-'));
}

function writeProjectConfig(project, value, agentId) {
    const dir = agentId
        ? path.join(project, '.faif', 'config', 'agents')
        : path.join(project, '.faif', 'config');
    fs.mkdirSync(dir, { recursive: true });
    const file = agentId
        ? path.join(dir, `${agentId}.config.json`)
        : path.join(dir, 'project.config.json');
    fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
}

// --------------------------------------------------------------- precedence

test('ConfigResolver: missing layers resolve to an empty, valid, present:false layer', () => {
    const framework = makeFramework();
    const project = makeProject();
    const result = resolver.resolve({ project, agentId: 'cline', frameworkRoot: framework });
    assert.equal(result.status, 'OK');
    assert.deepEqual(result.effective, {});
    for (const layer of result.layers) {
        assert.equal(layer.present, false);
        assert.equal(layer.valid, true);
    }
});

test('ConfigResolver: precedence is framework < agent-defaults < project < project-agent < task', () => {
    const framework = makeFramework({ label: 'framework' }, { cline: { label: 'agent-defaults' } });
    const project = makeProject();
    writeProjectConfig(project, { label: 'project' });
    writeProjectConfig(project, { label: 'project-agent' }, 'cline');
    const result = resolver.resolve({
        project,
        agentId: 'cline',
        frameworkRoot: framework,
        task: { config: { label: 'task' } },
    });
    assert.equal(result.effective.label, 'task');
    assert.deepEqual(result.provenance.label, [
        'framework',
        'agent-defaults',
        'project',
        'project-agent',
        'task',
    ]);
});

test('ConfigResolver: a more specific layer overrides only the keys it sets, not siblings', () => {
    const framework = makeFramework({ a: 'framework', b: 'framework' });
    const project = makeProject();
    writeProjectConfig(project, { a: 'project' });
    const result = resolver.resolve({ project, agentId: 'cline', frameworkRoot: framework });
    assert.equal(result.effective.a, 'project');
    assert.equal(result.effective.b, 'framework');
});

test('ConfigResolver: without an agentId, only framework and project layers are consulted', () => {
    const framework = makeFramework({ scope: 'framework' }, { cline: { scope: 'agent-defaults' } });
    const project = makeProject();
    const result = resolver.resolve({ project, frameworkRoot: framework });
    assert.equal(result.agentId, null);
    assert.equal(result.effective.scope, 'framework');
    const agentDefaultsLayer = resolver.layerByName(result, 'agent-defaults');
    assert.equal(agentDefaultsLayer.present, false);
});

// --------------------------------------------------------------------- merge

test('ConfigResolver: array fields are concatenated and de-duplicated by id, deterministically', () => {
    const framework = makeFramework({ rules: [{ id: 'a' }, { id: 'b' }] });
    const project = makeProject();
    writeProjectConfig(project, { rules: [{ id: 'b', note: 'overridden' }, { id: 'c' }] });
    const result = resolver.resolve({ project, agentId: 'cline', frameworkRoot: framework });
    assert.deepEqual(result.effective.rules, [
        { id: 'a' },
        { id: 'b', note: 'overridden' },
        { id: 'c' },
    ]);
});

test('ConfigResolver: plain object fields deep-merge instead of replacing wholesale', () => {
    const framework = makeFramework({ agentSettings: { handoffPreferred: true, timeoutMs: 1000 } });
    const project = makeProject();
    writeProjectConfig(project, { agentSettings: { timeoutMs: 5000 } });
    const result = resolver.resolve({ project, agentId: 'cline', frameworkRoot: framework });
    assert.deepEqual(result.effective.agentSettings, { handoffPreferred: true, timeoutMs: 5000 });
});

test('ConfigResolver: merge result does not depend on which layer file happens to exist first on disk', () => {
    const frameworkA = makeFramework({ x: 1, list: [{ id: 'one' }] }, { cline: { x: 2 } });
    const projectA = makeProject();
    writeProjectConfig(projectA, { list: [{ id: 'two' }] });
    const first = resolver.resolve({
        project: projectA,
        agentId: 'cline',
        frameworkRoot: frameworkA,
    });

    const frameworkB = makeFramework({ x: 1, list: [{ id: 'one' }] }, { cline: { x: 2 } });
    const projectB = makeProject();
    writeProjectConfig(projectB, { list: [{ id: 'two' }] });
    const second = resolver.resolve({
        project: projectB,
        agentId: 'cline',
        frameworkRoot: frameworkB,
    });

    assert.deepEqual(first.effective, second.effective);
});

// ------------------------------------------------------------------- errors

test('ConfigResolver: invalid JSON in a layer is reported and does not crash resolution', () => {
    const framework = makeFramework('{ not valid json');
    const project = makeProject();
    const result = resolver.resolve({ project, agentId: 'cline', frameworkRoot: framework });
    assert.equal(result.status, 'INVALID');
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0].code, 'LAYER_INVALID_JSON');
    assert.equal(result.errors[0].layer, 'framework');
});

test('ConfigResolver: a layer that is a JSON array (not an object) is rejected', () => {
    const framework = makeFramework([1, 2, 3]);
    const project = makeProject();
    const result = resolver.resolve({ project, agentId: 'cline', frameworkRoot: framework });
    assert.equal(result.status, 'INVALID');
    assert.equal(result.errors[0].code, 'LAYER_MUST_BE_OBJECT');
});

test('ConfigResolver: an invalid layer contributes nothing to the merge but other valid layers still apply', () => {
    const framework = makeFramework('not json at all');
    const project = makeProject();
    writeProjectConfig(project, { a: 'project' });
    const result = resolver.resolve({ project, agentId: 'cline', frameworkRoot: framework });
    assert.equal(result.status, 'INVALID');
    assert.equal(result.effective.a, 'project');
});

// --------------------------------------------------------------- probe

test('agent-config-probe: reports not-configured when no project-level layer exists', () => {
    const project = makeProject();
    assert.equal(probe.defaultConfigurationProbe('cline', { project }), 'not-configured');
});

test('agent-config-probe: reports configured when a project-agent layer exists', () => {
    const project = makeProject();
    writeProjectConfig(project, { rules: [] }, 'cline');
    assert.equal(probe.defaultConfigurationProbe('cline', { project }), 'configured');
});

test('agent-config-probe: reports configured when a project-wide layer exists, with no agent-specific file', () => {
    const project = makeProject();
    writeProjectConfig(project, { rules: [] });
    assert.equal(probe.defaultConfigurationProbe('cline', { project }), 'configured');
});

test('agent-config-probe: reports unknown (never a fabricated verdict) when a project layer is malformed', () => {
    const project = makeProject();
    writeProjectConfig(project, 'not json', 'cline');
    assert.equal(probe.defaultConfigurationProbe('cline', { project }), 'unknown');
});

test('agent-config-probe: reports unknown when projectConfigId or project is missing', () => {
    assert.equal(probe.defaultConfigurationProbe('', { project: makeProject() }), 'unknown');
    assert.equal(probe.defaultConfigurationProbe('cline', {}), 'unknown');
});

// ------------------------------------------- readiness integration (no if/else per agent)

test('Readiness: the configuration check uses the Config Resolver by default when no probe is injected', () => {
    const descriptor = {
        identity: { id: 'fixture-agent' },
        configuration: {
            globalConfigId: null,
            projectConfigId: 'fixture-agent',
            precedence: ['project', 'global'],
        },
        health: { readinessId: 'generic-readiness' },
    };
    const provider = {
        contractVersion: readinessContract.READINESS_CONTRACT_VERSION,
        readinessId: 'generic-readiness',
        agentId: 'fixture-agent',
        checks: ['configuration'],
        assess(context) {
            return {
                checks: [
                    {
                        id: 'configuration',
                        status:
                            context.configuration && context.configuration.status === 'configured'
                                ? 'PASS'
                                : 'WARN',
                    },
                ],
            };
        },
    };
    const registry = readinessContract.createReadinessRegistry([provider]);
    const project = makeProject();
    writeProjectConfig(project, { rules: [] }, 'fixture-agent');
    const report = readinessContract.assess(descriptor, { project, readinessRegistry: registry });
    const check = report.checks.find((entry) => entry.id === 'configuration');
    assert.equal(check.status, 'PASS');
});

test('Readiness: an explicit configurationProbe still overrides the Config Resolver default', () => {
    const descriptor = {
        identity: { id: 'fixture-agent' },
        configuration: {
            globalConfigId: null,
            projectConfigId: 'fixture-agent',
            precedence: ['project', 'global'],
        },
        health: { readinessId: 'generic-readiness' },
    };
    const provider = {
        contractVersion: readinessContract.READINESS_CONTRACT_VERSION,
        readinessId: 'generic-readiness',
        agentId: 'fixture-agent',
        checks: ['configuration'],
        assess(context) {
            return {
                checks: [
                    {
                        id: 'configuration',
                        status: context.configuration.status === 'configured' ? 'PASS' : 'WARN',
                    },
                ],
            };
        },
    };
    const registry = readinessContract.createReadinessRegistry([provider]);
    const project = makeProject();
    // No project-level config on disk at all — the injected probe still wins.
    const report = readinessContract.assess(descriptor, {
        project,
        readinessRegistry: registry,
        configurationProbe: () => 'configured',
    });
    const check = report.checks.find((entry) => entry.id === 'configuration');
    assert.equal(check.status, 'PASS');
});

// --------------------------------------------------------------- config adapters

test('Config Adapter: renders a native rules file and a native settings file without touching disk', () => {
    const adapter = configAdapterContract.createGenericConfigAdapter({
        agentId: 'fixture',
        nativeConfigDir: '.fixture',
    });
    const native = adapter.toNative({ rules: [{ id: 'rules/a' }], agentSettings: { x: 1 } });
    assert.equal(native.targetDir, '.fixture');
    assert.equal(native.files.length, 2);
    assert.match(native.files[0].content, /rules\/a/);
    assert.deepEqual(JSON.parse(native.files[1].content).agentSettings, { x: 1 });
});

test('Config Adapter registry: every built-in agent has a registered config adapter', () => {
    const registry = configAdapters.createRegistry();
    for (const { agentId } of configAdapters.BUILTIN_CONFIG_ADAPTERS) {
        const adapter = registry.resolve(agentId);
        assert.equal(adapter.agentId, agentId);
    }
});

test('Config Adapter registry: an unknown agent id is a reported error, never a silent fallback', () => {
    const registry = configAdapters.createRegistry();
    assert.throws(
        () => registry.resolve('not-a-real-agent'),
        (error) => error.code === 'CONFIG_ADAPTER_UNKNOWN',
    );
});

// ---------------------------------------------------------- sync-agent-config (DRY_RUN)

test('sync-agent-config: DRY_RUN never writes to the project', () => {
    const sync = require(path.join(SCRIPTS, 'sync-agent-config.js'));
    const framework = makeFramework({ rules: [{ id: 'rules/a' }] });
    const project = makeProject();
    const result = sync.run({ project, agentId: 'cline', write: false });
    assert.equal(result.mode, 'DRY_RUN');
    assert.equal(fs.existsSync(path.join(project, '.cline')), false);
    assert.ok(result.written.length > 0);
});

test('sync-agent-config: REAL_RUN (--write) writes exactly the rendered files', () => {
    const sync = require(path.join(SCRIPTS, 'sync-agent-config.js'));
    const project = makeProject();
    const result = sync.run({ project, agentId: 'cline', write: true });
    assert.equal(result.mode, 'REAL_RUN');
    for (const file of result.written) {
        assert.equal(fs.existsSync(file.path), true);
    }
});

// ------------------------------------------------------- runtime.js integration

test("runtime.run() resolves the selected agent's Effective Configuration into state.configuration", async () => {
    const project = makeProject();
    fs.writeFileSync(
        path.join(project, 'package.json'),
        JSON.stringify({ name: 'fixture', dependencies: { react: '^19.0.0' } }),
    );
    fs.mkdirSync(path.join(project, 'config'));
    fs.writeFileSync(
        path.join(project, 'config', 'agent-registry-v1.json'),
        JSON.stringify({
            version: 1,
            agents: [
                {
                    id: 'primary',
                    role: 'primary',
                    enabled: true,
                    capabilities: ['implement'],
                    health: { status: 'healthy' },
                },
            ],
            fallbackPolicy: { enabled: false },
        }),
    );
    writeProjectConfig(project, { rules: [{ id: 'rules/from-project' }] }, 'primary');

    const runtime = require(path.join(SCRIPTS, 'runtime.js'));
    const state = await runtime.run(project, 'Create a React component', { maxAttempts: 1 });

    assert.equal(state.agentSelection.selected.id, 'primary');
    assert.equal(state.configuration.status, 'OK');
    assert.equal(state.configuration.agentId, 'primary');
    assert.equal(state.configuration.effective.rules.at(-1).id, 'rules/from-project');

    const events = require(path.join(SCRIPTS, 'event-schema.js')).read(project);
    const configEvent = events.find((event) => event.type === 'runtime.configuration-resolved');
    assert.ok(configEvent, 'expected a runtime.configuration-resolved event');
    assert.equal(configEvent.agentId, 'primary');
    assert.equal(configEvent.status, 'OK');
});

test('runtime.run() surfaces an INVALID configuration without failing the run', async () => {
    const project = makeProject();
    fs.writeFileSync(path.join(project, 'package.json'), JSON.stringify({ name: 'fixture' }));
    fs.mkdirSync(path.join(project, 'config'));
    fs.writeFileSync(
        path.join(project, 'config', 'agent-registry-v1.json'),
        JSON.stringify({
            version: 1,
            agents: [
                {
                    id: 'primary',
                    role: 'primary',
                    enabled: true,
                    capabilities: ['implement'],
                    health: { status: 'healthy' },
                },
            ],
            fallbackPolicy: { enabled: false },
        }),
    );
    writeProjectConfig(project, 'not valid json', 'primary');

    const runtime = require(path.join(SCRIPTS, 'runtime.js'));
    const state = await runtime.run(project, 'Create a React component', { maxAttempts: 1 });

    assert.equal(state.configuration.status, 'INVALID');
    assert.equal(state.configuration.errors[0].code, 'LAYER_INVALID_JSON');
    // A malformed project-level configuration layer must not block the run itself.
    assert.notEqual(state.status, 'EXCEPTION');
});

// -------------------------------------------------- context-engine.js integration

test("context-engine.js --agent merges the Configuration Layer's rules into the router's include list", () => {
    const { execFileSync } = require('node:child_process');
    const project = makeProject();
    fs.writeFileSync(path.join(project, 'package.json'), JSON.stringify({ name: 'fixture' }));
    writeProjectConfig(project, { rules: [{ id: 'rules/from-project-config' }] }, 'cline');

    const stdout = execFileSync(
        process.execPath,
        [
            path.join(SCRIPTS, 'context-engine.js'),
            'Fix login form',
            '--project',
            project,
            '--agent',
            'cline',
            '--json',
        ],
        { encoding: 'utf8' },
    );
    const context = JSON.parse(stdout);

    assert.equal(context.configuration.status, 'OK');
    assert.ok(context.configuration.added.rules.includes('rules/from-project-config'));
    assert.ok(context.include.rules.includes('rules/from-project-config'));
    assert.ok(context.selected.includes('rules:rules/from-project-config'));
});

test('context-engine.js without --agent still applies project-wide (agent-less) configuration', () => {
    const { execFileSync } = require('node:child_process');
    const project = makeProject();
    fs.writeFileSync(path.join(project, 'package.json'), JSON.stringify({ name: 'fixture' }));
    writeProjectConfig(project, { skills: [{ id: 'skills/project-wide' }] });

    const stdout = execFileSync(
        process.execPath,
        [path.join(SCRIPTS, 'context-engine.js'), 'Fix login form', '--project', project, '--json'],
        { encoding: 'utf8' },
    );
    const context = JSON.parse(stdout);

    assert.equal(context.configuration.agentId, null);
    assert.ok(context.include.skills.includes('skills/project-wide'));
});

test("context-engine.js never lets a Configuration Layer id override a trigger-matched entry's position", () => {
    const { execFileSync } = require('node:child_process');
    const project = makeProject();
    fs.writeFileSync(path.join(project, 'package.json'), JSON.stringify({ name: 'fixture' }));
    // "rules/architecture" is already in this framework's own global config layer
    // (config/agents/global.config.json); adding it again at the project layer
    // must not duplicate it in context.include.
    writeProjectConfig(project, { rules: [{ id: 'rules/architecture' }] });

    const stdout = execFileSync(
        process.execPath,
        [path.join(SCRIPTS, 'context-engine.js'), 'Fix login form', '--project', project, '--json'],
        { encoding: 'utf8' },
    );
    const context = JSON.parse(stdout);
    const occurrences = context.include.rules.filter((id) => id === 'rules/architecture').length;
    assert.equal(occurrences, 1);
});
