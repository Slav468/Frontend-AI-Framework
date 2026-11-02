// Agent Detection Contract v1 and Agent Readiness Contract v1 — versioned
// namespaces, shell-free detection, provider-neutral readiness assessment and
// the guarantees Phase 3 must preserve: no agent invocation, no selection write,
// no fallback, no installation, no configuration write.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const node = process.execPath;

const agentContract = require(path.join(SCRIPTS, 'agent-contract.js'));
const adapterContract = require(path.join(SCRIPTS, 'agent-adapter-contract.js'));
const detection = require(path.join(SCRIPTS, 'agent-detection.js'));
const detectorRegistry = require(path.join(SCRIPTS, 'agent-detector-registry.js'));
const readiness = require(path.join(SCRIPTS, 'agent-readiness-contract.js'));
const readinessRegistry = require(path.join(SCRIPTS, 'agent-readiness-registry.js'));
const activeState = require(path.join(SCRIPTS, 'active-agent.js'));

function makeProject(agents = []) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-detection-readiness-'));
    fs.mkdirSync(path.join(root, 'config'), { recursive: true });
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ private: true }) + '\n');
    if (agents.length) {
        fs.writeFileSync(
            path.join(root, 'config', 'agent-registry-v1.json'),
            JSON.stringify({ version: 1, agents, fallbackPolicy: { enabled: false } }, null, 2) +
                '\n',
        );
    }
    return root;
}

function registryAgent(id, options = {}) {
    return {
        id,
        role: options.role || 'primary',
        enabled: options.enabled !== false,
        capabilities: options.capabilities || ['implement', 'verify', 'rework'],
        command: options.command || '',
        health: { status: options.healthStatus || 'unknown' },
        ...options.overrides,
    };
}

function descriptor(agent = {}) {
    return agentContract.createDescriptor({
        id: 'fixture-agent',
        name: 'Fixture Agent',
        provider: 'fixture',
        capabilities: ['implement', 'verify', 'rework'],
        interactionModes: ['chat'],
        tools: ['shell'],
        configurationFeatures: [],
        ...agent,
    });
}

// Injected detection keeps the readiness scenarios deterministic: no host PATH
// probing happens when options.detection is provided (contract input, not recompute).
function detectionResult(raw = {}, context = {}) {
    const missing = raw.installed === false || raw.available === false;
    const base = missing
        ? { installed: false, available: false, executable: null, source: 'none', ...raw }
        : {
              installed: true,
              available: true,
              executable: '/opt/bin/fixture-agent',
              source: 'executable',
              ...raw,
          };
    return detection.normalizeDetectionResult(base, {
        agentId: 'fixture-agent',
        detectorId: 'executable:fixture-agent',
        checkedAt: '2026-01-01T00:00:00.000Z',
        ...context,
    });
}

function hostCommand() {
    return `"${process.execPath}" -e "process.exit(0)" --task "{task}" --project "{project}" --handoff "{handoff}"`;
}

// An empty PATH makes the child CLIs deterministic regardless of host installs.
function childEnv(overrides = {}) {
    return {
        ...process.env,
        PATH: '',
        Path: '',
        PATHEXT: '.COM;.EXE;.BAT;.CMD',
        FAIF_HOST_AGENT_COMMAND: '',
        FAIF_PRIMARY_COMMAND: '',
        FAIF_FIXTURE_AGENT_COMMAND: '',
        ...overrides,
    };
}

function readyOptions(project, extra = {}) {
    return {
        project,
        agent: {
            id: 'fixture-agent',
            role: 'primary',
            enabled: true,
            health: { status: 'unknown' },
        },
        selectedAgent: 'fixture-agent',
        command: hostCommand(),
        detection: detectionResult(),
        ...extra,
    };
}

// --------------------------------------------------------------- namespaces

test('detection and readiness contracts expose separate version namespaces', () => {
    assert.equal(detection.DETECTION_CONTRACT_VERSION, 1);
    assert.equal(readiness.READINESS_CONTRACT_VERSION, 1);
    assert.equal(detection.supportedDetectionContractVersion(1), true);
    assert.equal(detection.supportedDetectionContractVersion(2), false);
    assert.equal(readiness.supportedReadinessContractVersion(1), true);
    assert.equal(readiness.supportedReadinessContractVersion(2), false);
    assert.equal(Object.keys(detection).includes('CONTRACT_VERSION'), false);
    assert.equal(Object.keys(detection).includes('ADAPTER_CONTRACT_VERSION'), false);
    assert.equal(Object.keys(readiness).includes('CONTRACT_VERSION'), false);
    assert.equal(Object.keys(readiness).includes('DETECTION_CONTRACT_VERSION'), false);
    assert.equal(Object.keys(agentContract).includes('DETECTION_CONTRACT_CONTRACT_VERSION'), false);
    assert.equal(Object.keys(agentContract).includes('DETECTION_CONTRACT_VERSION'), false);
    assert.equal(Object.keys(agentContract).includes('READINESS_CONTRACT_VERSION'), false);
    assert.equal(Object.keys(adapterContract).includes('DETECTION_CONTRACT_VERSION'), false);
    assert.deepEqual(readiness.READINESS_MODES, ['DRY_RUN']);
    assert.deepEqual(detection.DETECTION_STATUSES, [
        'AVAILABLE',
        'NOT_INSTALLED',
        'NOT_AVAILABLE',
        'ERROR',
    ]);
});

// ------------------------------------------------------- shell-free detection

test('detection resolves executables from PATH without a shell', () => {
    assert.deepEqual(detection.pathEntries({ platform: 'linux', pathValue: '/usr/bin:/bin' }), [
        '/usr/bin',
        '/bin',
    ]);
    assert.deepEqual(detection.pathEntries({ platform: 'win32', pathValue: 'C:\\Tools;C:\\Bin' }), [
        'C:\\Tools',
        'C:\\Bin',
    ]);
    assert.deepEqual(
        detection.pathEntries({ platform: 'linux', pathValue: '"/opt/my dir":/usr/bin' }),
        ['/opt/my dir', '/usr/bin'],
    );
    assert.deepEqual(detection.executableSuffixes({ platform: 'linux', env: {} }), ['']);
    // On Windows the real executable extensions come FIRST and the bare name last:
    // an extensionless file is a POSIX `sh` script that CreateProcess cannot run, so
    // resolving it made a working agent CLI fail with ENOENT. The bare name is still
    // consulted, just not preferred.
    assert.deepEqual(
        detection.executableSuffixes({ platform: 'win32', env: { PATHEXT: '.COM;.EXE' } }),
        ['.com', '.exe', ''],
    );
    assert.deepEqual(detection.executableSuffixes({ platform: 'win32', env: {} }), [
        '.com',
        '.exe',
        '.bat',
        '.cmd',
        '',
    ]);

    assert.equal(
        detection.findExecutable('fixture-agent', {
            executableProbe: (name) => `/host/bin/${name}`,
        }),
        '/host/bin/fixture-agent',
    );
    assert.equal(detection.findExecutable('fixture-agent', { executableProbe: () => null }), null);
    assert.equal(
        detection.findExecutable('fixture-agent', { executableProbe: () => true }),
        'fixture-agent',
    );
    assert.throws(
        () => detection.findExecutable('', {}),
        (error) => error.code === 'EXECUTABLE_NAME_INVALID',
    );

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-detect-bin-'));
    const bin = path.join(tmp, 'fixture-agent');
    fs.writeFileSync(bin, '#!/bin/sh\n');
    fs.chmodSync(bin, 0o755);
    const missing = detection.findExecutable('definitely-missing-fixture-agent', {
        pathValue: tmp,
        env: {},
    });
    assert.equal(missing, null);
    const found = detection.findExecutable('fixture-agent', { pathValue: tmp, env: {} });
    assert.equal(found, bin);
});

test('normalizeDetectionResult derives deterministic statuses and sources', () => {
    assert.equal(detection.deriveDetectionStatus({ error: {} }), 'ERROR');
    assert.equal(
        detection.deriveDetectionStatus({ declaredStatus: 'NOT_AVAILABLE' }),
        'NOT_AVAILABLE',
    );
    assert.equal(
        detection.deriveDetectionStatus({ disabled: true, available: true }),
        'NOT_AVAILABLE',
    );
    assert.equal(detection.deriveDetectionStatus({ available: true }), 'AVAILABLE');
    assert.equal(detection.deriveDetectionStatus({ installed: true }), 'NOT_AVAILABLE');
    assert.equal(detection.deriveDetectionStatus({ partial: true }), 'NOT_AVAILABLE');
    assert.equal(detection.deriveDetectionStatus({}), 'NOT_INSTALLED');

    const available = detection.normalizeDetectionResult(
        { installed: true, executable: '/opt/bin/fixture-agent' },
        {
            agentId: 'fixture-agent',
            detectorId: 'executable:fixture-agent',
            checkedAt: '2026-01-01T00:00:00.000Z',
        },
    );
    assert.equal(available.contractVersion, 1);
    assert.equal(available.status, 'AVAILABLE');
    assert.equal(available.available, true);
    assert.equal(available.installed, true);
    assert.equal(available.source, 'executable');
    assert.equal(available.checkedAt, '2026-01-01T00:00:00.000Z');
    assert.deepEqual(available.problems, []);

    const configured = detection.normalizeDetectionResult({}, { commandConfigured: true });
    assert.equal(configured.status, 'AVAILABLE');
    assert.equal(configured.source, 'configuration');
    assert.equal(configured.installed, false);
    assert.equal(configured.commandConfigured, true);

    const disabled = detection.normalizeDetectionResult(
        { installed: true, available: true },
        { disabled: true },
    );
    assert.equal(disabled.status, 'NOT_AVAILABLE');
    assert.equal(disabled.available, false);

    const errored = detection.normalizeDetectionResult(
        { error: { message: 'fixture detector failure' } },
        {},
    );
    assert.equal(errored.status, 'ERROR');
    assert.deepEqual(errored.problems, [
        { code: 'DETECTOR_FAILURE', message: 'fixture detector failure' },
    ]);

    const notInstalled = detection.normalizeDetectionResult(
        { available: false, installed: false },
        {},
    );
    assert.equal(notInstalled.status, 'NOT_INSTALLED');
    assert.equal(notInstalled.executable, null);
});

test('detector registry resolves built-in and generic detectors deterministically', () => {
    const registry = detectorRegistry.createRegistry();
    assert.deepEqual(registry.ids(), [...detectorRegistry.BUILTIN_DETECTOR_IDS]);
    assert.deepEqual(detectorRegistry.BUILTIN_DETECTOR_IDS, [
        'executable:cline',
        'copilot-cli',
        'executable:codex',
        'executable:claude',
        'executable:gemini',
        'executable:cursor',
    ]);

    const generic = registry.resolve('executable:future-agent');
    assert.equal(generic.kind, 'executable');
    assert.deepEqual(generic.candidates, ['future-agent']);
    assert.equal(generic.contractVersion, 1);

    assert.throws(
        () => registry.resolve('mystery-detector'),
        (error) => error.code === 'DETECTOR_UNKNOWN',
    );
    assert.throws(
        () => registry.resolve(''),
        (error) => error.code === 'DETECTOR_ID_MISSING',
    );
    // `executable:*` resolves lazily without registration; registering twice is a duplicate.
    assert.equal(registry.register(generic), generic);
    assert.throws(
        () => registry.register(generic),
        (error) => error.code === 'DETECTOR_DUPLICATE',
    );
    assert.throws(
        () => detection.createDetectorRegistry([{}]),
        (error) => error.code === 'DETECTOR_INVALID',
    );
    assert.throws(
        () => registry.forDescriptor({}),
        (error) => error.code === 'DETECTION_DETECTOR_ID_REQUIRED',
    );

    const invalid = detection.validateDetector({});
    assert.equal(invalid.status, 'FAIL');
    assert.ok(invalid.problems.includes('DETECTOR_ID_REQUIRED'));
    assert.ok(invalid.problems.includes('DETECTOR_DETECT_REQUIRED'));

    const noCandidates = {
        contractVersion: 1,
        detectorId: 'executable:x',
        kind: 'executable',
        detect() {
            return {};
        },
    };
    assert.equal(detection.validateDetector(noCandidates).status, 'FAIL');
    assert.ok(
        detection.validateDetector(noCandidates).problems.includes('DETECTOR_CANDIDATES_REQUIRED'),
    );
    assert.throws(
        () => detection.createExecutableDetector({ detectorId: 'executable:x' }),
        (error) => error.code === 'DETECTOR_DEFINITION_INVALID',
    );
    assert.throws(
        () => detection.createExecutableDetector({ detectorId: 'executable:x', candidates: [] }),
        (error) => error.code === 'DETECTOR_DEFINITION_INVALID',
    );
    assert.equal(detection.validateDetector(registry.resolve('executable:cline')).status, 'PASS');
});

test('built-in detectors carry provider knowledge through adapter hints only', () => {
    const registry = detectorRegistry.createRegistry();
    const cline = registry.resolve('executable:cline');
    assert.equal(cline.agentId, 'cline');
    assert.deepEqual(cline.candidates, ['cline']);
    assert.equal(cline.loaderEnv, null);

    const copilot = registry.resolve('copilot-cli');
    assert.equal(copilot.agentId, 'copilot');
    assert.equal(copilot.loaderEnv, 'FAIF_COPILOT_LOADER_PATH');
    assert.ok(copilot.candidates.includes('copilot'));

    const copilotHints = registry.hintsFor(
        agentContract.createDescriptor({ id: 'copilot', adapterId: 'copilot' }),
    );
    assert.equal(copilotHints.adapterId, 'copilot');
    assert.deepEqual(copilotHints.executableCandidates, ['copilot', 'copilot.cmd', 'copilot.exe']);
    assert.equal(copilotHints.loaderEnv, 'FAIF_COPILOT_LOADER_PATH');

    const unknownAdapterHints = registry.hintsFor(
        agentContract.createDescriptor({ id: 'x', adapterId: 'no-such-adapter' }),
    );
    assert.deepEqual(unknownAdapterHints, { adapterId: 'no-such-adapter' });
    assert.deepEqual(registry.hintsFor({}), {});
});

test('detectDescriptor normalizes results and never writes selection state', () => {
    const project = makeProject();
    const stateFile = activeState.statePath(project);
    assert.equal(fs.existsSync(stateFile), false);

    const desc = descriptor();
    const missing = detection.detectDescriptor(desc, {
        project,
        deps: { env: {}, executableProbe: () => null },
    });
    assert.equal(missing.status, 'NOT_INSTALLED');
    assert.equal(missing.installed, false);
    assert.equal(missing.detectorId, 'executable:fixture-agent');
    assert.equal(missing.agentId, 'fixture-agent');
    assert.equal(Number.isNaN(Date.parse(missing.checkedAt)), false);

    const found = detection.detectDescriptor(desc, {
        project,
        deps: { env: {}, executableProbe: (name) => `/probe/${name}` },
    });
    assert.equal(found.status, 'AVAILABLE');
    assert.equal(found.executable, '/probe/fixture-agent');
    assert.equal(found.details.resolvedBy, 'executable:fixture-agent');

    const viaCommand = detection.detectDescriptor(desc, {
        project,
        commandConfigured: true,
        deps: { env: {}, executableProbe: () => null },
    });
    assert.equal(viaCommand.status, 'AVAILABLE');
    assert.equal(viaCommand.source, 'configuration');

    assert.equal(fs.existsSync(path.join(project, '.faif')), false);
    assert.throws(
        () => detection.detectDescriptor({}),
        (error) => error.code === 'DETECTION_DETECTOR_ID_REQUIRED',
    );
    assert.throws(
        () =>
            detection.detectDescriptor({
                identity: { id: 'x' },
                detection: { detectorId: 'mystery-detector' },
            }),
        (error) => error.code === 'DETECTOR_UNKNOWN',
    );
});

test('copilot loader detection separates a stale loader path from a missing install', () => {
    const project = makeProject();
    const copilotDescriptor = agentContract.createDescriptor({
        id: 'copilot',
        name: 'GitHub Copilot',
        adapterId: 'copilot',
        detection: { detectorId: 'copilot-cli' },
    });

    const stale = detection.detectDescriptor(copilotDescriptor, {
        project,
        deps: {
            env: { FAIF_COPILOT_LOADER_PATH: path.join(project, 'missing-loader.js') },
            executableProbe: () => null,
        },
    });
    assert.equal(stale.status, 'NOT_AVAILABLE');
    assert.equal(stale.installed, false);
    assert.equal(stale.details.reason, 'LOADER_PATH_MISSING');
    assert.equal(stale.details.loader.configured, true);
    assert.equal(stale.details.loader.present, false);

    const loaderFile = path.join(project, 'loader.js');
    fs.writeFileSync(loaderFile, '// fixture loader\n');
    const loaded = detection.detectDescriptor(copilotDescriptor, {
        project,
        deps: { env: { FAIF_COPILOT_LOADER_PATH: loaderFile }, executableProbe: () => null },
    });
    assert.equal(loaded.status, 'AVAILABLE');
    assert.equal(loaded.source, 'loader');
    assert.equal(loaded.executable, loaderFile);
    assert.equal(loaded.installed, true);
});

// ------------------------------------------------------- readiness assessment

test('readiness check normalization and status precedence are deterministic', () => {
    assert.equal(readiness.deriveReadinessStatus([{ severity: 'BLOCKER' }], []), 'BLOCKED');
    assert.equal(
        readiness.deriveReadinessStatus([{ severity: 'AUTH_REQUIRED' }], []),
        'AUTH_REQUIRED',
    );
    assert.equal(readiness.deriveReadinessStatus([{ severity: 'NOT_READY' }], []), 'NOT_READY');
    assert.equal(readiness.deriveReadinessStatus([], [{ severity: 'WARNING' }]), 'WARN');
    assert.equal(readiness.deriveReadinessStatus([], []), 'READY');
    // A BLOCKER always outranks AUTH_REQUIRED, whatever the order.
    assert.equal(
        readiness.deriveReadinessStatus(
            [{ severity: 'AUTH_REQUIRED' }, { severity: 'BLOCKER' }],
            [],
        ),
        'BLOCKED',
    );

    const downgraded = readiness.normalizeCheck(
        { id: 'detection', status: 'FAIL', severity: 'WARNING', code: 'X', message: 'y' },
        'agent-readiness',
    );
    assert.equal(downgraded.severity, 'BLOCKER');

    const pass = readiness.normalizeCheck(
        { id: 'agent-registered', status: 'PASS' },
        'agent-readiness',
    );
    assert.equal(pass.severity, null);
    assert.equal(pass.code, null);
    assert.equal(pass.message, null);
    assert.equal(pass.source, 'agent-readiness');

    const warn = readiness.normalizeCheck({ id: 'selection' }, 'agent-readiness');
    assert.equal(warn.status, 'WARN');
    assert.equal(warn.severity, 'WARNING');
    assert.equal(warn.code, 'SELECTION_WARN');
    assert.match(warn.message, /reported WARN/);

    const invalid = readiness.validateReadinessProvider({});
    assert.equal(invalid.status, 'FAIL');
    assert.ok(invalid.problems.includes('READINESS_PROVIDER_ID_REQUIRED'));
    assert.ok(invalid.problems.includes('READINESS_PROVIDER_ASSESS_REQUIRED'));
});

test('readiness registry resolves built-in providers through descriptor.health.readinessId', () => {
    const registry = readinessRegistry.createRegistry();
    assert.deepEqual(registry.ids(), [...readinessRegistry.BUILTIN_READINESS_IDS]);
    assert.deepEqual(readinessRegistry.BUILTIN_READINESS_IDS, [
        'agent-readiness',
        'cline-readiness',
        'copilot-readiness',
        'codex-readiness',
        'claude-readiness',
        'gemini-readiness',
        'cursor-readiness',
    ]);
    assert.equal(registry.resolve('agent-readiness').agentId, '*');
    assert.equal(registry.forDescriptor(descriptor()).readinessId, 'agent-readiness');
    assert.equal(
        registry.forDescriptor(descriptor({ readinessId: 'cline-readiness' })).readinessId,
        'cline-readiness',
    );
    assert.ok(registry.resolve('copilot-readiness').checks.includes('copilot-loader'));
    assert.equal(registry.resolve('copilot-readiness').checks.includes('agent-registered'), true);

    assert.throws(
        () => registry.resolve('missing-readiness'),
        (error) => error.code === 'READINESS_PROVIDER_UNKNOWN',
    );
    assert.throws(
        () => registry.resolve(''),
        (error) => error.code === 'READINESS_ID_MISSING',
    );
    assert.throws(
        () => registry.register(registry.resolve('agent-readiness')),
        (error) => error.code === 'READINESS_PROVIDER_DUPLICATE',
    );
    assert.throws(
        () => readiness.createReadinessRegistry([{}]),
        (error) => error.code === 'READINESS_PROVIDER_INVALID',
    );
    assert.throws(
        () => registry.forDescriptor({}),
        (error) => error.code === 'READINESS_ID_REQUIRED',
    );
});

test('assess reports READY for an installed, configured agent without invoking it', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const report = readiness.assess(descriptor(), readyOptions(project));

    assert.equal(report.contractVersion, 1);
    assert.equal(report.mode, 'DRY_RUN');
    assert.equal(report.invokesAgent, false);
    assert.equal(report.status, 'READY');
    assert.equal(report.ready, true);
    assert.deepEqual(report.blockers, []);
    assert.deepEqual(report.warnings, []);
    assert.equal(report.readinessId, 'agent-readiness');
    assert.equal(report.adapterId, 'process-command');
    assert.equal(report.executionMode, 'process');
    assert.equal(report.selection.matches, true);
    assert.equal(report.selection.source, 'explicit-input');
    assert.deepEqual(report.effects, {
        mutatesSelection: false,
        fallbackAttempted: false,
        installsAgent: false,
        writesConfiguration: false,
    });
    assert.ok(report.checks.find((check) => check.id === 'detection').status === 'PASS');
    assert.ok(report.checks.find((check) => check.id === 'invocation').status === 'PASS');
    assert.ok(report.checks.find((check) => check.id === 'command-placeholders').status === 'PASS');
    assert.ok(report.checks.every((check) => ['PASS', 'SKIP'].includes(check.status)));
    assert.ok(report.durationMs >= 0);
    assert.equal(fs.existsSync(path.join(project, '.faif')), false);
});

test('assess blocks a process-mode agent without a host command', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const report = readiness.assess(
        descriptor(),
        readyOptions(project, { command: undefined, detection: detectionResult() }),
    );
    assert.equal(report.status, 'BLOCKED');
    assert.equal(report.ready, false);
    assert.equal(report.blockers.length, 1);
    assert.equal(report.blockers[0].checkId, 'invocation');
    assert.equal(report.blockers[0].code, 'COMMAND_NOT_CONFIGURED');
    assert.equal(report.checks.find((check) => check.id === 'detection').status, 'PASS');
    assert.match(report.nextAction, /Resolve the blocking readiness codes/);
});

test('assess rejects unsafe command syntax without executing it', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const report = readiness.assess(
        descriptor(),
        readyOptions(project, { command: 'node agent.js && echo unsafe' }),
    );
    assert.equal(report.status, 'BLOCKED');
    assert.equal(report.invokesAgent, false);
    assert.equal(report.blockers[0].checkId, 'invocation');
    assert.equal(report.blockers[0].code, 'COMMAND_UNSAFE_SYNTAX');
    assert.match(report.blockers[0].message, /UNSAFE_COMMAND_SYNTAX/);
});

test('assess blocks when the agent executable is missing on this host', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const report = readiness.assess(
        descriptor(),
        readyOptions(project, {
            detection: detectionResult({ installed: false, available: false }),
        }),
    );
    assert.equal(report.status, 'BLOCKED');
    assert.equal(report.detection.status, 'NOT_INSTALLED');
    const blocker = report.blockers.find((entry) => entry.checkId === 'detection');
    assert.equal(blocker.code, 'AGENT_NOT_INSTALLED');
    assert.equal(blocker.severity, 'BLOCKER');
});

test('assess blocks a denied policy and never touches the active selection', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const report = readiness.assess(
        descriptor(),
        readyOptions(project, {
            policy: {
                allowed: false,
                code: 'AGENT_POLICY_BLOCKED',
                reason: 'fixture policy denial',
                source: 'test-policy',
            },
        }),
    );
    assert.equal(report.status, 'BLOCKED');
    const blocker = report.blockers.find((entry) => entry.checkId === 'policy');
    assert.equal(blocker.code, 'AGENT_POLICY_BLOCKED');
    assert.equal(blocker.source, 'test-policy');
    assert.equal(report.effects.mutatesSelection, false);
    assert.equal(fs.existsSync(path.join(project, '.faif')), false);
});

test('assess reports AUTH_REQUIRED from the descriptor-declared authentication status', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const report = readiness.assess(
        descriptor({ authentication: 'required' }),
        readyOptions(project),
    );
    assert.equal(report.status, 'AUTH_REQUIRED');
    assert.equal(report.ready, false);
    assert.equal(report.blockers.length, 1);
    assert.equal(report.blockers[0].checkId, 'authentication');
    assert.equal(report.blockers[0].code, 'AUTHENTICATION_REQUIRED');
    assert.equal(report.blockers[0].severity, 'AUTH_REQUIRED');
    assert.match(report.nextAction, /Authenticate the agent host/);
});

test('assess reports NOT_READY for missing project configuration', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const report = readiness.assess(
        descriptor(),
        readyOptions(project, {
            configuration: {
                projectConfigId: 'fixture.json',
                status: 'not-configured',
                source: 'test-config',
            },
        }),
    );
    assert.equal(report.status, 'NOT_READY');
    assert.equal(report.blockers.length, 1);
    assert.equal(report.blockers[0].checkId, 'configuration');
    assert.equal(report.blockers[0].code, 'CONFIGURATION_MISSING');
    assert.equal(report.blockers[0].severity, 'NOT_READY');
});

test('assess reports a foreign selection as a warning without changing project state', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    activeState.writeActiveAgent(project, 'fixture-agent');

    const report = readiness.assess(
        descriptor({ id: 'other-agent', name: 'Other Agent' }),
        readyOptions(project, { selectedAgent: undefined }),
    );
    assert.equal(report.status, 'WARN');
    assert.equal(report.ready, true);
    assert.equal(report.selection.source, 'project-state');
    assert.equal(report.selection.selectedAgent, 'fixture-agent');
    assert.equal(report.selection.matches, false);
    assert.equal(
        report.warnings.find((entry) => entry.checkId === 'selection').code,
        'AGENT_NOT_SELECTED',
    );
    assert.equal(activeState.readActiveAgent(project), 'fixture-agent');
    assert.equal(report.effects.mutatesSelection, false);
});

test('assess degrades a provider failure into a normalized ERROR', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const brokenRegistry = readiness.createReadinessRegistry([
        {
            contractVersion: 1,
            readinessId: 'broken-readiness',
            description: 'fixture provider that throws',
            checks: ['anything'],
            assess() {
                throw new Error('fixture provider failure');
            },
        },
    ]);
    const report = readiness.assess(
        descriptor({ readinessId: 'broken-readiness' }),
        readyOptions(project, { readinessRegistry: brokenRegistry }),
    );
    assert.equal(report.status, 'ERROR');
    assert.equal(report.ready, false);
    const failure = report.checks.find((check) => check.id === 'readiness-provider');
    assert.equal(failure.status, 'FAIL');
    assert.match(failure.message, /fixture provider failure/);
    assert.equal(report.effects.fallbackAttempted, false);
});

test('assess reports a detection failure as a normalized ERROR', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const report = readiness.assess(
        descriptor(),
        readyOptions(project, {
            detection: detectionResult({
                installed: false,
                available: false,
                error: { code: 'DETECTOR_FAILURE', message: 'fixture detector failure' },
            }),
        }),
    );
    assert.equal(report.status, 'ERROR');
    assert.equal(report.ready, false);
    const detectionCheck = report.checks.find((check) => check.id === 'detection');
    assert.equal(detectionCheck.status, 'FAIL');
    assert.equal(detectionCheck.code, 'DETECTOR_FAILURE');
});

test('assess treats a readiness budget overrun as a warning, never a blocker', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    let clock = 0;
    const report = readiness.assess(
        descriptor(),
        readyOptions(project, {
            budget: { maxDurationMs: 10 },
            deps: { now: () => (clock += 100) },
        }),
    );
    assert.equal(report.status, 'WARN');
    assert.equal(report.ready, true);
    assert.deepEqual(report.blockers, []);
    const budget = report.warnings.find((entry) => entry.checkId === 'readiness-budget');
    assert.equal(budget.code, 'READINESS_BUDGET_EXCEEDED');
});

test('assess fails the registration check when the agent is absent from the registry', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const report = readiness.assess(
        descriptor(),
        readyOptions(project, { agent: undefined, agentRegistry: { agents: [] } }),
    );
    assert.equal(report.status, 'BLOCKED');
    assert.equal(report.blockers[0].checkId, 'agent-registered');
    assert.equal(report.blockers[0].code, 'AGENT_NOT_REGISTERED');
});

test('cline handoff readiness needs no host command and keeps its provider id', () => {
    const project = makeProject([registryAgent('cline')]);
    const report = readiness.assess(
        descriptor({
            id: 'cline',
            name: 'Cline',
            adapterId: 'cline',
            readinessId: 'cline-readiness',
        }),
        readyOptions(project, {
            agent: { id: 'cline', role: 'primary', enabled: true, health: { status: 'unknown' } },
            selectedAgent: 'cline',
            command: undefined,
            detection: detectionResult(
                { agentId: 'cline', detectorId: 'executable:cline' },
                { agentId: 'cline', detectorId: 'executable:cline' },
            ),
        }),
    );
    assert.equal(report.readinessId, 'cline-readiness');
    assert.equal(report.adapterId, 'cline');
    assert.equal(report.executionMode, 'handoff');
    assert.equal(report.status, 'READY');
    assert.equal(report.checks.find((check) => check.id === 'invocation').status, 'PASS');
    assert.equal(report.checks.find((check) => check.id === 'command-placeholders').status, 'SKIP');
});

test('copilot readiness blocks on a stale loader path reported by detection', () => {
    const project = makeProject([registryAgent('copilot')]);
    const staleDetection = detectionResult(
        {
            agentId: 'copilot',
            executable: '/usr/bin/copilot',
            details: {
                loader: {
                    environmentVariable: 'FAIF_COPILOT_LOADER_PATH',
                    configured: true,
                    present: false,
                },
            },
        },
        { agentId: 'copilot', detectorId: 'copilot-cli' },
    );
    const blocked = readiness.assess(
        descriptor({
            id: 'copilot',
            name: 'GitHub Copilot',
            adapterId: 'copilot',
            readinessId: 'copilot-readiness',
            detection: { detectorId: 'copilot-cli' },
        }),
        readyOptions(project, {
            agent: { id: 'copilot', role: 'primary', enabled: true, health: { status: 'unknown' } },
            selectedAgent: 'copilot',
            detection: staleDetection,
        }),
    );
    assert.equal(blocked.status, 'BLOCKED');
    const blocker = blocked.blockers.find((entry) => entry.checkId === 'copilot-loader');
    assert.equal(blocker.code, 'LOADER_PATH_MISSING');
    assert.equal(blocker.source, 'agent:copilot');

    const loadedDetection = detectionResult(
        {
            agentId: 'copilot',
            executable: '/usr/bin/copilot',
            details: {
                loader: {
                    environmentVariable: 'FAIF_COPILOT_LOADER_PATH',
                    configured: true,
                    present: true,
                },
            },
        },
        { agentId: 'copilot', detectorId: 'copilot-cli' },
    );
    // The loader check passes, but the project has no FAIF Copilot configuration, so
    // readiness must still refuse to report READY. An earlier version of this test
    // asserted READY here — that was the false READY the Copilot Installation Contract
    // exists to eliminate: a loadable CLI with no installed configuration is not a
    // usable Copilot host.
    const ready = readiness.assess(
        descriptor({
            id: 'copilot',
            name: 'GitHub Copilot',
            adapterId: 'copilot',
            readinessId: 'copilot-readiness',
            detection: { detectorId: 'copilot-cli' },
        }),
        readyOptions(project, {
            agent: { id: 'copilot', role: 'primary', enabled: true, health: { status: 'unknown' } },
            selectedAgent: 'copilot',
            detection: loadedDetection,
        }),
    );
    assert.equal(ready.checks.find((check) => check.id === 'copilot-loader').status, 'PASS');
    assert.equal(
        ready.checks.find((check) => check.id === 'copilot-configuration').code,
        'COPILOT_CONFIGURATION_MISSING',
    );
    assert.equal(
        ready.ready,
        false,
        'a loadable CLI without an installed configuration must never be READY',
    );
    assert.equal(ready.status, 'NOT_READY');

    // Installing the configuration the same way the installer does makes the very same
    // assessment READY — the check reflects disk state, not a hardcoded verdict.
    const copilotInstall = require(path.join(SCRIPTS, 'agent-install-copilot.js'));
    copilotInstall.installLevel('project', { project, frameworkRoot: ROOT });
    require(path.join(SCRIPTS, 'adapter-runtime.js')).install('copilot', project, {});
    const configured = readiness.assess(
        descriptor({
            id: 'copilot',
            name: 'GitHub Copilot',
            adapterId: 'copilot',
            readinessId: 'copilot-readiness',
            detection: { detectorId: 'copilot-cli' },
        }),
        readyOptions(project, {
            agent: { id: 'copilot', role: 'primary', enabled: true, health: { status: 'unknown' } },
            selectedAgent: 'copilot',
            detection: loadedDetection,
        }),
    );
    assert.equal(
        configured.checks.find((check) => check.id === 'copilot-configuration').status,
        'PASS',
    );
    assert.equal(configured.status, 'READY');
    assert.deepEqual(configured.blockers, []);
});

// ------------------------------------------------------------ contract edges

test('assess requires a readiness id on the descriptor', () => {
    const project = makeProject();
    assert.throws(
        () => readiness.assess({ identity: { id: 'x' } }, { project }),
        (error) => error.code === 'READINESS_ID_REQUIRED',
    );
});

test('detection and readiness modules stay free of child_process and shell execution', () => {
    for (const file of [
        'agent-detection.js',
        'agent-detector-cline.js',
        'agent-detector-copilot.js',
        'agent-detector-registry.js',
        'agent-readiness-contract.js',
        'agent-readiness-provider-generic.js',
        'agent-readiness-provider-cline.js',
        'agent-readiness-provider-copilot.js',
        'agent-readiness-registry.js',
        'agent-preflight.js',
    ]) {
        const source = fs
            .readFileSync(path.join(SCRIPTS, file), 'utf8')
            .replace(/^\s*\/\/.*$/gm, '')
            .replace(/\/\*[\s\S]*?\*\//g, '');
        assert.doesNotMatch(
            source,
            /require\(["']child_process["']\)/,
            `${file} must not spawn processes`,
        );
        assert.doesNotMatch(
            source,
            /spawnSync|\bexecSync\b|\bspawn\s*\(|shell:\s*true/,
            `${file} must stay shell-free`,
        );
    }
});

test('detectAgent delegates to the Detection Contract and never writes selection state', () => {
    const project = makeProject([registryAgent('fixture-agent')]);
    const registry = require(path.join(SCRIPTS, 'agent-registry.js')).build(project, []);

    const installed = agentContract.detectAgent('fixture-agent', {
        project,
        registry,
        detector: () => '/bin/x',
    });
    assert.equal(installed.detection.contractVersion, 1);
    assert.equal(installed.detection.detectorId, 'executable:fixture-agent');
    assert.equal(installed.status, 'AVAILABLE');
    assert.equal(installed.available, true);

    const absent = agentContract.detectAgent('fixture-agent', {
        project,
        registry,
        detector: () => null,
    });
    assert.equal(absent.status, 'NOT_DETECTED');
    assert.equal(absent.installed, false);

    const configuredRegistry = require(path.join(SCRIPTS, 'agent-registry.js')).build(
        makeProject([registryAgent('fixture-agent', { command: 'fixture-command' })]),
        [],
    );
    const configured = agentContract.detectAgent('fixture-agent', {
        project,
        registry: configuredRegistry,
        detector: () => null,
    });
    assert.equal(configured.status, 'COMMAND_CONFIGURED');
    assert.equal(configured.detection.source, 'configuration');

    assert.equal(fs.existsSync(path.join(project, '.faif')), false);
});

// ------------------------------------------------------------------ CLI surface

test('detection CLI emits a normalized report and exits deterministically', () => {
    const project = makeProject([registryAgent('primary')]);
    const r = spawnSync(node, [path.join(SCRIPTS, 'agent-detection.js'), `--project=${project}`], {
        cwd: ROOT,
        encoding: 'utf8',
        env: childEnv(),
    });
    assert.equal(r.status, 2, r.stderr + r.stdout);
    const report = JSON.parse(r.stdout);
    assert.equal(report.detectionContractVersion, 1);
    assert.equal(report.agents.length, 1);
    assert.equal(report.agents[0].contractVersion, 1);
    assert.equal(report.agents[0].agentId, 'primary');
    assert.equal(report.agents[0].status, 'NOT_INSTALLED');
    assert.equal(report.agents[0].available, false);

    const filtered = spawnSync(
        node,
        [path.join(SCRIPTS, 'agent-detection.js'), `--project=${project}`, '--agent=unknown-agent'],
        { cwd: ROOT, encoding: 'utf8', env: childEnv() },
    );
    assert.equal(filtered.status, 2);
    assert.equal(JSON.parse(filtered.stdout).agents.length, 0);
});

test('readiness CLI reports a DRY_RUN BLOCKED result and never invokes the agent', () => {
    const project = makeProject([registryAgent('primary')]);
    const r = spawnSync(
        node,
        [path.join(SCRIPTS, 'agent-readiness-contract.js'), `--project=${project}`],
        {
            cwd: ROOT,
            encoding: 'utf8',
            env: childEnv(),
        },
    );
    assert.equal(r.status, 2, r.stderr + r.stdout);
    const report = JSON.parse(r.stdout);
    assert.equal(report.contractVersion, 1);
    assert.equal(report.mode, 'DRY_RUN');
    assert.equal(report.invokesAgent, false);
    assert.equal(report.status, 'BLOCKED');
    assert.equal(report.ready, false);
    assert.equal(report.effects.mutatesSelection, false);
    assert.equal(report.effects.fallbackAttempted, false);
    assert.equal(report.agentId, 'primary');
    assert.equal(report.readinessId, 'agent-readiness');
    const codes = report.blockers.map((entry) => entry.code);
    assert.ok(codes.includes('AGENT_NOT_INSTALLED'));
    assert.ok(codes.includes('COMMAND_NOT_CONFIGURED'));
    assert.equal(fs.existsSync(path.join(project, '.faif')), false);
});

test('legacy preflight delegates executable lookup to the Detection Contract', () => {
    const project = makeProject();
    const r = spawnSync(node, [path.join(SCRIPTS, 'agent-preflight.js')], {
        cwd: ROOT,
        encoding: 'utf8',
        env: childEnv(),
    });
    assert.equal(r.status, 2, r.stderr + r.stdout);
    const report = JSON.parse(r.stdout);
    assert.equal(report.schemaVersion, 1);
    assert.equal(report.configuredHostCommand, false);
    assert.equal(report.hostCommand, null);
    assert.deepEqual(
        report.candidates.map((entry) => entry.id),
        ['codex', 'claude', 'cline', 'cursor-agent', 'gemini', 'copilot'],
    );
    assert.ok(
        report.candidates.every((entry) => entry.available === false && entry.command === null),
    );

    const preflight = require(path.join(SCRIPTS, 'agent-preflight.js'));
    assert.equal(preflight.executable('node'), true);
    assert.equal(preflight.executable('definitely-missing-preflight-agent'), false);
    assert.equal(preflight.names.length, 6);
    assert.ok(
        preflight.names.includes('copilot'),
        'preflight must be able to report Copilot as available',
    );
});

test('real-agent readiness is scoped to an explicitly requested agent and honours handoff mode', () => {
    const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-readiness-bin-'));
    const executable = path.join(bin, 'faif-fixture-agent');
    fs.writeFileSync(executable, '#!/bin/sh\nexit 0\n');
    if (process.platform !== 'win32') fs.chmodSync(executable, 0o755);
    const project = makeProject([
        registryAgent('handoff-agent', {
            overrides: {
                execution: { adapterId: 'cline' },
                detection: { detectorId: 'executable:faif-fixture-agent' },
                readinessId: 'cline-readiness',
            },
        }),
    ]);
    activeState.writeActiveAgent(project, 'handoff-agent');
    const r = spawnSync(
        node,
        [
            path.join(SCRIPTS, 'agent-readiness.js'),
            `--project=${project}`,
            '--agent',
            'handoff-agent',
        ],
        {
            cwd: ROOT,
            encoding: 'utf8',
            env: childEnv({ PATH: bin, Path: bin }),
        },
    );
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const report = JSON.parse(r.stdout);
    assert.equal(report.schemaVersion, 1);
    assert.equal(report.mode, 'DRY_RUN');
    assert.equal(report.invokesAgent, false);
    assert.equal(report.status, 'READY');
    assert.equal(report.requestedAgent, 'handoff-agent');
    assert.equal(report.hostCommandConfigured, false);
    assert.equal(report.hostCommandRequired, false);
    assert.equal(report.agent.executionMode, 'handoff');
    assert.equal(report.agent.commandRequired, false);
    assert.deepEqual(report.agentReadiness, {
        readinessId: 'cline-readiness',
        status: 'READY',
        ready: true,
    });
    const hostCommand = report.checks.find((entry) => entry.id === 'host-command');
    assert.equal(hostCommand.status, 'PASS');
    assert.equal(hostCommand.detail.required, false);
    assert.deepEqual(report.blockingChecks, []);
    // Readiness never writes: the selection snapshot survives the run unchanged.
    assert.equal(activeState.readActiveAgent(project), 'handoff-agent');
});

test('real-agent readiness never substitutes another agent for an unknown requested agent', () => {
    const project = makeProject([registryAgent('primary')]);
    const r = spawnSync(
        node,
        [path.join(SCRIPTS, 'agent-readiness.js'), `--project=${project}`, '--agent=ghost'],
        {
            cwd: ROOT,
            encoding: 'utf8',
            env: childEnv(),
        },
    );
    assert.equal(r.status, 2, r.stderr + r.stdout);
    const report = JSON.parse(r.stdout);
    assert.equal(report.status, 'BLOCKED');
    assert.equal(report.requestedAgent, 'ghost');
    assert.equal(report.hostCommandRequired, true);
    assert.equal(report.agentReadiness, null);
    assert.equal(report.agent.registered, false);
    assert.ok(report.blockingChecks.includes('agent-requested'));
    const requested = report.checks.find((entry) => entry.id === 'agent-requested');
    assert.equal(requested.code, 'AGENT_UNKNOWN');
    assert.deepEqual(requested.detail, {
        requested: 'ghost',
        registered: false,
        source: 'config/agent-registry-v1.json',
    });
});

test('readiness contract CLI errors deterministically for an unknown explicit agent', () => {
    const project = makeProject([
        registryAgent('primary'),
        registryAgent('secondary', { overrides: { readinessId: 'agent-readiness' } }),
    ]);
    const unknown = spawnSync(
        node,
        [
            path.join(SCRIPTS, 'agent-readiness-contract.js'),
            `--project=${project}`,
            '--agent=ghost',
        ],
        {
            cwd: ROOT,
            encoding: 'utf8',
            env: childEnv(),
        },
    );
    assert.equal(unknown.status, 2, unknown.stderr + unknown.stdout);
    const report = JSON.parse(unknown.stdout);
    assert.equal(report.contractVersion, 1);
    assert.equal(report.mode, 'DRY_RUN');
    assert.equal(report.invokesAgent, false);
    assert.equal(report.status, 'ERROR');
    assert.equal(report.ready, false);
    assert.equal(report.agentId, 'ghost');
    assert.equal(report.readinessId, null);
    assert.equal(report.error.code, 'AGENT_UNKNOWN');
    assert.equal(report.blockers[0].code, 'AGENT_UNKNOWN');
    assert.deepEqual(report.effects, {
        mutatesSelection: false,
        fallbackAttempted: false,
        installsAgent: false,
        writesConfiguration: false,
    });
    assert.equal(fs.existsSync(path.join(project, '.faif')), false);

    // A registered explicit agent is still assessed under its own id.
    const known = spawnSync(
        node,
        [
            path.join(SCRIPTS, 'agent-readiness-contract.js'),
            `--project=${project}`,
            '--agent=secondary',
        ],
        {
            cwd: ROOT,
            encoding: 'utf8',
            env: childEnv(),
        },
    );
    const knownReport = JSON.parse(known.stdout);
    assert.equal(knownReport.agentId, 'secondary');
    assert.equal(
        knownReport.blockers.some((entry) => entry.code === 'AGENT_NOT_REGISTERED'),
        false,
    );
});
