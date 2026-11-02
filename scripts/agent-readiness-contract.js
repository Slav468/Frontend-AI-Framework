#!/usr/bin/env node
// Agent Readiness Contract v1 — the provider-neutral boundary that answers one
// question: can this agent be used for this project right now?
//
// Readiness composes the Detection Contract result, the resolved adapter, the
// host-owned command, project configuration status, authentication status and
// policy status. It never invokes the agent (mode DRY_RUN), never selects an agent,
// never performs fallback, never installs anything and never writes selection,
// configuration or project state.
//
// Result contract:
//   status    READY | WARN | NOT_READY | AUTH_REQUIRED | BLOCKED | ERROR
//   ready     true when `blockers` is empty and status is not ERROR
//   blockers  [{ checkId, code, message, source, severity }]  severity: BLOCKER | AUTH_REQUIRED | NOT_READY
//   warnings  [{ checkId, code, message, source, severity: 'WARNING' }]
//
// Status precedence: ERROR > BLOCKED > AUTH_REQUIRED > NOT_READY > WARN > READY.
// `ready` therefore means "no blockers"; WARN is ready-with-warnings, and the
// authoritative signal for consumers that need strictness is `status`.
const path = require('path');

const READINESS_CONTRACT_VERSION = 1;
const SUPPORTED_READINESS_CONTRACT_VERSIONS = Object.freeze([READINESS_CONTRACT_VERSION]);
const READINESS_STATUSES = Object.freeze([
    'READY',
    'WARN',
    'NOT_READY',
    'AUTH_REQUIRED',
    'BLOCKED',
    'ERROR',
]);
const READINESS_MODES = Object.freeze(['DRY_RUN']);
const CHECK_STATUSES = Object.freeze(['PASS', 'WARN', 'FAIL', 'SKIP']);
const SEVERITIES = Object.freeze(['BLOCKER', 'AUTH_REQUIRED', 'NOT_READY', 'WARNING']);
const BLOCKING_SEVERITIES = Object.freeze(['BLOCKER', 'AUTH_REQUIRED', 'NOT_READY']);
const CONFIGURATION_STATUSES = Object.freeze(['configured', 'not-configured', 'unknown']);
const AUTHENTICATION_STATUSES = Object.freeze(['required', 'not-required', 'unknown']);

const NEXT_ACTIONS = Object.freeze({
    READY: 'The selected agent is ready; execution remains a separate, explicit step.',
    WARN: 'Review the readiness warnings before execution.',
    NOT_READY: 'Provide the missing project configuration for this agent.',
    AUTH_REQUIRED: 'Authenticate the agent host before execution.',
    BLOCKED: 'Resolve the blocking readiness codes before execution.',
    ERROR: 'Fix the readiness or detection failure and re-run readiness.',
});

function readinessError(code, message) {
    const error = new Error(`${code}: ${message}`);
    error.code = code;
    return error;
}

function supportedReadinessContractVersion(version) {
    return SUPPORTED_READINESS_CONTRACT_VERSIONS.includes(version);
}

function isNonEmptyString(value) {
    return typeof value === 'string' && value.length > 0;
}

function stringList(value) {
    return [...new Set((Array.isArray(value) ? value : []).filter(isNonEmptyString))];
}

function checkIdCode(id, status) {
    return `${String(id).toUpperCase().replaceAll('-', '_')}_${status}`;
}

// ------------------------------------------------------- normalized check shape

// A provider reports checks; the contract normalizes them. A FAIL is always
// blocking (a detector/provider cannot downgrade a failure to an advisory), a WARN
// is always advisory. Providers may not invent severities outside the contract.
function normalizeCheck(check = {}, providerId = null) {
    const id = isNonEmptyString(check.id) ? check.id : 'unnamed-check';
    const status = CHECK_STATUSES.includes(check.status) ? check.status : 'WARN';
    let severity = SEVERITIES.includes(check.severity)
        ? check.severity
        : status === 'FAIL'
          ? 'BLOCKER'
          : 'WARNING';
    if (status === 'FAIL' && severity === 'WARNING') severity = 'BLOCKER';
    const failed = status === 'FAIL' || status === 'WARN';
    return {
        id,
        status,
        severity: failed ? severity : null,
        code: failed ? (isNonEmptyString(check.code) ? check.code : checkIdCode(id, status)) : null,
        message: failed
            ? isNonEmptyString(check.message)
                ? check.message
                : `readiness check "${id}" reported ${status}`
            : null,
        source: isNonEmptyString(check.source) ? check.source : providerId,
        detail: check.detail === undefined ? null : check.detail,
    };
}

function normalizeBlocker(check = {}) {
    const entry = normalizeCheck({ ...check, status: 'FAIL' }, check.source || null);
    return {
        checkId: entry.id,
        code: entry.code,
        message: entry.message,
        source: entry.source,
        severity: BLOCKING_SEVERITIES.includes(entry.severity) ? entry.severity : 'BLOCKER',
    };
}

function normalizeWarning(check = {}) {
    const entry = normalizeCheck({ ...check, status: 'WARN' }, check.source || null);
    return {
        checkId: entry.id,
        code: entry.code,
        message: entry.message,
        source: entry.source,
        severity: 'WARNING',
    };
}

function deriveReadinessStatus(blockers = [], warnings = []) {
    if (blockers.some((entry) => entry.severity === 'BLOCKER')) return 'BLOCKED';
    if (blockers.some((entry) => entry.severity === 'AUTH_REQUIRED')) return 'AUTH_REQUIRED';
    if (blockers.some((entry) => entry.severity === 'NOT_READY')) return 'NOT_READY';
    if (warnings.length) return 'WARN';
    return 'READY';
}
// --------------------------------------------------------------- provider shape

function validateReadinessProvider(provider) {
    const problems = [];
    if (!provider || typeof provider !== 'object') {
        return {
            contractVersion: READINESS_CONTRACT_VERSION,
            status: 'FAIL',
            problems: ['READINESS_PROVIDER_REQUIRED'],
        };
    }
    if (!supportedReadinessContractVersion(provider.contractVersion))
        problems.push('UNSUPPORTED_READINESS_CONTRACT_VERSION');
    if (!isNonEmptyString(provider.readinessId)) problems.push('READINESS_PROVIDER_ID_REQUIRED');
    if (typeof provider.assess !== 'function') problems.push('READINESS_PROVIDER_ASSESS_REQUIRED');
    return {
        contractVersion: READINESS_CONTRACT_VERSION,
        status: problems.length ? 'FAIL' : 'PASS',
        problems,
    };
}

function createReadinessRegistry(providers = []) {
    const entries = new Map();
    const registry = {
        readinessContractVersion: READINESS_CONTRACT_VERSION,
        register(provider) {
            const validation = validateReadinessProvider(provider);
            if (validation.status !== 'PASS') {
                throw readinessError(
                    'READINESS_PROVIDER_INVALID',
                    `provider ${provider && provider.readinessId ? provider.readinessId : '<unknown>'} failed validation: ${validation.problems.join(', ')}`,
                );
            }
            if (entries.has(provider.readinessId))
                throw readinessError(
                    'READINESS_PROVIDER_DUPLICATE',
                    `provider is already registered: ${provider.readinessId}`,
                );
            entries.set(provider.readinessId, provider);
            return provider;
        },
        get(readinessId) {
            return entries.get(readinessId) || null;
        },
        has(readinessId) {
            return entries.has(readinessId);
        },
        ids() {
            return [...entries.keys()];
        },
        list() {
            return [...entries.values()].map((provider) => ({
                readinessId: provider.readinessId,
                agentId: provider.agentId,
                description: provider.description || '',
                checks: stringList(provider.checks),
            }));
        },
        resolve(readinessId) {
            if (!isNonEmptyString(readinessId))
                throw readinessError('READINESS_ID_MISSING', 'readinessId is required');
            const provider = entries.get(readinessId);
            if (!provider)
                throw readinessError(
                    'READINESS_PROVIDER_UNKNOWN',
                    `unknown readiness provider: ${readinessId}`,
                );
            return provider;
        },
        // descriptor.health.readinessId → readiness provider implementation
        forDescriptor(descriptor) {
            const readinessId =
                descriptor && descriptor.health ? descriptor.health.readinessId : null;
            if (!isNonEmptyString(readinessId))
                throw readinessError(
                    'READINESS_ID_REQUIRED',
                    'descriptor.health.readinessId is required',
                );
            return registry.resolve(readinessId);
        },
    };
    for (const provider of providers) registry.register(provider);
    return registry;
}
// ------------------------------------------------------------------- context

// Read-only selection snapshot. Readiness reports the active agent; it never sets,
// clears or migrates it, and a different agent is never substituted for it.
function readSelection(project, options) {
    if (options.selectedAgent !== undefined) {
        const selectedAgent = isNonEmptyString(options.selectedAgent)
            ? options.selectedAgent
            : null;
        return {
            selectedAgent,
            explicit: Boolean(selectedAgent),
            source: 'explicit-input',
            problem: null,
        };
    }
    try {
        const selectedAgent = require('./active-agent').readActiveAgent(project);
        return {
            selectedAgent: isNonEmptyString(selectedAgent) ? selectedAgent : null,
            explicit: Boolean(selectedAgent),
            source: 'project-state',
            problem: null,
        };
    } catch (error) {
        return {
            selectedAgent: null,
            explicit: false,
            source: 'project-state',
            problem: {
                code: error.code || 'AGENT_SELECTION_STATE_INVALID',
                message: error.message,
            },
        };
    }
}

// Host-owned command resolution: explicit input, then the generic host variable,
// then the provider-specific variable, then the registry entry. FAIF never invents
// provider flags and never writes a command anywhere.
function resolveCommand({ descriptor, agent, options, env }) {
    if (isNonEmptyString(options.command)) return { command: options.command, source: 'input' };
    if (isNonEmptyString(env.FAIF_HOST_AGENT_COMMAND))
        return {
            command: env.FAIF_HOST_AGENT_COMMAND,
            source: 'environment:FAIF_HOST_AGENT_COMMAND',
        };
    const agentId = descriptor.identity ? descriptor.identity.id : null;
    const variable = agentId ? `FAIF_${agentId.toUpperCase().replaceAll('-', '_')}_COMMAND` : null;
    if (variable && isNonEmptyString(env[variable]))
        return { command: env[variable], source: `environment:${variable}` };
    if (agent && isNonEmptyString(agent.command))
        return { command: agent.command, source: 'registry:agent.command' };
    return { command: null, source: null };
}

function resolveDetection({ descriptor, options, deps, project, command }) {
    if (options.detection && typeof options.detection === 'object') return options.detection;
    const detection = require('./agent-detection');
    try {
        return detection.detectDescriptor(descriptor, {
            project,
            commandConfigured: Boolean(command.command),
            command: command.command,
            deps,
        });
    } catch (error) {
        // A detector failure is a readiness ERROR, not a crash: readiness is a
        // diagnostic boundary and always returns a normalized result.
        return detection.normalizeDetectionResult(
            {
                installed: false,
                available: false,
                error: { code: error.code || 'DETECTION_ERROR', message: error.message },
            },
            {
                agentId: descriptor.identity ? descriptor.identity.id : null,
                detectorId: descriptor.detection ? descriptor.detection.detectorId : null,
            },
        );
    }
}
function resolveAdapter({ descriptor, options }) {
    if (options.adapter && typeof options.adapter === 'object')
        return { adapter: options.adapter, problem: null };
    try {
        const adapter = require('./agent-adapter-registry')
            .createRegistry()
            .resolve(descriptor.execution ? descriptor.execution.adapterId : null);
        return { adapter, problem: null };
    } catch (error) {
        return {
            adapter: null,
            problem: { code: error.code || 'ADAPTER_UNKNOWN', message: error.message },
        };
    }
}

// Project configuration status. `null` means "no project configuration is declared
// for this agent" and the check is skipped; FAIF never invents a configuration
// source and never writes one.
function resolveConfiguration({ descriptor, options, project }) {
    if (options.configuration && typeof options.configuration === 'object')
        return options.configuration;
    const projectConfigId = descriptor.configuration
        ? descriptor.configuration.projectConfigId
        : null;
    if (!isNonEmptyString(projectConfigId)) return null;
    // options.configurationProbe stays the sanctioned override point (tests and
    // hosts may still inject their own probe). When none is given, fall back to
    // the Configuration Layer's own probe rather than reporting "unknown" forever
    // — it is agent-agnostic and only ever reports what actually exists on disk.
    const probe =
        typeof options.configurationProbe === 'function'
            ? options.configurationProbe
            : require('./agent-config-probe').defaultConfigurationProbe;
    const source =
        typeof options.configurationProbe === 'function'
            ? 'configuration-probe'
            : 'config-resolver';
    const probed = probe(projectConfigId, { descriptor, project });
    return {
        projectConfigId,
        status: CONFIGURATION_STATUSES.includes(probed) ? probed : 'unknown',
        source: `${source}:${projectConfigId}`,
    };
}

// Authentication is only ever a declared or host-reported status. Readiness never
// probes credentials, never spawns a login and never stores a token.
function resolveAuthentication({ descriptor, options, detection }) {
    if (options.authentication && typeof options.authentication === 'object') {
        const status = AUTHENTICATION_STATUSES.includes(options.authentication.status)
            ? options.authentication.status
            : 'unknown';
        return { status, source: options.authentication.source || 'input' };
    }
    const declared = descriptor.health ? descriptor.health.authentication : null;
    if (isNonEmptyString(declared)) {
        return {
            status: AUTHENTICATION_STATUSES.includes(declared) ? declared : 'unknown',
            source: 'descriptor.health.authentication',
        };
    }
    const reported = detection && detection.details ? detection.details.authentication : null;
    if (isNonEmptyString(reported)) {
        return {
            status: AUTHENTICATION_STATUSES.includes(reported) ? reported : 'unknown',
            source: `detection:${detection.detectorId}`,
        };
    }
    return { status: 'unknown', source: 'undetermined' };
}

// Policy comes from the host (explicit input) or from the project registry policy
// (`agent-registry.canUse`). A denied policy blocks readiness; it never changes the
// selection and never triggers a fallback.
function resolvePolicy({ options, agent, registry }) {
    if (options.policy && typeof options.policy === 'object') return options.policy;
    if (!agent || !registry) return null;
    const allowed = require('./agent-registry').canUse(
        agent,
        registry.fallbackPolicy || {},
        agent.health || { status: 'unknown' },
    );
    return {
        allowed,
        code: allowed ? null : 'AGENT_POLICY_BLOCKED',
        reason: allowed
            ? null
            : `the project policy does not allow agent ${agent.id} in health state ${agent.health ? agent.health.status : 'unknown'}`,
        source: 'agent-registry:canUse',
    };
}
// ------------------------------------------------------------- sanctioned entry

// The only supported way to assess readiness. It resolves the provider through the
// registry, builds the read-only context (selection, detection, adapter, command,
// configuration, authentication, policy) and returns the contract result. It never
// invokes the agent, never selects, never falls back, never installs and never
// writes project state.
function assess(descriptor, options = {}) {
    const deps = options.deps || {};
    const env = deps.env || process.env;
    const now = typeof deps.now === 'function' ? deps.now : Date.now;
    const startedAt = now();
    const project = path.resolve(options.project || process.cwd());
    const agentId =
        descriptor && descriptor.identity ? descriptor.identity.id : options.agentId || null;
    const readinessId = descriptor && descriptor.health ? descriptor.health.readinessId : null;
    if (!isNonEmptyString(readinessId))
        throw readinessError('READINESS_ID_REQUIRED', 'descriptor.health.readinessId is required');
    const registry =
        options.readinessRegistry || require('./agent-readiness-registry').createRegistry();
    const provider = registry.forDescriptor(descriptor);
    const validation = validateReadinessProvider(provider);
    if (validation.status !== 'PASS')
        throw readinessError(
            'READINESS_PROVIDER_INVALID',
            `provider ${readinessId} failed validation: ${validation.problems.join(', ')}`,
        );
    const agent = options.agent && typeof options.agent === 'object' ? options.agent : null;
    const selection = readSelection(project, options);
    const command = resolveCommand({ descriptor, agent, options, env });
    const detection = resolveDetection({ descriptor, options, deps, project, command });
    const resolvedAdapter = resolveAdapter({ descriptor, options });
    const adapter = resolvedAdapter.adapter;
    const executionMode = isNonEmptyString(options.executionMode)
        ? options.executionMode
        : adapter
          ? adapter.executionMode
          : null;
    const context = {
        descriptor,
        agentId,
        readinessId,
        project,
        agent,
        registry: options.agentRegistry || null,
        selection,
        selectedAgent: selection.selectedAgent,
        detection,
        adapter,
        adapterProblem: resolvedAdapter.problem,
        executionMode,
        command,
        configuration: resolveConfiguration({ descriptor, options, project }),
        authentication: resolveAuthentication({ descriptor, options, detection }),
        policy: resolvePolicy({ options, agent, registry: options.agentRegistry || null }),
        environment:
            options.environment && typeof options.environment === 'object'
                ? options.environment
                : null,
        budget:
            options.budget && Number.isFinite(options.budget.maxDurationMs)
                ? { maxDurationMs: options.budget.maxDurationMs }
                : null,
        deps,
    };
    let assessment = {};
    let providerError = null;
    try {
        assessment = provider.assess(context) || {};
    } catch (error) {
        providerError = {
            code: error.code || 'READINESS_PROVIDER_FAILURE',
            message: error.message,
        };
    }
    const checks = (Array.isArray(assessment.checks) ? assessment.checks : []).map((check) =>
        normalizeCheck(check, readinessId),
    );
    if (providerError) {
        checks.push(
            normalizeCheck(
                {
                    id: 'readiness-provider',
                    status: 'FAIL',
                    code: providerError.code,
                    message: providerError.message,
                    source: readinessId,
                },
                readinessId,
            ),
        );
    }
    if (context.budget) {
        const exceeded = now() - startedAt > context.budget.maxDurationMs;
        checks.push(
            normalizeCheck(
                {
                    id: 'readiness-budget',
                    status: exceeded ? 'WARN' : 'PASS',
                    code: exceeded ? 'READINESS_BUDGET_EXCEEDED' : null,
                    message: exceeded
                        ? `readiness took longer than ${context.budget.maxDurationMs}ms`
                        : null,
                    source: readinessId,
                    detail: { maxDurationMs: context.budget.maxDurationMs },
                },
                readinessId,
            ),
        );
    } else {
        checks.push(
            normalizeCheck(
                {
                    id: 'readiness-budget',
                    status: 'SKIP',
                    detail: { reason: 'no readiness budget was provided' },
                },
                readinessId,
            ),
        );
    }
    const blockers = checks
        .filter((check) => check.status === 'FAIL')
        .map((check) => normalizeBlocker(check));
    const warnings = checks
        .filter((check) => check.status === 'WARN')
        .map((check) => normalizeWarning(check));
    const errored = Boolean(providerError) || detection.status === 'ERROR';
    const status = errored ? 'ERROR' : deriveReadinessStatus(blockers, warnings);
    return {
        contractVersion: READINESS_CONTRACT_VERSION,
        mode: READINESS_MODES[0],
        invokesAgent: false,
        agentId,
        readinessId,
        status,
        ready: !errored && blockers.length === 0,
        project,
        selection: {
            selectedAgent: selection.selectedAgent,
            explicit: selection.explicit,
            source: selection.source,
            matches: selection.selectedAgent === agentId,
            problem: selection.problem,
        },
        detection,
        adapterId: adapter ? adapter.adapterId : null,
        executionMode,
        checks,
        blockers,
        warnings,
        effects: {
            mutatesSelection: false,
            fallbackAttempted: false,
            installsAgent: false,
            writesConfiguration: false,
        },
        nextAction: NEXT_ACTIONS[status] || NEXT_ACTIONS.ERROR,
        durationMs: Math.max(0, now() - startedAt),
    };
}
module.exports = {
    READINESS_CONTRACT_VERSION,
    SUPPORTED_READINESS_CONTRACT_VERSIONS,
    READINESS_STATUSES,
    READINESS_MODES,
    CHECK_STATUSES,
    SEVERITIES,
    BLOCKING_SEVERITIES,
    CONFIGURATION_STATUSES,
    AUTHENTICATION_STATUSES,
    NEXT_ACTIONS,
    readinessError,
    supportedReadinessContractVersion,
    normalizeCheck,
    normalizeBlocker,
    normalizeWarning,
    deriveReadinessStatus,
    validateReadinessProvider,
    createReadinessRegistry,
    assess,
};

if (require.main === module) {
    const agentContract = require('./agent-contract');
    const agentRegistry = require('./agent-registry');
    const projectArg = process.argv.find((argument) => argument.startsWith('--project='));
    const agentArg = process.argv.find((argument) => argument.startsWith('--agent='));
    const modeArg = process.argv.find((argument) => argument.startsWith('--execution-mode='));
    const project = projectArg
        ? path.resolve(projectArg.slice('--project='.length))
        : process.cwd();
    const requested = agentArg ? agentArg.slice('--agent='.length) : null;
    const executionMode = modeArg ? modeArg.slice('--execution-mode='.length) : null;
    const registry = agentRegistry.build(project, []);
    const descriptors = agentContract.projectRegistry(registry).agents;
    const selectedAgent = require('./active-agent').readActiveAgent(project);
    // An explicit agent id is never replaced by another agent: a requested agent
    // that is not registered in this project is a deterministic AGENT_UNKNOWN
    // error, not a silent fallback to the selected or first descriptor.
    const explicit = requested
        ? descriptors.find((entry) => entry.identity.id === requested) || null
        : null;
    const descriptor =
        explicit ||
        (requested
            ? null
            : descriptors.find((entry) => entry.identity.id === selectedAgent) ||
              descriptors[0] ||
              null);
    if (requested && !explicit) {
        console.log(
            JSON.stringify(
                {
                    contractVersion: READINESS_CONTRACT_VERSION,
                    mode: READINESS_MODES[0],
                    invokesAgent: false,
                    agentId: requested,
                    readinessId: null,
                    status: 'ERROR',
                    ready: false,
                    project,
                    error: { code: 'AGENT_UNKNOWN', message: `unknown agent: ${requested}` },
                    checks: [],
                    blockers: [
                        {
                            checkId: 'agent-registered',
                            code: 'AGENT_UNKNOWN',
                            message: `agent ${requested} is not registered in the project agent registry`,
                            source: 'agent-registry',
                            severity: 'BLOCKER',
                        },
                    ],
                    warnings: [],
                    effects: {
                        mutatesSelection: false,
                        fallbackAttempted: false,
                        installsAgent: false,
                        writesConfiguration: false,
                    },
                    nextAction: `Register agent ${requested} in the project agent registry (config/agent-registry-v1.json) or pass a registered agent id.`,
                    durationMs: 0,
                },
                null,
                2,
            ),
        );
        process.exitCode = 2;
    } else if (!descriptor) {
        console.error('no agent descriptor available for this project');
        process.exitCode = 1;
    } else {
        const agent = registry.agents.find((entry) => entry.id === descriptor.identity.id) || null;
        const report = assess(descriptor, {
            project,
            agent,
            agentRegistry: registry,
            selectedAgent,
            executionMode,
        });
        console.log(JSON.stringify(report, null, 2));
        process.exitCode = report.status === 'READY' || report.status === 'WARN' ? 0 : 2;
    }
}
