#!/usr/bin/env node
// Agent Adapter Contract v1 — the provider-neutral execution boundary.
//
// FAIF core talks to a coding agent only through this contract. A provider adapter
// owns how one agent CLI becomes a process invocation; the contract owns the input
// shape, the normalized result, error classification and adapter resolution.
//
// Namespaces (do not merge them): scripts/agent-contract.js describes an agent
// (identity, capabilities, references); this module describes how to execute one.
// Both use numeric version 1, but they are separate contracts with separate
// constants.
//
// Security model:
//   - execution is shell-free: invocations go through secure-command.tokenize and
//     spawnSync without a shell; a shell-based process policy is not legal and
//     validateAdapter rejects it (ADAPTER_PROCESS_POLICY_UNSAFE);
//   - placeholder substitution is single-pass, so task text that itself contains
//     "{project}" cannot expand into a different argument;
//   - adapters never receive credentials: tokens are not stored in an adapter or
//     descriptor, and normalized results never echo the environment;
//   - cancellation in v1 is pre-execution only; adapters declare
//     capabilities.cancellation=false when they cannot interrupt a running process.

const fs = require('fs');
const path = require('path');
const { spawnSync: nodeSpawnSync } = require('child_process');
const { tokenize } = require('./secure-command');

const ADAPTER_CONTRACT_VERSION = 1;
const SUPPORTED_ADAPTER_CONTRACT_VERSIONS = Object.freeze([ADAPTER_CONTRACT_VERSION]);

const EXECUTION_MODES = Object.freeze(['process', 'handoff']);
const REQUESTED_EXECUTION_MODES = Object.freeze(['auto', 'process', 'handoff']);
const PROCESS_POLICIES = Object.freeze(['shell-free']);
const RESULT_STATUSES = Object.freeze([
    'PASS',
    'FAIL',
    'TIMEOUT',
    'CANCELLED',
    'HANDOFF',
    'UNAVAILABLE',
]);
const SUCCESS_STATUSES = Object.freeze(['PASS', 'HANDOFF']);
const ERROR_CLASSES = Object.freeze([
    'NOT_INSTALLED',
    'NOT_AVAILABLE',
    'AUTHENTICATION',
    'CONFIGURATION',
    'INVALID_ARGUMENT',
    'TIMEOUT',
    'CANCELLED',
    'PROCESS_FAILURE',
    'PROVIDER_FAILURE',
    'UNKNOWN',
]);

const DEFAULT_OUTPUT_TAIL = 12000;
const DEFAULT_TIMEOUT_MS = 30 * 60 * 1000;
const DEFAULT_MAX_BUFFER = 16 * 1024 * 1024;

// Provider refusals that are authentication/policy problems, not task failures.
// The default classifier is provider-neutral; an adapter may override classification.
const AUTHENTICATION_SIGNALS = Object.freeze([
    /access denied by policy/i,
    /policy setting(s)? may be preventing access/i,
    /not logged in/i,
    /authentication (failed|required|error)/i,
    /\bunauthorized\b/i,
    /\b401\b/,
]);

function adapterContractError(code, message) {
    const error = new Error(`${code}: ${message}`);
    error.code = code;
    return error;
}

function supportedAdapterContractVersion(version) {
    return SUPPORTED_ADAPTER_CONTRACT_VERSIONS.includes(version);
}

// ------------------------------------------------------- command construction

// Single-pass substitution: values are never re-scanned, so agent-supplied or
// task-supplied text cannot expand another placeholder.
function renderTemplate(template, values = {}) {
    const task = typeof values.task === 'string' ? values.task : '';
    const project = typeof values.project === 'string' ? values.project : '';
    const handoff = typeof values.handoff === 'string' ? values.handoff : '';
    const table = { task, project, handoff };
    return String(template).replace(/\{(task|project|handoff)\}/g, (match, key) => table[key]);
}

// Shell-free invocation: tokenize rejects shell metacharacters before spawn.
function buildInvocation(template, values = {}) {
    const rendered = renderTemplate(template, values);
    const [file, ...args] = tokenize(rendered);
    return { rendered, file, args };
}
// ------------------------------------------------------------ input validation

function validateExecutionInput(input) {
    const problems = [];
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return {
            adapterContractVersion: ADAPTER_CONTRACT_VERSION,
            status: 'FAIL',
            problems: ['INPUT_NOT_AN_OBJECT'],
        };
    }
    if (typeof input.agentId !== 'string' || !input.agentId.trim())
        problems.push('AGENT_ID_REQUIRED');
    if (typeof input.project !== 'string' || !input.project.trim())
        problems.push('PROJECT_REQUIRED');
    if (typeof input.task !== 'string') problems.push('TASK_REQUIRED');
    if (input.handoff !== undefined && typeof input.handoff !== 'string')
        problems.push('HANDOFF_MUST_BE_A_STRING');
    if (input.cwd !== undefined && (typeof input.cwd !== 'string' || !input.cwd.trim()))
        problems.push('CWD_MUST_BE_A_NON_EMPTY_STRING');
    if (input.command !== undefined && (typeof input.command !== 'string' || !input.command.trim()))
        problems.push('COMMAND_MUST_BE_A_NON_EMPTY_STRING');
    if (
        input.executionMode !== undefined &&
        !REQUESTED_EXECUTION_MODES.includes(input.executionMode)
    )
        problems.push('EXECUTION_MODE_INVALID');
    if (
        input.timeoutMs !== undefined &&
        (!Number.isFinite(input.timeoutMs) || input.timeoutMs <= 0)
    )
        problems.push('TIMEOUT_MS_MUST_BE_POSITIVE');
    if (input.environment !== undefined) {
        if (
            !input.environment ||
            typeof input.environment !== 'object' ||
            Array.isArray(input.environment)
        )
            problems.push('ENVIRONMENT_MUST_BE_AN_OBJECT');
        else
            for (const [key, value] of Object.entries(input.environment)) {
                if (typeof value !== 'string')
                    problems.push(`ENVIRONMENT_${key.toUpperCase()}_MUST_BE_A_STRING`);
            }
    }
    if (input.cancellation !== undefined) {
        const cancellation = input.cancellation;
        if (
            !cancellation ||
            typeof cancellation !== 'object' ||
            typeof cancellation.requested !== 'boolean'
        )
            problems.push('CANCELLATION_MUST_DECLARE_REQUESTED_BOOLEAN');
        else if (cancellation.reason !== undefined && typeof cancellation.reason !== 'string')
            problems.push('CANCELLATION_REASON_MUST_BE_A_STRING');
    }
    return {
        adapterContractVersion: ADAPTER_CONTRACT_VERSION,
        status: problems.length ? 'FAIL' : 'PASS',
        problems,
    };
}

// ----------------------------------------------------------- adapter validation

const ADAPTER_METHODS = Object.freeze(['buildCommand', 'buildEnvironment', 'execute']);

function validateAdapter(adapter) {
    if (!adapter || typeof adapter !== 'object') {
        return {
            adapterContractVersion: ADAPTER_CONTRACT_VERSION,
            adapterId: null,
            status: 'FAIL',
            problems: ['ADAPTER_NOT_AN_OBJECT'],
        };
    }
    const problems = [];
    if (!supportedAdapterContractVersion(adapter.contractVersion))
        problems.push('UNSUPPORTED_ADAPTER_CONTRACT_VERSION');
    if (typeof adapter.adapterId !== 'string' || !adapter.adapterId.trim())
        problems.push('ADAPTER_ID_REQUIRED');
    if (typeof adapter.agentId !== 'string' || !adapter.agentId.trim())
        problems.push('ADAPTER_AGENT_ID_REQUIRED');
    if (!EXECUTION_MODES.includes(adapter.executionMode))
        problems.push('ADAPTER_EXECUTION_MODE_INVALID');
    if (!PROCESS_POLICIES.includes(adapter.processPolicy))
        problems.push('ADAPTER_PROCESS_POLICY_UNSAFE');
    const capabilities = adapter.capabilities;
    if (!capabilities || typeof capabilities !== 'object')
        problems.push('ADAPTER_CAPABILITIES_REQUIRED');
    else {
        if (!Array.isArray(capabilities.executionModes) || !capabilities.executionModes.length)
            problems.push('ADAPTER_CAPABILITY_EXECUTION_MODES_REQUIRED');
        else
            for (const mode of capabilities.executionModes) {
                if (!EXECUTION_MODES.includes(mode))
                    problems.push(`ADAPTER_CAPABILITY_MODE_UNKNOWN:${mode}`);
            }
        if (typeof capabilities.cancellation !== 'boolean')
            problems.push('ADAPTER_CAPABILITY_CANCELLATION_REQUIRED');
        if (typeof capabilities.timeout !== 'boolean')
            problems.push('ADAPTER_CAPABILITY_TIMEOUT_REQUIRED');
        if (
            EXECUTION_MODES.includes(adapter.executionMode) &&
            Array.isArray(capabilities.executionModes) &&
            !capabilities.executionModes.includes(adapter.executionMode)
        ) {
            problems.push('ADAPTER_EXECUTION_MODE_NOT_DECLARED');
        }
    }
    for (const method of ADAPTER_METHODS) {
        if (typeof adapter[method] !== 'function')
            problems.push(`ADAPTER_METHOD_${method.toUpperCase()}_REQUIRED`);
    }
    if (adapter.classifyError !== undefined && typeof adapter.classifyError !== 'function')
        problems.push('ADAPTER_CLASSIFY_ERROR_MUST_BE_A_FUNCTION');
    if (adapter.detect !== undefined && typeof adapter.detect !== 'function')
        problems.push('ADAPTER_DETECT_MUST_BE_A_FUNCTION');
    return {
        adapterContractVersion: ADAPTER_CONTRACT_VERSION,
        adapterId: adapter.adapterId || null,
        status: problems.length ? 'FAIL' : 'PASS',
        problems,
    };
}
// ------------------------------------------------------------ result normalization

function normalizeOutput(value, limit = DEFAULT_OUTPUT_TAIL) {
    if (typeof value !== 'string') return '';
    const bound = Number.isFinite(limit) && limit > 0 ? limit : DEFAULT_OUTPUT_TAIL;
    return value.slice(-bound);
}

function normalizeExit(raw = {}) {
    const status = raw.exitCode !== undefined ? raw.exitCode : raw.status;
    const spawnError = raw.error && typeof raw.error === 'object' ? raw.error : null;
    return {
        exitCode: Number.isInteger(status) ? status : null,
        signal: typeof raw.signal === 'string' && raw.signal ? raw.signal : null,
        timedOut: raw.timedOut === true || Boolean(spawnError && spawnError.code === 'ETIMEDOUT'),
        spawnError,
    };
}

function deriveStatus(facts = {}) {
    if (facts.cancelled === true) return 'CANCELLED';
    if (facts.timedOut === true) return 'TIMEOUT';
    if (facts.spawnError) return 'UNAVAILABLE';
    if (facts.handoff === true && facts.executionMode === 'handoff') return 'HANDOFF';
    if (facts.exitCode === 0) return 'PASS';
    return 'FAIL';
}

function classifyProviderFailure(text) {
    for (const pattern of AUTHENTICATION_SIGNALS) {
        if (pattern.test(text)) {
            return {
                errorClass: 'AUTHENTICATION',
                detail: 'the provider reported an authentication or policy refusal',
            };
        }
    }
    return null;
}

function classifyAdapterError(facts = {}) {
    if (facts.cancelled === true)
        return { errorClass: 'CANCELLED', detail: 'cancellation was requested before execution' };
    if (facts.timedOut === true)
        return { errorClass: 'TIMEOUT', detail: 'the bounded execution timeout was exceeded' };
    if (facts.spawnError) {
        const code = facts.spawnError.code || null;
        if (code === 'ENOENT')
            return {
                errorClass: 'NOT_INSTALLED',
                detail: 'the configured executable is not installed on this host',
            };
        if (code === 'EACCES' || code === 'EPERM')
            return {
                errorClass: 'NOT_AVAILABLE',
                detail: 'the configured executable is present but not usable on this host',
            };
        return {
            errorClass: 'PROCESS_FAILURE',
            detail: `the process could not be started (${code || facts.spawnError.message})`,
        };
    }
    if (!Number.isInteger(facts.exitCode))
        return { errorClass: 'PROCESS_FAILURE', detail: 'the process ended without an exit code' };
    if (facts.exitCode !== 0) {
        const provider = classifyProviderFailure(facts.stderr || '');
        if (provider) return provider;
        return {
            errorClass: 'PROVIDER_FAILURE',
            detail: `the agent process exited with code ${facts.exitCode}`,
        };
    }
    return { errorClass: null, detail: null };
}

// Single entry point every adapter result passes through. It stamps the contract
// identity, derives the status when the adapter did not, normalizes exit codes,
// stdout/stderr and error classification, and never echoes the environment.
function normalizeExecutionResult(raw = {}, context = {}) {
    const adapter = context.adapter || {};
    const input = context.input || {};
    const executionMode = EXECUTION_MODES.includes(context.executionMode)
        ? context.executionMode
        : EXECUTION_MODES.includes(raw.executionMode)
          ? raw.executionMode
          : adapter.executionMode || 'process';
    const exit = normalizeExit(raw);
    const facts = {
        executionMode,
        cancelled: raw.cancelled === true,
        timedOut: exit.timedOut,
        exitCode: exit.exitCode,
        spawnError: exit.spawnError,
        handoff: raw.handoff === true || raw.status === 'HANDOFF',
        stderr: typeof raw.stderr === 'string' ? raw.stderr : '',
    };
    const status = RESULT_STATUSES.includes(raw.status) ? raw.status : deriveStatus(facts);
    const success = SUCCESS_STATUSES.includes(status);
    let errorClass = null;
    let errorDetail = null;
    if (!success) {
        if (ERROR_CLASSES.includes(raw.errorClass)) errorClass = raw.errorClass;
        else {
            const override =
                typeof adapter.classifyError === 'function'
                    ? adapter.classifyError({ ...facts, raw, input })
                    : null;
            const overrideClass =
                typeof override === 'string' ? override : override && override.errorClass;
            if (ERROR_CLASSES.includes(overrideClass)) {
                errorClass = overrideClass;
                if (override && typeof override === 'object') errorDetail = override.detail || null;
            } else {
                const classified = classifyAdapterError(facts);
                errorClass = classified.errorClass || 'UNKNOWN';
                errorDetail = classified.detail;
            }
        }
    }
    const durationMs = Number.isFinite(raw.durationMs)
        ? Math.max(0, Math.round(raw.durationMs))
        : Number.isFinite(context.durationMs)
          ? Math.max(0, Math.round(context.durationMs))
          : 0;
    const error = success
        ? null
        : {
              code: raw.error?.code || raw.errorCode || null,
              message:
                  raw.error?.message ||
                  raw.errorMessage ||
                  errorDetail ||
                  `${errorClass} while executing the adapter`,
          };
    return {
        adapterContractVersion: ADAPTER_CONTRACT_VERSION,
        adapterId: raw.adapterId || adapter.adapterId || null,
        agentId: input.agentId || raw.agentId || adapter.agentId || null,
        executionMode,
        status,
        success,
        exitCode: exit.exitCode,
        signal: exit.signal,
        timedOut: facts.timedOut,
        cancelled: facts.cancelled,
        durationMs,
        stdout: normalizeOutput(raw.stdout, context.outputTail),
        stderr: normalizeOutput(raw.stderr, context.outputTail),
        command: typeof raw.command === 'string' ? raw.command : null,
        errorClass,
        error,
    };
}
// ------------------------------------------------------- generic process adapter

// Provider-neutral adapter factory. It owns nothing provider-specific: the host
// supplies the command template, the contract makes it shell-free, bounded,
// cwd-scoped and normalized. Adapters created here never select, fall back,
// install, configure or mutate FAIF state.
function createProcessCommandAdapter(options = {}) {
    if (!options.adapterId || !options.agentId) {
        throw adapterContractError(
            'ADAPTER_DEFINITION_INVALID',
            'adapterId and agentId are required',
        );
    }
    const defaultMode = options.executionMode === 'handoff' ? 'handoff' : 'process';
    const declaredModes = Array.isArray(options.executionModes) ? options.executionModes : [];
    const executionModes = [...new Set([defaultMode, ...declaredModes])].filter((mode) =>
        EXECUTION_MODES.includes(mode),
    );
    const resolveCommand =
        typeof options.command === 'function' ? options.command : (input) => input.command || null;
    const maxBuffer = Number.isFinite(options.maxBuffer) ? options.maxBuffer : DEFAULT_MAX_BUFFER;

    const buildCommand = (input = {}, deps = {}) => {
        const template = resolveCommand(input, deps);
        if (!template) return null;
        const invocation = buildInvocation(template, {
            task: input.task,
            project: input.project,
            handoff: input.handoff,
        });
        return {
            template,
            rendered: invocation.rendered,
            file: invocation.file,
            args: invocation.args,
            cwd: path.resolve(input.cwd || input.project),
        };
    };
    // Environment policy: inherit the host environment, overlay the caller-provided
    // variables. Nothing is written back and nothing is recorded in the result.
    const buildEnvironment = (input = {}, deps = {}) => ({
        ...(deps.env || process.env),
        ...(input.environment || {}),
    });

    const adapter = {
        contractVersion: ADAPTER_CONTRACT_VERSION,
        adapterId: options.adapterId,
        agentId: options.agentId,
        description: options.description || '',
        executionMode: defaultMode,
        processPolicy: 'shell-free',
        cwdPolicy: 'project',
        timeoutPolicy: 'bounded',
        environmentPolicy: 'inherit+input',
        detection: options.detection || null,
        capabilities: {
            executionModes,
            cancellation: options.cancellation === true,
            timeout: true,
            streaming: false,
        },
        buildCommand,
        buildEnvironment,
        execute(input = {}, deps = {}) {
            const mode = EXECUTION_MODES.includes(input.executionMode)
                ? input.executionMode
                : defaultMode;
            const now = typeof deps.now === 'function' ? deps.now : Date.now;
            const started = now();
            if (mode === 'handoff') {
                return {
                    handoff: true,
                    executionMode: 'handoff',
                    exitCode: null,
                    stdout: '',
                    stderr: '',
                    durationMs: 0,
                    command: null,
                };
            }
            const cwd = path.resolve(input.cwd || input.project);
            if (!fs.existsSync(cwd)) {
                return {
                    status: 'UNAVAILABLE',
                    executionMode: 'process',
                    exitCode: null,
                    stdout: '',
                    stderr: '',
                    durationMs: now() - started,
                    errorClass: 'CONFIGURATION',
                    error: {
                        code: 'PROJECT_MISSING',
                        message: `execution cwd does not exist: ${cwd}`,
                    },
                };
            }
            let invocation;
            try {
                invocation = buildCommand(input, deps);
            } catch (cause) {
                return {
                    status: 'UNAVAILABLE',
                    executionMode: 'process',
                    exitCode: null,
                    stdout: '',
                    stderr: '',
                    durationMs: now() - started,
                    errorClass: 'INVALID_ARGUMENT',
                    error: { code: cause.code || 'UNSAFE_COMMAND_SYNTAX', message: cause.message },
                };
            }
            if (!invocation) {
                return {
                    status: 'UNAVAILABLE',
                    executionMode: 'process',
                    exitCode: null,
                    stdout: '',
                    stderr: '',
                    durationMs: now() - started,
                    errorClass: 'CONFIGURATION',
                    error: {
                        code: 'ADAPTER_COMMAND_MISSING',
                        message: 'no host-owned agent command is configured for this adapter',
                    },
                };
            }
            const spawn = typeof deps.spawnSync === 'function' ? deps.spawnSync : nodeSpawnSync;
            const timeoutMs = Number.isFinite(input.timeoutMs)
                ? input.timeoutMs
                : DEFAULT_TIMEOUT_MS;
            const raw = spawn(invocation.file, invocation.args, {
                cwd,
                encoding: 'utf8',
                timeout: timeoutMs,
                maxBuffer,
                env: buildEnvironment(input, deps),
            });
            return {
                executionMode: 'process',
                command: invocation.rendered,
                exitCode: Number.isInteger(raw.status) ? raw.status : null,
                signal: raw.signal || null,
                timedOut: Boolean(raw.error && raw.error.code === 'ETIMEDOUT'),
                stdout: raw.stdout,
                stderr: raw.stderr,
                durationMs: now() - started,
                error: raw.error
                    ? { code: raw.error.code || null, message: raw.error.message }
                    : null,
            };
        },
    };
    if (typeof options.classifyError === 'function') adapter.classifyError = options.classifyError;
    if (typeof options.detect === 'function') adapter.detect = options.detect;
    return adapter;
}
// ------------------------------------------------------------ adapter registry

function createAdapterRegistry(adapters = []) {
    const entries = new Map();
    const registry = {
        adapterContractVersion: ADAPTER_CONTRACT_VERSION,
        register(adapter) {
            const validation = validateAdapter(adapter);
            if (validation.status !== 'PASS') {
                throw adapterContractError(
                    'ADAPTER_INVALID',
                    `adapter ${adapter && adapter.adapterId ? adapter.adapterId : '<unknown>'} failed validation: ${validation.problems.join(', ')}`,
                );
            }
            if (entries.has(adapter.adapterId))
                throw adapterContractError(
                    'ADAPTER_DUPLICATE',
                    `adapter is already registered: ${adapter.adapterId}`,
                );
            entries.set(adapter.adapterId, adapter);
            return adapter;
        },
        get(adapterId) {
            return entries.get(adapterId) || null;
        },
        list() {
            return [...entries.values()].map((adapter) => ({
                adapterId: adapter.adapterId,
                agentId: adapter.agentId,
                executionMode: adapter.executionMode,
                executionModes: [...adapter.capabilities.executionModes],
                processPolicy: adapter.processPolicy,
                cancellation: adapter.capabilities.cancellation,
                timeout: adapter.capabilities.timeout,
            }));
        },
        resolve(adapterId) {
            if (typeof adapterId !== 'string' || !adapterId.trim())
                throw adapterContractError('ADAPTER_ID_MISSING', 'adapterId is required');
            const adapter = entries.get(adapterId);
            if (!adapter)
                throw adapterContractError('ADAPTER_UNKNOWN', `unknown adapter: ${adapterId}`);
            return adapter;
        },
        // descriptor.execution.adapterId → adapter implementation (Agent Contract → Adapter Contract)
        forDescriptor(descriptor) {
            const adapterId =
                descriptor && descriptor.execution ? descriptor.execution.adapterId : null;
            if (typeof adapterId !== 'string' || !adapterId.trim())
                throw adapterContractError(
                    'ADAPTER_ID_MISSING',
                    'descriptor.execution.adapterId is required',
                );
            return registry.resolve(adapterId);
        },
    };
    for (const adapter of adapters) registry.register(adapter);
    return registry;
}

// ------------------------------------------------------------- sanctioned entry

// The only supported way to execute an adapter. It validates the adapter and the
// input, resolves the execution mode, honors a pre-execution cancellation request
// and returns the normalized result. It performs no selection, no fallback, no
// installation, no configuration change, no verification and no runtime lifecycle.
async function executeAdapter(adapter, input = {}, deps = {}) {
    const adapterValidation = validateAdapter(adapter);
    if (adapterValidation.status !== 'PASS') {
        throw adapterContractError(
            'ADAPTER_INVALID',
            `adapter ${adapter && adapter.adapterId ? adapter.adapterId : '<unknown>'} is invalid: ${adapterValidation.problems.join(', ')}`,
        );
    }
    const inputValidation = validateExecutionInput(input);
    if (inputValidation.status !== 'PASS') {
        throw adapterContractError(
            'ADAPTER_INPUT_INVALID',
            `execution input rejected: ${inputValidation.problems.join(', ')}`,
        );
    }
    const requestedMode =
        input.executionMode && input.executionMode !== 'auto'
            ? input.executionMode
            : adapter.executionMode;
    if (!adapter.capabilities.executionModes.includes(requestedMode)) {
        throw adapterContractError(
            'ADAPTER_MODE_UNSUPPORTED',
            `adapter ${adapter.adapterId} does not support executionMode "${requestedMode}"`,
        );
    }
    const effectiveInput = { ...input, executionMode: requestedMode };
    const now = typeof deps.now === 'function' ? deps.now : Date.now;
    const started = now();
    if (effectiveInput.cancellation && effectiveInput.cancellation.requested) {
        return normalizeExecutionResult(
            {
                cancelled: true,
                exitCode: null,
                stdout: '',
                stderr: '',
                durationMs: 0,
                error: {
                    code: 'CANCELLATION_REQUESTED',
                    message:
                        effectiveInput.cancellation.reason ||
                        'cancellation was requested before execution',
                },
            },
            { adapter, input: effectiveInput, executionMode: requestedMode },
        );
    }
    const raw = await adapter.execute(effectiveInput, deps);
    return normalizeExecutionResult(raw, {
        adapter,
        input: effectiveInput,
        executionMode: requestedMode,
        durationMs: now() - started,
    });
}

module.exports = {
    ADAPTER_CONTRACT_VERSION,
    SUPPORTED_ADAPTER_CONTRACT_VERSIONS,
    supportedAdapterContractVersion,
    EXECUTION_MODES,
    REQUESTED_EXECUTION_MODES,
    PROCESS_POLICIES,
    RESULT_STATUSES,
    SUCCESS_STATUSES,
    ERROR_CLASSES,
    DEFAULT_OUTPUT_TAIL,
    DEFAULT_TIMEOUT_MS,
    adapterContractError,
    renderTemplate,
    buildInvocation,
    validateExecutionInput,
    validateAdapter,
    normalizeOutput,
    normalizeExit,
    deriveStatus,
    classifyProviderFailure,
    classifyAdapterError,
    normalizeExecutionResult,
    createProcessCommandAdapter,
    createAdapterRegistry,
    executeAdapter,
};
