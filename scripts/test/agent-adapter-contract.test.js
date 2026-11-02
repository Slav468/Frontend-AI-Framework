// Agent Adapter Contract v1: versioning, validation, normalization, resolution and
// the execution-boundary guarantees (no selection, no fallback, no lifecycle).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const contract = require(path.join(SCRIPTS, 'agent-adapter-contract.js'));
const adapterRegistry = require(path.join(SCRIPTS, 'agent-adapter-registry.js'));
const processCommandAdapter = require(path.join(SCRIPTS, 'agent-adapter-process-command.js'));
const clineAdapter = require(path.join(SCRIPTS, 'agent-adapter-cline.js'));
const copilotAdapter = require(path.join(SCRIPTS, 'agent-adapter-copilot.js'));
const agentContract = require(path.join(SCRIPTS, 'agent-contract.js'));

function makeProject() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-adapter-contract-'));
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ private: true }) + '\n');
    return root;
}

// A portable shell-free fixture command: every argument is quoted, so the
// secure-command tokenizer accepts it on Windows and POSIX hosts alike.
function nodeCommand(source) {
    return `"${process.execPath}" -e "${source}"`;
}

function input(project, overrides = {}) {
    return {
        agentId: 'fixture-agent',
        project,
        task: 'Fix the adapter contract fixture',
        ...overrides,
    };
}

function throwsWithCode(code) {
    return (error) => error && error.code === code;
}

test('adapter contract exposes its own version namespace, separate from the agent contract', () => {
    assert.equal(contract.ADAPTER_CONTRACT_VERSION, 1);
    assert.equal(contract.supportedAdapterContractVersion(1), true);
    assert.equal(contract.supportedAdapterContractVersion(2), false);
    assert.equal(Object.keys(contract).includes('ADAPTER_CONTRACT_VERSION'), true);
    assert.equal(Object.keys(contract).includes('CONTRACT_VERSION'), false);
    assert.equal(Object.keys(agentContract).includes('ADAPTER_CONTRACT_VERSION'), false);
    assert.equal(Object.keys(agentContract).includes('CONTRACT_VERSION'), true);
});

test('valid built-in adapters pass adapter validation and stay shell-free', () => {
    for (const adapter of adapterRegistry.builtinAdapters()) {
        const validation = contract.validateAdapter(adapter);
        assert.equal(
            validation.status,
            'PASS',
            `${adapter.adapterId}: ${validation.problems.join(', ')}`,
        );
        assert.deepEqual(validation.problems, []);
        assert.equal(adapter.contractVersion, contract.ADAPTER_CONTRACT_VERSION);
        assert.equal(adapter.processPolicy, 'shell-free');
        assert.deepEqual(adapter.capabilities.executionModes.length > 0, true);
    }
});

test('invalid adapters fail validation deterministically, including shell policies', () => {
    const empty = contract.validateAdapter({});
    assert.equal(empty.status, 'FAIL');
    assert.ok(empty.problems.includes('UNSUPPORTED_ADAPTER_CONTRACT_VERSION'));
    assert.ok(empty.problems.includes('ADAPTER_ID_REQUIRED'));
    assert.ok(empty.problems.includes('ADAPTER_AGENT_ID_REQUIRED'));

    const shell = contract.validateAdapter({ ...clineAdapter, processPolicy: 'shell' });
    assert.equal(shell.status, 'FAIL');
    assert.ok(shell.problems.includes('ADAPTER_PROCESS_POLICY_UNSAFE'));

    const noMethods = contract.validateAdapter({
        contractVersion: 1,
        adapterId: 'fixture',
        agentId: 'fixture',
        executionMode: 'process',
        processPolicy: 'shell-free',
        capabilities: { executionModes: ['process'], cancellation: false, timeout: true },
    });
    assert.ok(noMethods.problems.includes('ADAPTER_METHOD_BUILDCOMMAND_REQUIRED'));
    assert.ok(noMethods.problems.includes('ADAPTER_METHOD_BUILDENVIRONMENT_REQUIRED'));
    assert.ok(noMethods.problems.includes('ADAPTER_METHOD_EXECUTE_REQUIRED'));

    const undeclared = contract.validateAdapter({
        ...processCommandAdapter,
        capabilities: { executionModes: ['handoff'], cancellation: false, timeout: true },
    });
    assert.ok(undeclared.problems.includes('ADAPTER_EXECUTION_MODE_NOT_DECLARED'));

    assert.throws(() => adapterRegistry.createRegistry([{}]), throwsWithCode('ADAPTER_INVALID'));
    assert.throws(
        () => contract.createProcessCommandAdapter({ adapterId: 'x' }),
        throwsWithCode('ADAPTER_DEFINITION_INVALID'),
    );
});
test('adapter identity and the supported agent are exposed by the built-in registry', () => {
    const registry = adapterRegistry.createRegistry();
    assert.deepEqual(
        registry.list().map((entry) => entry.adapterId),
        ['process-command', 'cline', 'copilot', 'codex', 'claude', 'gemini', 'cursor'],
    );
    assert.equal(registry.resolve('cline').agentId, 'cline');
    assert.equal(registry.resolve('copilot').agentId, 'copilot');
    assert.equal(registry.resolve('codex').agentId, 'codex');
    assert.equal(registry.resolve('claude').agentId, 'claude');
    assert.equal(registry.resolve('gemini').agentId, 'gemini');
    assert.equal(registry.resolve('cursor').agentId, 'cursor');
    assert.equal(registry.resolve('process-command').agentId, '*');
    assert.equal(registry.get('missing'), null);
    assert.equal(clineAdapter.executionMode, 'handoff');
    assert.deepEqual(clineAdapter.capabilities.executionModes, ['handoff', 'process']);
    assert.deepEqual(copilotAdapter.capabilities.executionModes, ['process']);
    assert.equal(copilotAdapter.capabilities.cancellation, false);
    assert.equal(copilotAdapter.capabilities.timeout, true);
    assert.equal(
        registry.list().every((entry) => entry.processPolicy === 'shell-free'),
        true,
    );
});

test('execution input validation accepts a complete input and rejects malformed fields', async () => {
    const project = makeProject();
    assert.equal(contract.validateExecutionInput(input(project)).status, 'PASS');
    assert.equal(contract.validateExecutionInput({}).status, 'FAIL');
    assert.deepEqual(contract.validateExecutionInput({}).problems, [
        'AGENT_ID_REQUIRED',
        'PROJECT_REQUIRED',
        'TASK_REQUIRED',
    ]);
    assert.ok(
        contract
            .validateExecutionInput(input(project, { timeoutMs: 0 }))
            .problems.includes('TIMEOUT_MS_MUST_BE_POSITIVE'),
    );
    assert.ok(
        contract
            .validateExecutionInput(input(project, { environment: { FIXTURE: 1 } }))
            .problems.includes('ENVIRONMENT_FIXTURE_MUST_BE_A_STRING'),
    );
    assert.ok(
        contract
            .validateExecutionInput(input(project, { executionMode: 'streaming' }))
            .problems.includes('EXECUTION_MODE_INVALID'),
    );
    assert.ok(
        contract
            .validateExecutionInput(input(project, { cancellation: { requested: 'yes' } }))
            .problems.includes('CANCELLATION_MUST_DECLARE_REQUESTED_BOOLEAN'),
    );
    assert.ok(
        contract
            .validateExecutionInput(input(project, { command: '  ' }))
            .problems.includes('COMMAND_MUST_BE_A_NON_EMPTY_STRING'),
    );
    await assert.rejects(
        () => contract.executeAdapter(processCommandAdapter, { agentId: '', project, task: '' }),
        throwsWithCode('ADAPTER_INPUT_INVALID'),
    );
});

test('successful process execution returns the normalized result envelope', async () => {
    const project = makeProject();
    const command = nodeCommand(
        "require('fs').writeFileSync('adapter.txt', process.env.FAIF_ADAPTER_FIXTURE || 'missing')",
    );
    const result = await contract.executeAdapter(
        processCommandAdapter,
        input(project, { command, environment: { FAIF_ADAPTER_FIXTURE: 'normalized' } }),
    );
    assert.deepEqual(Object.keys(result).sort(), [
        'adapterContractVersion',
        'adapterId',
        'agentId',
        'cancelled',
        'command',
        'durationMs',
        'error',
        'errorClass',
        'executionMode',
        'exitCode',
        'signal',
        'status',
        'stderr',
        'stdout',
        'success',
        'timedOut',
    ]);
    assert.equal(result.adapterContractVersion, contract.ADAPTER_CONTRACT_VERSION);
    assert.equal(result.adapterId, 'process-command');
    assert.equal(result.agentId, 'fixture-agent');
    assert.equal(result.executionMode, 'process');
    assert.equal(result.status, 'PASS');
    assert.equal(result.success, true);
    assert.equal(result.exitCode, 0);
    assert.equal(result.signal, null);
    assert.equal(result.timedOut, false);
    assert.equal(result.cancelled, false);
    assert.equal(result.errorClass, null);
    assert.equal(result.error, null);
    assert.equal(typeof result.stdout, 'string');
    assert.equal(typeof result.stderr, 'string');
    assert.ok(result.durationMs >= 0);
    assert.match(result.command, /-e/);
    assert.equal(fs.readFileSync(path.join(project, 'adapter.txt'), 'utf8'), 'normalized');
    assert.equal(Object.keys(result).includes('environment'), false);
});

test('exit code normalization maps zero to PASS and non-zero to a provider failure', async () => {
    const project = makeProject();
    const ok = await contract.executeAdapter(
        processCommandAdapter,
        input(project, { command: nodeCommand('process.exit(0)') }),
    );
    assert.equal(ok.status, 'PASS');
    assert.equal(ok.exitCode, 0);
    const bad = await contract.executeAdapter(
        processCommandAdapter,
        input(project, { command: nodeCommand('process.exit(3)') }),
    );
    assert.equal(bad.status, 'FAIL');
    assert.equal(bad.success, false);
    assert.equal(bad.exitCode, 3);
    assert.equal(bad.errorClass, 'PROVIDER_FAILURE');
    assert.equal(bad.error.code, null);
    assert.match(bad.error.message, /code 3/);
});
test('timeout normalization marks TIMEOUT with a bounded timeout', async () => {
    const project = makeProject();
    const result = await contract.executeAdapter(
        processCommandAdapter,
        input(project, { command: nodeCommand('setTimeout(() => {}, 60000)'), timeoutMs: 500 }),
    );
    assert.equal(result.status, 'TIMEOUT');
    assert.equal(result.timedOut, true);
    assert.equal(result.success, false);
    assert.equal(result.errorClass, 'TIMEOUT');
    assert.equal(result.exitCode, null);
    assert.equal(result.error.code, 'ETIMEDOUT');
});

test('cancellation normalization honors a pre-execution request and never spawns', async () => {
    const project = makeProject();
    const command = nodeCommand("require('fs').writeFileSync('cancelled.txt', 'ran')");
    const result = await contract.executeAdapter(
        processCommandAdapter,
        input(project, {
            command,
            cancellation: { requested: true, reason: 'fixture cancellation' },
        }),
    );
    assert.equal(result.status, 'CANCELLED');
    assert.equal(result.cancelled, true);
    assert.equal(result.success, false);
    assert.equal(result.errorClass, 'CANCELLED');
    assert.equal(result.exitCode, null);
    assert.equal(result.error.code, 'CANCELLATION_REQUESTED');
    assert.equal(result.error.message, 'fixture cancellation');
    assert.equal(fs.existsSync(path.join(project, 'cancelled.txt')), false);
});

test('error classification covers installation, syntax, configuration, project and auth failures', async () => {
    const project = makeProject();
    const missingBinary = await contract.executeAdapter(
        processCommandAdapter,
        input(project, { command: 'definitely-not-a-real-agent-binary-7f3a' }),
    );
    assert.equal(missingBinary.status, 'UNAVAILABLE');
    assert.equal(missingBinary.errorClass, 'NOT_INSTALLED');

    const unsafe = await contract.executeAdapter(
        processCommandAdapter,
        input(project, { command: `${nodeCommand('process.exit(0)')} && echo unsafe` }),
    );
    assert.equal(unsafe.status, 'UNAVAILABLE');
    assert.equal(unsafe.errorClass, 'INVALID_ARGUMENT');
    assert.match(unsafe.error.message, /UNSAFE_COMMAND_SYNTAX/);

    const unconfigured = await contract.executeAdapter(processCommandAdapter, input(project));
    assert.equal(unconfigured.status, 'UNAVAILABLE');
    assert.equal(unconfigured.errorClass, 'CONFIGURATION');
    assert.equal(unconfigured.error.code, 'ADAPTER_COMMAND_MISSING');

    const missingProject = await contract.executeAdapter(
        processCommandAdapter,
        input(path.join(project, 'does-not-exist'), { command: nodeCommand('process.exit(0)') }),
    );
    assert.equal(missingProject.status, 'UNAVAILABLE');
    assert.equal(missingProject.errorClass, 'CONFIGURATION');
    assert.equal(missingProject.error.code, 'PROJECT_MISSING');

    const denied = await contract.executeAdapter(
        processCommandAdapter,
        input(project, {
            command: nodeCommand(
                "console.error('Access denied by policy settings'); process.exit(1)",
            ),
        }),
    );
    assert.equal(denied.status, 'FAIL');
    assert.equal(denied.errorClass, 'AUTHENTICATION');

    assert.equal(
        contract.classifyAdapterError({ exitCode: 2, stderr: 'boom' }).errorClass,
        'PROVIDER_FAILURE',
    );
    assert.equal(contract.classifyAdapterError({ cancelled: true }).errorClass, 'CANCELLED');
    assert.equal(contract.classifyAdapterError({ timedOut: true }).errorClass, 'TIMEOUT');
    assert.equal(
        contract.classifyAdapterError({ spawnError: { code: 'EPERM', message: 'denied' } })
            .errorClass,
        'NOT_AVAILABLE',
    );
    assert.equal(contract.classifyAdapterError({ exitCode: null }).errorClass, 'PROCESS_FAILURE');
    assert.equal(contract.classifyAdapterError({ exitCode: 0 }).errorClass, null);
});

test('stdout and stderr are normalized to a documented tail and never null', () => {
    assert.equal(contract.normalizeOutput(null), '');
    assert.equal(contract.normalizeOutput(undefined), '');
    assert.equal(contract.normalizeOutput(12345), '');
    const big = 'x'.repeat(20000);
    assert.equal(contract.normalizeOutput(big).length, contract.DEFAULT_OUTPUT_TAIL);
    assert.equal(contract.normalizeOutput('abc', 2), 'bc');
    const normalized = contract.normalizeExecutionResult(
        { exitCode: 0, stdout: big, stderr: null },
        {
            adapter: { adapterId: 'fixture', agentId: 'fixture', executionMode: 'process' },
            input: { agentId: 'fixture-agent' },
        },
    );
    assert.equal(normalized.stdout.length, contract.DEFAULT_OUTPUT_TAIL);
    assert.equal(normalized.stderr, '');
    assert.equal(normalized.status, 'PASS');
});
test('adapter resolution maps descriptor.execution.adapterId to an implementation', () => {
    const registry = adapterRegistry.createRegistry();
    const copilotDescriptor = agentContract.createDescriptor({
        id: 'copilot',
        execution: { adapterId: 'copilot', cwdPolicy: 'project', timeoutPolicy: 'bounded' },
    });
    assert.equal(registry.forDescriptor(copilotDescriptor), copilotAdapter);
    const clineDescriptor = agentContract.createDescriptor({
        id: 'cline',
        execution: { adapterId: 'cline', cwdPolicy: 'project', timeoutPolicy: 'bounded' },
    });
    assert.equal(registry.forDescriptor(clineDescriptor), clineAdapter);
    const defaultDescriptor = agentContract.createDescriptor({ id: 'primary' });
    assert.equal(defaultDescriptor.execution.adapterId, 'process-command');
    assert.equal(registry.forDescriptor(defaultDescriptor), processCommandAdapter);
    assert.equal(adapterRegistry.resolveForDescriptor(copilotDescriptor).adapterId, 'copilot');
    const extended = adapterRegistry.createRegistry([
        { ...processCommandAdapter, adapterId: 'fixture-adapter' },
    ]);
    assert.equal(extended.resolve('fixture-adapter').adapterId, 'fixture-adapter');
});

test('unknown adapters and unregistered ids fail deterministically', () => {
    const registry = adapterRegistry.createRegistry();
    assert.equal(registry.get('not-a-real-agent'), null);
    assert.throws(() => registry.resolve('not-a-real-agent'), throwsWithCode('ADAPTER_UNKNOWN'));
    assert.throws(() => registry.resolve(''), throwsWithCode('ADAPTER_ID_MISSING'));
    assert.throws(
        () => registry.forDescriptor({ execution: {} }),
        throwsWithCode('ADAPTER_ID_MISSING'),
    );
    assert.throws(
        () => registry.register(processCommandAdapter),
        throwsWithCode('ADAPTER_DUPLICATE'),
    );
    assert.equal(
        adapterRegistry.BUILTIN_ADAPTER_IDS.every((id) => registry.get(id)),
        true,
    );
});

test('adapter execution does not mutate the project active-agent selection', async () => {
    const project = makeProject();
    const stateDir = path.join(project, '.faif');
    fs.mkdirSync(stateDir, { recursive: true });
    const stateFile = path.join(stateDir, 'active-agent.json');
    fs.writeFileSync(
        stateFile,
        `${JSON.stringify({ schemaVersion: 1, contractVersion: agentContract.CONTRACT_VERSION, activeAgent: 'cline' }, null, 2)}\n`,
    );
    const before = fs.readFileSync(stateFile, 'utf8');
    const result = await contract.executeAdapter(
        clineAdapter,
        input(project, {
            agentId: 'cline',
            executionMode: 'process',
            command: nodeCommand('process.exit(0)'),
        }),
    );
    assert.equal(result.status, 'PASS');
    assert.equal(fs.readFileSync(stateFile, 'utf8'), before);
});

test('adapter execution performs no fallback and returns a single normalized outcome', async () => {
    const project = makeProject();
    const fallbackMarker = nodeCommand("require('fs').writeFileSync('fallback-ran.txt', 'ran')");
    const result = await contract.executeAdapter(
        processCommandAdapter,
        input(project, {
            command: nodeCommand('process.exit(9)'),
            fallbackCommands: [{ id: 'shadow', command: fallbackMarker }],
        }),
    );
    assert.equal(result.status, 'FAIL');
    assert.equal(result.exitCode, 9);
    assert.equal(fs.existsSync(path.join(project, 'fallback-ran.txt')), false);
    assert.equal(Object.keys(result).includes('fallback'), false);
    assert.equal(Object.keys(result).includes('selected'), false);
});

test('handoff execution normalizes without spawning and never writes runtime lifecycle state', async () => {
    const project = makeProject();
    const marker = nodeCommand("require('fs').writeFileSync('handoff-ran.txt', 'ran')");
    const result = await contract.executeAdapter(
        clineAdapter,
        input(project, { agentId: 'cline', command: marker }),
    );
    assert.equal(result.status, 'HANDOFF');
    assert.equal(result.success, true);
    assert.equal(result.executionMode, 'handoff');
    assert.equal(result.exitCode, null);
    assert.equal(result.errorClass, null);
    assert.equal(result.command, null);
    assert.equal(fs.existsSync(path.join(project, 'handoff-ran.txt')), false);
    assert.equal(fs.existsSync(path.join(project, '.faif')), false);
});

test('execution modes are rejected when the adapter does not declare them', async () => {
    const project = makeProject();
    await assert.rejects(
        () =>
            contract.executeAdapter(
                copilotAdapter,
                input(project, { agentId: 'copilot', executionMode: 'handoff' }),
            ),
        throwsWithCode('ADAPTER_MODE_UNSUPPORTED'),
    );
});

test('placeholder substitution is single-pass and user text cannot re-expand placeholders', () => {
    assert.equal(
        contract.renderTemplate('run {task} in {project}', { task: '{project}', project: '/p' }),
        'run {project} in /p',
    );
    assert.equal(contract.renderTemplate('no placeholders', { task: 't' }), 'no placeholders');
    // Unquoted braces remain unsafe under the pre-existing secure-command policy.
    assert.throws(
        () => contract.buildInvocation('node -e "x" {task}', { task: '{handoff}' }),
        /UNSAFE_COMMAND_SYNTAX/,
    );
    assert.throws(() => contract.buildInvocation('node x; rm -rf y', {}), /UNSAFE_COMMAND_SYNTAX/);
});

test('adapter modules stay outside selection, fallback, installer and runtime boundaries', () => {
    const files = [
        'agent-adapter-contract.js',
        'agent-adapter-process-command.js',
        'agent-adapter-cline.js',
        'agent-adapter-copilot.js',
        'agent-adapter-registry.js',
    ];
    const forbidden = [
        './active-agent',
        './agent-selection',
        './agent-fallback',
        './runtime',
        './install-agent',
        './verification',
        './rework-loop',
        './agent-executor',
    ];
    for (const name of files) {
        const source = fs.readFileSync(path.join(SCRIPTS, name), 'utf8');
        for (const target of forbidden) {
            assert.equal(
                source.includes(`require('${target}')`) || source.includes(`require("${target}")`),
                false,
                `${name} must not require ${target}`,
            );
        }
        assert.equal(/shell\s*:\s*true/.test(source), false, `${name} must stay shell-free`);
    }
});
