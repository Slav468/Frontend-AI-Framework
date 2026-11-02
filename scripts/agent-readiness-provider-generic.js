#!/usr/bin/env node
// Generic readiness provider — provider-neutral checks shared by every agent:
// registration, enabled state, project, detection, selection (read-only), adapter,
// execution mode, host-owned command, placeholders, configuration, authentication
// and policy.
//
// Nothing in this module knows a provider name, a provider path or a provider flag.
// Agent-specific providers extend it with additional checks.
const fs = require('fs');
const { tokenize } = require('./secure-command');
const contract = require('./agent-readiness-contract');

const PLACEHOLDERS = Object.freeze(['{task}', '{project}', '{handoff}']);
const BASE_CHECK_IDS = Object.freeze([
    'agent-registered',
    'agent-enabled',
    'project',
    'detection',
    'selection',
    'adapter',
    'execution-mode',
    'invocation',
    'command-placeholders',
    'configuration',
    'authentication',
    'policy',
]);

function pass(id, detail) {
    return { id, status: 'PASS', detail: detail === undefined ? null : detail };
}
function skip(id, detail) {
    return { id, status: 'SKIP', detail: detail === undefined ? null : detail };
}
function fail(id, code, message, source, severity = 'BLOCKER', detail) {
    return {
        id,
        status: 'FAIL',
        code,
        message,
        source,
        severity,
        detail: detail === undefined ? null : detail,
    };
}
function warn(id, code, message, source, detail) {
    return {
        id,
        status: 'WARN',
        code,
        message,
        source,
        severity: 'WARNING',
        detail: detail === undefined ? null : detail,
    };
}

function projectExists(project) {
    try {
        return fs.existsSync(project) && fs.statSync(project).isDirectory();
    } catch (error) {
        return false;
    }
}

// The task text is the one thing FAIF must hand to the agent; `{project}` and
// `{handoff}` are recorded but not required (cwd scoping and handoff artifacts are
// independent). This mirrors the shell-free placeholder policy of the adapter
// contract without demanding provider-specific flags.
function placeholderCheck(command) {
    const present = PLACEHOLDERS.filter((placeholder) => command.includes(placeholder));
    const missing = PLACEHOLDERS.filter((placeholder) => !present.includes(placeholder));
    if (present.includes('{task}')) return pass('command-placeholders', { present, missing });
    return warn(
        'command-placeholders',
        'TASK_PLACEHOLDER_MISSING',
        'the configured command does not include the {task} placeholder',
        'host-command',
        { present, missing },
    );
}
// ------------------------------------------------------------- base checks

function evaluateBaseChecks(context = {}) {
    const checks = [];
    const {
        agent,
        agentId,
        registry,
        project,
        detection,
        selectedAgent,
        adapter,
        adapterProblem,
        executionMode,
        command,
        configuration,
        authentication,
        policy,
    } = context;

    // registration and enabled state (project registry facts; never modified here)
    if (!agent) {
        checks.push(
            registry
                ? fail(
                      'agent-registered',
                      'AGENT_NOT_REGISTERED',
                      `agent ${agentId} is not registered in the project agent registry`,
                      'agent-registry',
                  )
                : skip('agent-registered', { reason: 'no agent registry entry was provided' }),
        );
        checks.push(skip('agent-enabled', { reason: 'no agent registry entry was provided' }));
    } else {
        checks.push(pass('agent-registered', { agentId: agent.id, role: agent.role || null }));
        checks.push(
            agent.enabled === false
                ? fail(
                      'agent-enabled',
                      'AGENT_DISABLED',
                      `agent ${agent.id} is disabled in the project agent registry`,
                      'agent-registry',
                  )
                : pass('agent-enabled', { enabled: true }),
        );
    }

    // project availability
    checks.push(
        projectExists(project)
            ? pass('project', { directory: project })
            : fail(
                  'project',
                  'PROJECT_MISSING',
                  `project directory does not exist: ${project}`,
                  'project',
              ),
    );

    // detection (the Detection Contract result is an input, never recomputed here)
    if (detection.status === 'ERROR') {
        const problem = (detection.problems && detection.problems[0]) || {};
        checks.push(
            fail(
                'detection',
                problem.code || 'DETECTION_ERROR',
                problem.message || 'detection failed',
                'detection',
                'BLOCKER',
                { detectorId: detection.detectorId },
            ),
        );
    } else if (detection.available) {
        checks.push(
            pass('detection', {
                status: detection.status,
                detectorId: detection.detectorId,
                installed: detection.installed,
                source: detection.source,
                executable: detection.executable,
            }),
        );
    } else {
        const code =
            detection.status === 'NOT_INSTALLED' ? 'AGENT_NOT_INSTALLED' : 'AGENT_NOT_AVAILABLE';
        checks.push(
            fail(
                'detection',
                code,
                `agent ${agentId} is ${String(detection.status).toLowerCase().replaceAll('_', ' ')} on this host`,
                'detection',
                'BLOCKER',
                {
                    status: detection.status,
                    detectorId: detection.detectorId,
                    reason:
                        detection.details && detection.details.reason
                            ? detection.details.reason
                            : null,
                },
            ),
        );
    }

    // selection snapshot: reported, never changed and never substituted
    const selectionDetail = {
        selectedAgent: selectedAgent || null,
        assessedAgent: agentId,
        explicit: Boolean(selectedAgent),
        matches: selectedAgent === agentId,
    };
    checks.push(
        selectedAgent && selectedAgent !== agentId
            ? warn(
                  'selection',
                  'AGENT_NOT_SELECTED',
                  `agent ${agentId} is assessed while ${selectedAgent} is the active selection; the selection is not changed`,
                  'selection',
                  selectionDetail,
              )
            : pass('selection', selectionDetail),
    );

    // adapter boundary
    if (adapterProblem)
        checks.push(
            fail(
                'adapter',
                adapterProblem.code || 'ADAPTER_UNKNOWN',
                adapterProblem.message,
                'adapter-registry',
            ),
        );
    else if (adapter)
        checks.push(
            pass('adapter', {
                adapterId: adapter.adapterId,
                defaultExecutionMode: adapter.executionMode,
                executionModes: [...adapter.capabilities.executionModes],
            }),
        );
    else checks.push(skip('adapter', { reason: 'no adapter was resolved' }));

    // execution mode
    if (!adapter || !executionMode)
        checks.push(skip('execution-mode', { executionMode: executionMode || null }));
    else if (adapter.capabilities.executionModes.includes(executionMode))
        checks.push(pass('execution-mode', { executionMode }));
    else
        checks.push(
            fail(
                'execution-mode',
                'EXECUTION_MODE_UNSUPPORTED',
                `adapter ${adapter.adapterId} does not support execution mode ${executionMode}`,
                'adapter-registry',
                'BLOCKER',
                { supported: [...adapter.capabilities.executionModes] },
            ),
        );

    // invocation: handoff needs no process, process mode needs a host-owned command
    const commandValue = command && command.command ? command.command : null;
    const commandSource = command && command.source ? command.source : null;
    if (!adapter || !executionMode) {
        checks.push(skip('invocation', { reason: 'execution mode is unresolved' }));
        checks.push(skip('command-placeholders', { reason: 'execution mode is unresolved' }));
    } else if (executionMode === 'handoff') {
        checks.push(
            pass('invocation', {
                mode: 'handoff',
                command: commandValue ? 'configured' : null,
                source: commandSource,
            }),
        );
        checks.push(
            commandValue
                ? placeholderCheck(commandValue)
                : skip('command-placeholders', {
                      reason: 'handoff mode does not require a host-owned command',
                  }),
        );
    } else if (!commandValue) {
        checks.push(
            fail(
                'invocation',
                'COMMAND_NOT_CONFIGURED',
                `no host-owned command is configured for agent ${agentId} in ${executionMode} mode`,
                'host-command',
                'BLOCKER',
                { mode: executionMode },
            ),
        );
        checks.push(
            skip('command-placeholders', { reason: 'no host-owned command is configured' }),
        );
    } else {
        try {
            const tokens = tokenize(
                commandValue
                    .replaceAll('{task}', 'READINESS_TASK')
                    .replaceAll('{project}', 'READINESS_PROJECT')
                    .replaceAll('{handoff}', 'READINESS_HANDOFF'),
            );
            checks.push(
                pass('invocation', {
                    mode: executionMode,
                    source: commandSource,
                    file: tokens[0],
                    argumentCount: tokens.length - 1,
                }),
            );
            checks.push(placeholderCheck(commandValue));
        } catch (error) {
            checks.push(
                fail(
                    'invocation',
                    error.code || 'COMMAND_UNSAFE_SYNTAX',
                    error.message || 'the host-owned command has unsafe shell syntax',
                    'host-command',
                    'BLOCKER',
                    { mode: executionMode },
                ),
            );
            checks.push(skip('command-placeholders', { reason: 'the command syntax is unsafe' }));
        }
    }
    return checks;
}
// ------------------------------------------------- configuration / auth / policy

function evaluateDeclaredChecks(context = {}) {
    const checks = [];
    const { agentId, configuration, authentication, policy } = context;

    if (!configuration) {
        checks.push(
            skip('configuration', {
                reason: 'no project configuration is declared for this agent',
            }),
        );
    } else if (configuration.status === 'configured') {
        checks.push(
            pass('configuration', {
                projectConfigId: configuration.projectConfigId || null,
                source: configuration.source || null,
            }),
        );
    } else if (configuration.status === 'not-configured') {
        checks.push(
            fail(
                'configuration',
                'CONFIGURATION_MISSING',
                `project configuration ${configuration.projectConfigId || ''} is not present`
                    .replace('  ', ' ')
                    .trim(),
                configuration.source || 'configuration',
                'NOT_READY',
                { status: configuration.status },
            ),
        );
    } else {
        checks.push(
            warn(
                'configuration',
                'CONFIGURATION_UNKNOWN',
                'the project configuration status could not be determined',
                configuration.source || 'configuration',
                { status: configuration.status || 'unknown' },
            ),
        );
    }

    if (!authentication || authentication.status === 'unknown') {
        checks.push(
            skip('authentication', {
                status: authentication ? authentication.status : 'unknown',
                source: authentication ? authentication.source : null,
            }),
        );
    } else if (authentication.status === 'required') {
        checks.push(
            fail(
                'authentication',
                'AUTHENTICATION_REQUIRED',
                `agent ${agentId} requires authentication on this host before it can run`,
                authentication.source || 'authentication',
                'AUTH_REQUIRED',
            ),
        );
    } else {
        checks.push(
            pass('authentication', {
                status: authentication.status,
                source: authentication.source || null,
            }),
        );
    }

    if (!policy) {
        checks.push(skip('policy', { reason: 'no policy input was provided' }));
    } else if (policy.allowed === false) {
        checks.push(
            fail(
                'policy',
                policy.code || 'POLICY_BLOCKED',
                policy.reason || 'policy denies executing this agent',
                policy.source || 'policy',
                'BLOCKER',
            ),
        );
    } else {
        checks.push(pass('policy', { source: policy.source || null }));
    }
    return checks;
}

// --------------------------------------------------------------- provider shape

function createGenericReadinessProvider(options = {}) {
    const readinessId = options.readinessId;
    if (typeof readinessId !== 'string' || !readinessId) {
        throw contract.readinessError('READINESS_PROVIDER_ID_REQUIRED', 'readinessId is required');
    }
    const extraChecks = (Array.isArray(options.extraChecks) ? options.extraChecks : []).filter(
        (entry) =>
            entry &&
            typeof entry.id === 'string' &&
            entry.id &&
            typeof entry.evaluate === 'function',
    );
    return {
        contractVersion: contract.READINESS_CONTRACT_VERSION,
        readinessId,
        agentId: options.agentId || null,
        description: options.description || '',
        notes: [
            ...new Set(
                (Array.isArray(options.notes) ? options.notes : []).filter(
                    (note) => typeof note === 'string' && note,
                ),
            ),
        ],
        checks: [...BASE_CHECK_IDS, ...extraChecks.map((entry) => entry.id)],
        assess(context = {}) {
            const checks = [...evaluateBaseChecks(context), ...evaluateDeclaredChecks(context)];
            for (const extra of extraChecks) {
                const result = extra.evaluate(context);
                if (result) checks.push(result);
            }
            return { checks };
        },
    };
}

module.exports = {
    PLACEHOLDERS,
    BASE_CHECK_IDS,
    pass,
    skip,
    fail,
    warn,
    placeholderCheck,
    evaluateBaseChecks,
    evaluateDeclaredChecks,
    createGenericReadinessProvider,
};
