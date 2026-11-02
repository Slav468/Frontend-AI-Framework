#!/usr/bin/env node
// Deterministic, side-effect-free readiness check for a real host coding agent.
// It validates configuration and command syntax without invoking the agent.
//
// Two questions are answered here and they are not the same:
//   - the default report is about the host boundary: is a host-owned command
//     configured and syntactically executable (`process` mode)?
//   - with `--agent <id>` the report is scoped to one registered agent and
//     embeds the Agent Readiness Contract verdict for it, so a `handoff` agent
//     (an IDE host agent whose host-owned command is optional) can be READY
//     without one. An explicit agent id is never silently replaced by another.
const fs = require('fs');
const path = require('path');
const { tokenize } = require('./secure-command');
const preflight = require('./agent-preflight');
const registryModule = require('./agent-registry');
const selection = require('./agent-selection');
const agentContract = require('./agent-contract');
const readinessContract = require('./agent-readiness-contract');

const SCHEMA_VERSION = 1;
const PLACEHOLDERS = ['{task}', '{project}', '{handoff}'];
const PROVIDERS = ['codex', 'claude', 'cline', 'cursor-agent', 'gemini'];

// `--name value` and `--name=value` are both accepted, matching agent-command.js.
function arg(name, fallback = null) {
    const equals = process.argv.find((argument) => argument.startsWith(`${name}=`));
    if (equals) return equals.slice(name.length + 1);
    const index = process.argv.indexOf(name);
    return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function checkProject(project) {
    const exists = fs.existsSync(project);
    return { exists, directory: exists && fs.statSync(project).isDirectory() };
}

function checkCommand(command) {
    const result = {
        configured: Boolean(command),
        safeSyntax: false,
        placeholders: {},
        executable: null,
        tokens: null,
        errors: [],
    };
    for (const placeholder of PLACEHOLDERS)
        result.placeholders[placeholder] = Boolean(command && command.includes(placeholder));
    if (!command) {
        result.errors.push('HOST_COMMAND_MISSING');
        return result;
    }
    try {
        const tokens = tokenize(
            command
                .replaceAll('{task}', 'READINESS_TASK')
                .replaceAll('{project}', 'READINESS_PROJECT')
                .replaceAll('{handoff}', 'READINESS_HANDOFF'),
        );
        if (!tokens.length || !tokens[0]) result.errors.push('HOST_COMMAND_EMPTY');
        else {
            result.safeSyntax = true;
            result.executable = tokens[0];
            result.tokens = tokens;
        }
    } catch (error) {
        result.errors.push(error.code || 'UNSAFE_COMMAND_SYNTAX');
    }
    return result;
}

// Agent-scoped view. The Agent Readiness Contract owns the "is a host-owned
// command required?" rule (handoff mode never needs one, process mode does), so
// this module consumes that verdict instead of duplicating it and never branches
// on a provider name.
function assessRequestedAgent({ requestedAgent, project, registry, executionMode }) {
    const agent = (registry.agents || []).find((entry) => entry.id === requestedAgent) || null;
    if (!agent) {
        return {
            agentId: requestedAgent,
            registered: false,
            adapterId: null,
            executionMode: null,
            commandRequired: true,
            readiness: null,
            check: {
                id: 'agent-requested',
                status: 'BLOCKED',
                code: 'AGENT_UNKNOWN',
                detail: {
                    requested: requestedAgent,
                    registered: false,
                    source: 'config/agent-registry-v1.json',
                },
            },
        };
    }
    const report = readinessContract.assess(
        agentContract.projectDescriptor(registry, requestedAgent),
        {
            project,
            agent,
            agentRegistry: registry,
            selectedAgent: registry.activeAgent || null,
            executionMode: executionMode || null,
        },
    );
    const invocation = (report.checks || []).find((check) => check.id === 'invocation') || null;
    const readiness = {
        readinessId: report.readinessId,
        status: report.status,
        ready: report.ready,
        blockers: report.blockers.map((entry) => ({
            checkId: entry.checkId,
            code: entry.code,
            message: entry.message,
        })),
        warnings: report.warnings.map((entry) => ({
            checkId: entry.checkId,
            code: entry.code,
            message: entry.message,
        })),
        nextAction: report.nextAction,
    };
    return {
        agentId: report.agentId,
        registered: true,
        adapterId: report.adapterId,
        executionMode: report.executionMode,
        // `invocation` PASS means the resolved adapter does not need a host-owned
        // command for this execution mode (handoff); FAIL means it does.
        commandRequired: !invocation || invocation.status !== 'PASS',
        readiness,
        check: {
            id: 'agent-readiness-contract',
            status:
                report.status === 'READY' ? 'PASS' : report.status === 'WARN' ? 'WARN' : 'BLOCKED',
            detail: readiness,
        },
    };
}

function build(root, options = {}) {
    const project = path.resolve(options.project || root);
    const command = options.command || process.env.FAIF_HOST_AGENT_COMMAND || '';
    const requestedAgent =
        typeof options.agent === 'string' && options.agent.trim() ? options.agent.trim() : null;
    const executionMode =
        typeof options.executionMode === 'string' && options.executionMode.trim()
            ? options.executionMode.trim()
            : null;
    const projectCheck = checkProject(project);
    const commandCheck = checkCommand(command);
    // The registry, the selection policy and the selected agent are all read from
    // the assessed project, so `--project=<other project>` describes that project
    // and not the copy of FAIF this script happens to live in.
    const registry = registryModule.build(project, []);
    const selected = selection.select(registry, 'implement', null, selection.loadPolicy(project));
    const scoped = requestedAgent
        ? assessRequestedAgent({ requestedAgent, project, registry, executionMode })
        : null;
    const commandRequired = scoped ? scoped.commandRequired : true;
    const providerCandidates = PROVIDERS.map((id) => {
        const envName = `FAIF_${id.toUpperCase().replaceAll('-', '_')}_COMMAND`;
        return {
            id,
            available: Boolean(preflight.executable(id)),
            configured: Boolean(process.env[envName]),
        };
    });
    const commandChecks = () => [
        {
            id: 'safe-command-syntax',
            status: commandCheck.safeSyntax ? 'PASS' : 'BLOCKED',
            detail: { errors: commandCheck.errors },
        },
        {
            id: 'task-placeholder',
            status: commandCheck.placeholders['{task}'] ? 'PASS' : 'WARN',
            detail: { present: commandCheck.placeholders['{task}'] },
        },
        {
            id: 'project-placeholder',
            status: commandCheck.placeholders['{project}'] ? 'PASS' : 'WARN',
            detail: { present: commandCheck.placeholders['{project}'] },
        },
        {
            id: 'handoff-placeholder',
            status: commandCheck.placeholders['{handoff}'] ? 'PASS' : 'WARN',
            detail: { present: commandCheck.placeholders['{handoff}'] },
        },
    ];
    const checks = [
        {
            id: 'project',
            status: projectCheck.exists && projectCheck.directory ? 'PASS' : 'BLOCKED',
            detail: projectCheck,
        },
    ];
    if (scoped) checks.push(scoped.check);
    if (scoped && scoped.registered) {
        checks.push({
            id: 'execution-mode',
            status: 'PASS',
            detail: {
                adapterId: scoped.adapterId,
                executionMode: scoped.executionMode,
                commandRequired,
            },
        });
    }
    if (commandRequired) {
        checks.push({
            id: 'host-command',
            status: commandCheck.configured ? 'PASS' : 'BLOCKED',
            detail: commandCheck,
        });
        checks.push(...commandChecks());
    } else {
        checks.push({
            id: 'host-command',
            status: 'PASS',
            detail: {
                configured: commandCheck.configured,
                required: false,
                executionMode: scoped.executionMode,
                reason: 'handoff mode does not require a host-owned command',
            },
        });
        if (commandCheck.configured) checks.push(...commandChecks());
    }
    checks.push({
        id: 'agent-selection',
        status: selected.selected ? (selected.available === false ? 'BLOCKED' : 'PASS') : 'BLOCKED',
        detail: selection.explain(selected),
    });
    const blocking = checks.filter((x) => x.status === 'BLOCKED').map((x) => x.id);
    const status = blocking.length
        ? 'BLOCKED'
        : checks.some((x) => x.status === 'WARN')
          ? 'WARN'
          : 'READY';
    const handoffReady = Boolean(scoped && scoped.registered && !commandRequired);
    return {
        schemaVersion: SCHEMA_VERSION,
        mode: 'DRY_RUN',
        invokesAgent: false,
        status,
        project,
        requestedAgent,
        hostCommandConfigured: Boolean(command),
        hostCommandRequired: commandRequired,
        providerCandidates,
        agent: scoped
            ? {
                  id: scoped.agentId,
                  registered: scoped.registered,
                  adapterId: scoped.adapterId,
                  executionMode: scoped.executionMode,
                  commandRequired,
              }
            : null,
        agentReadiness:
            scoped && scoped.readiness
                ? {
                      readinessId: scoped.readiness.readinessId,
                      status: scoped.readiness.status,
                      ready: scoped.readiness.ready,
                  }
                : null,
        checks,
        blockingChecks: blocking,
        nextAction:
            status === 'READY'
                ? handoffReady
                    ? 'Agent is ready in handoff mode; a host-owned command is only needed for unattended runs.'
                    : 'Run a real E2E with the selected host agent.'
                : handoffReady
                  ? 'Resolve the blocking readiness codes reported by the agent readiness contract.'
                  : 'Configure a host-owned agent command and rerun readiness.',
    };
}

if (require.main === module) {
    const root = path.resolve(__dirname, '..');
    const result = build(root, {
        project: arg('--project', root),
        command: arg('--command'),
        agent: arg('--agent'),
        executionMode: arg('--execution-mode'),
    });
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.status === 'READY' ? 0 : 2;
}

module.exports = {
    SCHEMA_VERSION,
    PLACEHOLDERS,
    PROVIDERS,
    assessRequestedAgent,
    checkCommand,
    build,
};
