// Agent contract, projection, and explicit project selection.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const contract = require(path.join(SCRIPTS, 'agent-contract.js'));
const registryModule = require(path.join(SCRIPTS, 'agent-registry.js'));
const selection = require(path.join(SCRIPTS, 'agent-selection.js'));
const activeState = require(path.join(SCRIPTS, 'active-agent.js'));
const fallback = require(path.join(SCRIPTS, 'agent-fallback.js'));

function makeProject(agents = []) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-agent-contract-'));
    fs.mkdirSync(path.join(root, 'config'));
    writeRegistry(root, agents);
    return root;
}

function writeRegistry(root, agents) {
    const value = {
        version: 1,
        agents,
        fallbackPolicy: {
            enabled: true,
            requireExplicitCommand: true,
            statusesAllowed: ['healthy', 'unknown'],
        },
    };
    fs.writeFileSync(
        path.join(root, 'config', 'agent-registry-v1.json'),
        `${JSON.stringify(value, null, 2)}\n`,
    );
}

function agent(id, options = {}) {
    return {
        id,
        role: options.role || 'secondary',
        command: options.command || `${id}-command`,
        enabled: options.enabled !== false,
        capabilities: options.capabilities || ['implement', 'verify', 'rework'],
        ...options,
        health: {
            status:
                typeof options.health === 'string'
                    ? options.health
                    : options.health?.status || 'unknown',
        },
    };
}

function runCli(args, cwd = ROOT) {
    return spawnSync(process.execPath, [path.join(SCRIPTS, 'faif-cli.js'), ...args], {
        cwd,
        encoding: 'utf8',
    });
}

test('agent contract creates a complete version 1 descriptor', () => {
    const descriptor = contract.createDescriptor({
        id: 'fixture-agent',
        name: 'Fixture Agent',
        provider: 'fixture-provider',
        kind: 'cli-agent',
        version: '1.2.3',
        capabilities: ['implement', 'verify'],
        interactionModes: ['headless'],
        tools: ['shell'],
        configurationFeatures: ['project-config'],
        detection: { detectorId: 'fixture-detector', installationScopes: ['global', 'project'] },
        execution: { adapterId: 'fixture-adapter', cwdPolicy: 'project', timeoutPolicy: 'bounded' },
        configuration: {
            globalConfigId: 'fixture-global',
            projectConfigId: 'fixture-project',
            precedence: ['project', 'global'],
        },
        installation: { installerId: 'fixture-installer', scopes: ['project'] },
        health: {
            preflightId: 'fixture-preflight',
            readinessId: 'fixture-readiness',
            doctorId: 'fixture-doctor',
        },
    });

    assert.equal(contract.CONTRACT_VERSION, 1);
    assert.equal(descriptor.contractVersion, contract.CONTRACT_VERSION);
    assert.equal(contract.supportedContractVersion(descriptor.contractVersion), true);
    assert.equal(contract.supportedContractVersion(2), false);
    assert.equal(contract.validateDescriptor(descriptor).status, 'PASS');
    assert.deepEqual(descriptor.capabilities.actions, ['implement', 'verify']);
    assert.equal(descriptor.identity.provider, 'fixture-provider');
    assert.deepEqual(descriptor.installation.scopes, ['project']);
});

test('existing registry projects to descriptors without losing registry fields', () => {
    const root = makeProject([
        agent('cline', {
            role: 'primary',
            name: 'Cline',
            provider: 'cline',
            kind: 'coding-agent',
            version: '3.1.0',
            interactionModes: ['headless'],
            detection: { detectorId: 'cline-detector', installationScopes: ['project'] },
            execution: {
                adapterId: 'cline-adapter',
                cwdPolicy: 'project',
                timeoutPolicy: 'bounded',
            },
            configuration: {
                globalConfigId: 'cline-global',
                projectConfigId: 'cline-project',
                precedence: ['project', 'global'],
            },
            installation: { installerId: 'cline-installer', scopes: ['project'] },
            health: {
                preflightId: 'cline-preflight',
                readinessId: 'cline-readiness',
                doctorId: 'cline-doctor',
            },
        }),
    ]);
    const registry = registryModule.build(root, []);
    const projected = contract.projectRegistry(registry);

    assert.equal(registry.agents[0].role, 'primary');
    assert.equal(registry.agents[0].capabilities.includes('implement'), true);
    assert.equal(registry.agents[0].commandConfigured, true);
    assert.equal(registry.agents[0].health.status, 'unknown');
    assert.equal(projected.contractVersion, 1);
    assert.equal(projected.registryVersion, 1);
    assert.equal(contract.validateDescriptor(projected.agents[0]).status, 'PASS');
    assert.equal(contract.projectDescriptor(registry, 'cline').identity.name, 'Cline');
    assert.throws(
        () => contract.projectDescriptor(registry, 'missing'),
        (error) => error.code === 'AGENT_UNKNOWN',
    );
});

test('explicit active agent state is isolated between projects', () => {
    const projectA = makeProject([agent('cline'), agent('copilot')]);
    const projectB = makeProject([agent('cline'), agent('copilot')]);
    selection.setActiveAgent('cline', { project: projectA });
    selection.setActiveAgent('copilot', { project: projectB });
    assert.equal(selection.getActiveAgent(projectA), 'cline');
    assert.equal(selection.getActiveAgent(projectB), 'copilot');
    assert.equal(path.dirname(path.dirname(activeState.statePath(projectA))), projectA);
    assert.equal(path.dirname(path.dirname(activeState.statePath(projectB))), projectB);
});

test('explicit project selection has priority over legacy deterministic scoring', () => {
    const root = makeProject([
        agent('cline', { role: 'secondary', health: 'unknown' }),
        agent('copilot', { role: 'primary', health: 'healthy' }),
    ]);
    const legacy = selection.select(
        registryModule.build(root, []),
        'implement',
        null,
        selection.loadPolicy(root),
    );
    assert.equal(legacy.selected.id, 'copilot');
    assert.equal(legacy.reason, 'HIGHEST_DETERMINISTIC_SCORE');
    selection.setActiveAgent('cline', { project: root });
    const selected = selection.select(
        registryModule.build(root, []),
        'implement',
        null,
        selection.loadPolicy(root),
    );
    assert.equal(selected.selected.id, 'cline');
    assert.equal(selected.reason, 'EXPLICIT_PROJECT_SELECTION');
    assert.equal(selected.source, 'explicit-project-selection');
});

test('detection remains independent from explicit selection', () => {
    const root = makeProject([agent('cline'), agent('copilot')]);
    const registry = registryModule.build(root, []);
    const detector = () => true;
    assert.equal(
        contract.detectAgent('cline', { project: root, registry, detector }).installed,
        true,
    );
    assert.equal(
        contract.detectAgent('copilot', { project: root, registry, detector }).installed,
        true,
    );
    assert.equal(selection.getActiveAgent(root), null);
    selection.setActiveAgent('cline', { project: root });
    assert.equal(
        contract.detectAgent('copilot', { project: root, registry, detector }).installed,
        true,
    );
    assert.equal(selection.getActiveAgent(root), 'cline');
    assert.throws(
        () => contract.detectAgent('missing', { project: root, registry, detector }),
        (error) => error.code === 'AGENT_UNKNOWN',
    );
});

test('an unavailable selected agent remains selected and never silently switches', () => {
    const root = makeProject([
        agent('cline', { role: 'primary', health: 'healthy' }),
        agent('copilot', { role: 'secondary', health: 'healthy' }),
    ]);
    selection.setActiveAgent('cline', { project: root });
    writeRegistry(root, [
        agent('cline', { role: 'primary', health: 'unhealthy' }),
        agent('copilot', { role: 'secondary', health: 'healthy' }),
    ]);
    const registry = registryModule.build(root, []);
    const selected = selection.select(registry, 'implement', null, selection.loadPolicy(root));
    assert.equal(selection.getActiveAgent(root), 'cline');
    assert.equal(selected.selected.id, 'cline');
    assert.equal(selected.available, false);
    assert.equal(selected.source, 'explicit-project-selection');
    assert.equal(registry.fallbackPolicy.enabled, false);
    assert.equal(registry.fallbackPolicy.explicitSelection.agentId, 'cline');
    assert.equal(registryModule.selectFallback(registry, ['copilot'], 'cline'), null);
    let fallbackSpawned = false;
    const fallbackResult = fallback.execute(
        root,
        'task',
        'cline-command',
        [{ id: 'copilot', command: 'copilot-command' }],
        '',
        () => {
            fallbackSpawned = true;
            return { status: 0 };
        },
    );
    assert.equal(fallbackResult.status, 'NO_FALLBACK');
    assert.equal(fallbackSpawned, false);
    assert.equal(registryModule.selectFallback(registry, ['copilot'], 'cline'), null);
});

test('runtime does not execute an explicitly configured fallback after explicit selection', async () => {
    const root = makeProject([
        agent('cline', { role: 'primary', health: 'unknown' }),
        agent('copilot', { role: 'secondary', health: 'healthy' }),
    ]);
    fs.writeFileSync(
        path.join(root, 'package.json'),
        JSON.stringify({ private: true, scripts: { test: 'node -e "process.exit(0)"' } }),
    );
    selection.setActiveAgent('cline', { project: root });
    const runtime = require(path.join(SCRIPTS, 'runtime.js'));
    const result = await runtime.run(root, 'Explicit selection fallback fixture', {
        implementCommand: `${JSON.stringify(process.execPath)} -e "process.exit(1)"`,
        fallbackCommands: [
            {
                id: 'copilot',
                command: `${JSON.stringify(process.execPath)} -e "require('fs').writeFileSync('switched.txt','bad')"`,
            },
        ],
        maxAttempts: 1,
    });
    assert.equal(result.status, 'FAIL');
    assert.equal(result.implementation.status, 'FAIL');
    assert.equal(result.fallback.status, 'NO_FALLBACK');
    assert.equal(selection.getActiveAgent(root), 'cline');
    assert.equal(fs.existsSync(path.join(root, 'switched.txt')), false);
});

test('CLI exposes agent list, current, and use with project isolation', () => {
    const projectA = makeProject([
        agent('cline', { name: 'Cline', role: 'secondary', health: 'unknown' }),
        agent('copilot', { name: 'GitHub Copilot', role: 'primary', health: 'healthy' }),
    ]);
    const projectB = makeProject([agent('cline'), agent('copilot')]);
    const list = runCli(['agent', 'list', `--project=${projectA}`], projectA);
    assert.equal(list.status, 0, list.stderr);
    assert.match(list.stdout, /ID\s+NAME\s+ENABLED\s+SELECTED\s+HEALTH/);
    assert.match(list.stdout, /cline\s+Cline\s+true\s+false\s+unknown/);
    assert.match(list.stdout, /copilot\s+GitHub Copilot\s+true\s+false\s+healthy/);
    const use = runCli(['agent', 'use', 'cline', `--project=${projectA}`], projectA);
    assert.equal(use.status, 0, use.stderr);
    assert.equal(use.stdout.trim(), 'Active agent: cline');
    assert.equal(selection.getActiveAgent(projectA), 'cline');
    assert.equal(selection.getActiveAgent(projectB), null);
    const current = runCli(['agent', 'current', `--project=${projectA}`], projectA);
    const otherCurrent = runCli(['agent', 'current', `--project=${projectB}`], projectB);
    assert.equal(current.status, 0, current.stderr);
    assert.equal(current.stdout.trim(), 'Active agent: cline');
    assert.equal(otherCurrent.status, 0, otherCurrent.stderr);
    assert.equal(otherCurrent.stdout.trim(), 'Active agent: not selected');
    const selectedList = runCli(['agent', 'list', `--project=${projectA}`], projectA);
    assert.match(selectedList.stdout, /cline\s+Cline\s+true\s+true\s+unknown/);
    assert.match(selectedList.stdout, /copilot\s+GitHub Copilot\s+true\s+false\s+healthy/);
});

test('CLI agent use returns deterministic unknown and disabled errors', () => {
    const root = makeProject([agent('cline'), agent('disabled', { enabled: false })]);
    const unknown = runCli(['agent', 'use', 'missing', `--project=${root}`], root);
    assert.equal(unknown.status, 1);
    assert.match(unknown.stderr, /AGENT_UNKNOWN/);
    assert.equal(selection.getActiveAgent(root), null);
    const disabled = runCli(['agent', 'use', 'disabled', `--project=${root}`], root);
    assert.equal(disabled.status, 1);
    assert.match(disabled.stderr, /AGENT_DISABLED/);
    assert.equal(selection.getActiveAgent(root), null);
});

test('legacy fallback remains available when no explicit project selection exists', () => {
    const root = makeProject([agent('cline', { role: 'primary' }), agent('copilot')]);
    const registry = registryModule.build(root, []);
    assert.equal(registry.activeAgent, null);
    assert.equal(registry.fallbackPolicy.enabled, true);
    assert.equal(registryModule.selectFallback(registry, ['copilot'], 'cline').id, 'copilot');
    assert.equal(
        fallback.select([{ id: 'copilot', command: 'copilot-command' }], 'cline-command').id,
        'copilot',
    );
});

test('active agent API rejects unknown and disabled agents deterministically', () => {
    const root = makeProject([agent('cline'), agent('disabled', { enabled: false })]);
    assert.throws(
        () => selection.setActiveAgent('missing', { project: root }),
        (error) => error.code === 'AGENT_UNKNOWN',
    );
    assert.throws(
        () => selection.setActiveAgent('disabled', { project: root }),
        (error) => error.code === 'AGENT_DISABLED',
    );
    assert.equal(selection.getActiveAgent(root), null);
    assert.equal(fs.existsSync(activeState.statePath(root)), false);
});

test('setActiveAgent, getActiveAgent, and clearActiveAgent persist project state', () => {
    const root = makeProject([agent('cline'), agent('copilot')]);
    assert.equal(selection.setActiveAgent('cline', { project: root }), 'cline');
    assert.equal(selection.getActiveAgent(root), 'cline');
    assert.equal(selection.getActiveAgent(process.cwd()), null);
    const state = JSON.parse(fs.readFileSync(activeState.statePath(root), 'utf8'));
    assert.equal(state.schemaVersion, 1);
    assert.equal(state.contractVersion, contract.CONTRACT_VERSION);
    assert.equal(state.activeAgent, 'cline');
    assert.equal(selection.clearActiveAgent(root), true);
    assert.equal(selection.getActiveAgent(root), null);
    assert.equal(selection.clearActiveAgent(root), false);
});
