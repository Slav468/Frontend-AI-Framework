#!/usr/bin/env node
// Versioned, provider-neutral logical contract projected from the existing registry.

const CONTRACT_VERSION = 1;
const SUPPORTED_CONTRACT_VERSIONS = Object.freeze([CONTRACT_VERSION]);

function selectionError(code, message) {
    const error = new Error(`${code}: ${message}`);
    error.code = code;
    return error;
}

function strings(value) {
    return [
        ...new Set(
            (Array.isArray(value) ? value : []).filter(
                (item) => typeof item === 'string' && item.length > 0,
            ),
        ),
    ];
}

function firstString(...values) {
    return values.find((value) => typeof value === 'string' && value.length > 0) || null;
}

function supportedContractVersion(version) {
    return SUPPORTED_CONTRACT_VERSIONS.includes(version);
}

function createDescriptor(agent, registry = {}) {
    if (!agent || typeof agent.id !== 'string' || !agent.id.trim()) {
        throw selectionError('AGENT_DESCRIPTOR_INVALID', 'agent id is required');
    }
    const detection = agent.detection || {};
    const execution = agent.execution || {};
    const configuration = agent.configuration || {};
    const installation = agent.installation || {};
    const health = agent.health || {};
    const metadata = {
        name: agent.name,
        provider: agent.provider,
        kind: agent.kind,
        version: agent.version || agent.contractVersion,
        detectorId: agent.detectorId,
        adapterId: agent.adapterId,
        cwdPolicy: agent.cwdPolicy,
        timeoutPolicy: agent.timeoutPolicy,
        globalConfigId: agent.globalConfigId,
        projectConfigId: agent.projectConfigId,
        installerId: agent.installerId,
        preflightId: agent.preflightId,
        readinessId: agent.readinessId,
        doctorId: agent.doctorId,
    };
    return {
        contractVersion: CONTRACT_VERSION,
        identity: {
            id: agent.id,
            name: metadata.name || agent.id,
            provider: metadata.provider || agent.id,
            kind: metadata.kind || 'coding-agent',
            version: metadata.version || CONTRACT_VERSION,
        },
        capabilities: {
            actions: strings(agent.capabilities || agent.actions),
            interactionModes: strings(agent.interactionModes),
            tools: strings(agent.tools),
            configurationFeatures: strings(agent.configurationFeatures),
        },
        detection: {
            detectorId: metadata.detectorId || detection.detectorId || `executable:${agent.id}`,
            installationScopes: strings(detection.installationScopes || agent.installationScopes),
        },
        execution: {
            adapterId: metadata.adapterId || execution.adapterId || 'process-command',
            cwdPolicy: metadata.cwdPolicy || execution.cwdPolicy || 'project',
            timeoutPolicy: metadata.timeoutPolicy || execution.timeoutPolicy || 'bounded',
        },
        configuration: {
            globalConfigId: metadata.globalConfigId || configuration.globalConfigId || null,
            projectConfigId: metadata.projectConfigId || configuration.projectConfigId || null,
            precedence: strings(configuration.precedence).length
                ? strings(configuration.precedence)
                : ['project', 'global'],
        },
        installation: {
            installerId: metadata.installerId || installation.installerId || null,
            scopes: strings(installation.scopes || agent.installationScopes),
        },
        health: {
            preflightId: metadata.preflightId || health.preflightId || 'agent-preflight',
            readinessId: metadata.readinessId || health.readinessId || 'agent-readiness',
            doctorId: metadata.doctorId || health.doctorId || 'doctor',
            // Declared authentication status only — never a credential. Readiness turns
            // 'required' into AUTH_REQUIRED; detection never probes authentication.
            authentication: firstString(agent.authentication, health.authentication) || 'unknown',
        },
    };
}

function requiredValue(value, problem, problems) {
    if (value === undefined || value === null || value === '') problems.push(problem);
}
function validateDescriptor(descriptor) {
    const problems = [];
    const requiredString = (value, problem) => {
        if (typeof value !== 'string' || !value) problems.push(problem);
    };
    const requiredArray = (value, problem) => {
        if (!Array.isArray(value)) problems.push(problem);
    };
    if (!supportedContractVersion(descriptor?.contractVersion))
        problems.push('UNSUPPORTED_CONTRACT_VERSION');
    requiredString(descriptor?.identity?.id, 'IDENTITY_ID_REQUIRED');
    for (const field of ['name', 'provider', 'kind'])
        requiredString(descriptor?.identity?.[field], `IDENTITY_${field.toUpperCase()}_REQUIRED`);
    requiredValue(descriptor?.identity?.version, 'IDENTITY_VERSION_REQUIRED', problems);
    for (const field of ['actions', 'interactionModes', 'tools', 'configurationFeatures'])
        requiredArray(
            descriptor?.capabilities?.[field],
            `CAPABILITIES_${field.toUpperCase()}_REQUIRED`,
        );
    requiredString(descriptor?.detection?.detectorId, 'DETECTION_DETECTOR_ID_REQUIRED');
    requiredArray(
        descriptor?.detection?.installationScopes,
        'DETECTION_INSTALLATION_SCOPES_REQUIRED',
    );
    for (const field of ['adapterId', 'cwdPolicy', 'timeoutPolicy'])
        requiredString(descriptor?.execution?.[field], `EXECUTION_${field.toUpperCase()}_REQUIRED`);
    requiredArray(descriptor?.configuration?.precedence, 'CONFIGURATION_PRECEDENCE_REQUIRED');
    requiredArray(descriptor?.installation?.scopes, 'INSTALLATION_SCOPES_REQUIRED');
    for (const field of ['preflightId', 'readinessId', 'doctorId'])
        requiredString(descriptor?.health?.[field], `HEALTH_${field.toUpperCase()}_REQUIRED`);
    return {
        contractVersion: CONTRACT_VERSION,
        status: problems.length ? 'FAIL' : 'PASS',
        problems,
    };
}

function projectRegistry(registry) {
    return {
        contractVersion: CONTRACT_VERSION,
        registryVersion: registry?.version || registry?.schemaVersion || 1,
        agents: (registry?.agents || []).map((agent) => createDescriptor(agent, registry)),
    };
}

function projectDescriptor(registry, agentId) {
    const descriptor = projectRegistry(registry).agents.find(
        (agent) => agent.identity.id === agentId,
    );
    if (!descriptor) throw selectionError('AGENT_UNKNOWN', `unknown agent: ${agentId}`);
    return descriptor;
}

// Detection is delegated to the Detection Contract (scripts/agent-detection.js) so
// this module keeps only the legacy projection. `options.detector` remains supported
// as a host-injected executable probe for backwards compatibility; the normalized
// detection result is always attached as `detection`. Detection never selects, never
// changes the active selection and never falls back.
function detectAgent(agentId, options = {}) {
    if (typeof agentId !== 'string' || !agentId.trim()) {
        throw selectionError('AGENT_ID_INVALID', 'agent id is required');
    }
    const project = options.project || process.cwd();
    const registry = options.registry || require('./agent-registry').build(project, []);
    const descriptor = projectDescriptor(registry, agentId);
    const agent = (registry.agents || []).find((entry) => entry.id === agentId) || null;
    const deps =
        typeof options.detector === 'function'
            ? { ...(options.deps || {}), executableProbe: options.detector }
            : options.deps || {};
    const detection = require('./agent-detection').detectDescriptor(descriptor, {
        project,
        commandConfigured: Boolean(agent && agent.commandConfigured),
        command: agent ? agent.command : null,
        registry: options.detectorRegistry,
        deps,
    });
    return {
        contractVersion: CONTRACT_VERSION,
        agentId,
        registered: true,
        installed: detection.installed,
        commandConfigured: detection.commandConfigured,
        available: detection.available,
        status:
            detection.status === 'AVAILABLE'
                ? detection.installed
                    ? 'AVAILABLE'
                    : 'COMMAND_CONFIGURED'
                : 'NOT_DETECTED',
        detection,
    };
}

module.exports = {
    CONTRACT_VERSION,
    SUPPORTED_CONTRACT_VERSIONS,
    supportedContractVersion,
    createDescriptor,
    validateDescriptor,
    projectRegistry,
    projectDescriptor,
    detectAgent,
};
