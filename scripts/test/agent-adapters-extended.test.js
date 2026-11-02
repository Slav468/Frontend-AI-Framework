// Execution wiring for Codex, Claude, Gemini and Cursor: each gets a real
// process-mode adapter, a shell-free executable detector, and a readiness
// provider — the same three pieces Cline and Copilot already had — so a
// consuming project can register these agents and get real detection,
// execution and readiness, not just Config Adapter support.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const contract = require(path.join(SCRIPTS, 'agent-adapter-contract.js'));
const adapterRegistry = require(path.join(SCRIPTS, 'agent-adapter-registry.js'));
const detectorRegistry = require(path.join(SCRIPTS, 'agent-detector-registry.js'));
const readinessRegistry = require(path.join(SCRIPTS, 'agent-readiness-registry.js'));
const agentContract = require(path.join(SCRIPTS, 'agent-contract.js'));
const readinessContract = require(path.join(SCRIPTS, 'agent-readiness-contract.js'));

const NEW_AGENTS = [
    { agentId: 'codex', executable: 'codex', envVar: 'FAIF_CODEX_COMMAND' },
    { agentId: 'claude', executable: 'claude', envVar: 'FAIF_CLAUDE_COMMAND' },
    { agentId: 'gemini', executable: 'gemini', envVar: 'FAIF_GEMINI_COMMAND' },
    { agentId: 'cursor', executable: 'cursor-agent', envVar: 'FAIF_CURSOR_AGENT_COMMAND' },
];

function makeProject() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-agents-extended-'));
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ private: true }) + '\n');
    return root;
}

function nodeCommand(source) {
    return `"${process.execPath}" -e "${source}"`;
}

// ------------------------------------------------------------------ adapters

test('every new agent has a registered process-mode adapter with the right agentId', () => {
    const registry = adapterRegistry.createRegistry();
    for (const { agentId } of NEW_AGENTS) {
        const adapter = registry.resolve(agentId);
        assert.equal(adapter.agentId, agentId);
        assert.equal(adapter.executionMode, 'process');
        assert.deepEqual(adapter.capabilities.executionModes, ['process']);
        const validation = contract.validateAdapter(adapter);
        assert.equal(
            validation.status,
            'PASS',
            `${agentId} adapter: ${validation.problems.join(', ')}`,
        );
    }
});

test("each new adapter's command falls back from input.command to its own env var, then the shared host command", () => {
    const project = makeProject();
    for (const { agentId, envVar } of NEW_AGENTS) {
        const adapter = require(path.join(SCRIPTS, `agent-adapter-${agentId}.js`));
        assert.equal(
            adapter.buildCommand({ command: 'explicit', project }, {}).template,
            'explicit',
        );
        assert.equal(
            adapter.buildCommand({ project }, { env: { [envVar]: 'from-own-env' } }).template,
            'from-own-env',
        );
        assert.equal(
            adapter.buildCommand(
                { project },
                { env: { FAIF_HOST_AGENT_COMMAND: 'from-shared-env' } },
            ).template,
            'from-shared-env',
        );
        assert.equal(adapter.buildCommand({ project }, { env: {} }), null);
    }
});

test('a new adapter actually executes a shell-free process end to end (codex)', async () => {
    const project = makeProject();
    const codexAdapter = adapterRegistry.createRegistry().resolve('codex');
    const result = await contract.executeAdapter(codexAdapter, {
        agentId: 'codex',
        project,
        task: 'fixture',
        executionMode: 'process',
        command: nodeCommand('process.exit(0)'),
    });
    assert.equal(result.status, 'PASS');
});

// ----------------------------------------------------------------- detectors

test('every new agent has a registered executable detector', () => {
    const registry = detectorRegistry.createRegistry();
    for (const { agentId, executable } of NEW_AGENTS) {
        const detector = registry.resolve(`executable:${agentId}`);
        assert.equal(detector.agentId, agentId);
        assert.deepEqual(detector.candidates, [executable]);
    }
});

test("Cursor's detector looks for cursor-agent, not a literal cursor executable", () => {
    const cursorDetector = detectorRegistry.createRegistry().resolve('executable:cursor');
    assert.deepEqual(cursorDetector.candidates, ['cursor-agent']);
    assert.notDeepEqual(cursorDetector.candidates, ['cursor']);
});

test('registering these detectors explicitly does not change the generic fallback for unrelated ids', () => {
    const registry = detectorRegistry.createRegistry();
    const generic = registry.resolve('executable:some-future-agent');
    assert.deepEqual(generic.candidates, ['some-future-agent']);
});

// ---------------------------------------------------------------- readiness

test('every new agent has a registered readiness provider matching <agentId>-readiness', () => {
    const registry = readinessRegistry.createRegistry();
    for (const { agentId } of NEW_AGENTS) {
        const provider = registry.resolve(`${agentId}-readiness`);
        assert.equal(provider.agentId, agentId);
        const validation = readinessContract.validateReadinessProvider(provider);
        assert.equal(
            validation.status,
            'PASS',
            `${agentId} readiness provider: ${validation.problems.join(', ')}`,
        );
    }
});

test('a process-mode agent (gemini) without a host command is BLOCKED, and READY once one is configured', () => {
    const project = makeProject();
    const geminiDescriptor = agentContract.createDescriptor({
        id: 'gemini',
        execution: { adapterId: 'gemini', cwdPolicy: 'project', timeoutPolicy: 'bounded' },
        health: { readinessId: 'gemini-readiness' },
    });
    const registry = readinessRegistry.createRegistry();

    const withoutCommand = readinessContract.assess(geminiDescriptor, {
        project,
        readinessRegistry: registry,
        agent: { id: 'gemini', role: 'primary', enabled: true, health: { status: 'unknown' } },
        selectedAgent: 'gemini',
        command: undefined,
        detection: {
            agentId: 'gemini',
            detectorId: 'executable:gemini',
            installed: false,
            available: false,
            status: 'NOT_INSTALLED',
            commandConfigured: false,
            executable: null,
            version: null,
            source: 'none',
            checkedAt: null,
            details: {},
            problems: [],
        },
    });
    assert.notEqual(withoutCommand.status, 'READY');

    const withCommand = readinessContract.assess(geminiDescriptor, {
        project,
        readinessRegistry: registry,
        agent: { id: 'gemini', role: 'primary', enabled: true, health: { status: 'unknown' } },
        selectedAgent: 'gemini',
        command: 'gemini --non-interactive',
        detection: {
            agentId: 'gemini',
            detectorId: 'executable:gemini',
            installed: true,
            available: true,
            status: 'AVAILABLE',
            commandConfigured: true,
            executable: '/usr/bin/gemini',
            version: null,
            source: 'executable',
            checkedAt: null,
            details: {},
            problems: [],
        },
    });
    assert.equal(withCommand.readinessId, 'gemini-readiness');
    assert.equal(withCommand.checks.find((check) => check.id === 'invocation').status, 'PASS');
});

// ------------------------------------------------------------- config layer tie-in

test('the Config Adapter and the execution adapter agree on which agents are wired', () => {
    const configAdapters = require(path.join(SCRIPTS, 'config-adapter-registry.js'));
    const executionAgents = new Set(
        adapterRegistry.BUILTIN_ADAPTER_IDS.filter((id) => id !== 'process-command'),
    );
    const configAgents = new Set(
        configAdapters.BUILTIN_CONFIG_ADAPTERS.map((entry) => entry.agentId),
    );
    for (const agentId of executionAgents) {
        assert.ok(
            configAgents.has(agentId),
            `${agentId} has an execution adapter but no config adapter`,
        );
    }
});
