#!/usr/bin/env node
// Agent Installation Contract v1.
// Describes what belongs in an agent's global home versus a project.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST_PATH = path.join(ROOT, 'config', 'agent-installation-v1.json');

function loadManifest(root = ROOT) {
    const file = path.join(root, 'config', 'agent-installation-v1.json');
    return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function getAgentPlan(agentId, root = ROOT) {
    const manifest = loadManifest(root);
    const plan = manifest.agents[agentId];
    if (!plan) {
        const error = new Error(`INSTALLATION_AGENT_UNKNOWN: ${agentId}`);
        error.code = 'INSTALLATION_AGENT_UNKNOWN';
        throw error;
    }
    return {
        agentId,
        globalLayers: [...plan.globalLayers],
        projectLayers: [...plan.projectLayers],
        globalSkills: plan.globalSkills,
        projectSkills: plan.projectSkills,
        globalSkillTier: manifest.skillTiers.global,
        projectSkillTier: manifest.skillTiers.project,
        scopePrecedence: [...manifest.scopePrecedence],
    };
}

function validateManifest(root = ROOT) {
    const manifest = loadManifest(root);
    const errors = [];
    const allowedLayers = new Set([
        'policies',
        'rules',
        'skills',
        'standards',
        'personas',
        'workflows',
        'playbooks',
        'checklists',
        'commands',
        'triggers',
        'context',
        'runtime',
    ]);
    if (manifest.version !== 1) errors.push('version must be 1');
    if (manifest.skillTiers.global !== 'core') errors.push('global skill tier must be core');
    if (manifest.skillTiers.project !== 'all') errors.push('project skill tier must be all');
    for (const [agentId, plan] of Object.entries(manifest.agents || {})) {
        for (const scope of ['globalLayers', 'projectLayers']) {
            for (const layer of plan[scope] || [])
                if (!allowedLayers.has(layer))
                    errors.push(`${agentId}.${scope}: unknown layer ${layer}`);
        }
    }
    return { valid: errors.length === 0, errors, manifest };
}

// ─── Project agent registry provisioning ────────────────────────────────────
// A project install must leave the project able to answer "which agents exist
// here?". `faif agent use <agent>`, agent selection and every readiness check
// resolve agents through <project>/config/agent-registry-v1.json
// (scripts/agent-registry.js), so an installed agent without a registry entry
// is unknown to the project. The entry is derived from the adapter and the
// readiness registries — never from a hand-written provider table — and is
// validated against the Agent Contract before anything is written to disk.

const REGISTRY_RELATIVE_PATH = path.join('config', 'agent-registry-v1.json');
// Where the registry is actually read and written now. REGISTRY_RELATIVE_PATH
// stays as the pre-migration path: host-records.js falls back to it so a host
// installed before the `.agent/` migration keeps resolving without a reinstall.
const REGISTRY_RECORD = 'agent-registry';
const REGISTRY_CAPABILITIES = ['implement', 'verify', 'rework'];

function projectAgentEntry(agentId) {
    const adapterRegistry = require('./agent-adapter-registry').createRegistry().list();
    const readinessRegistry = require('./agent-readiness-registry').createRegistry().list();
    const adapter = adapterRegistry.find((entry) => entry.agentId === agentId) || null;
    const provider = readinessRegistry.find((entry) => entry.agentId === agentId) || null;
    const known = require('./agent-paths').AGENTS[agentId] || null;
    const entry = {
        id: agentId,
        role: 'primary',
        name: known ? known.name : agentId,
        provider: agentId,
        enabled: true,
        capabilities: [...REGISTRY_CAPABILITIES],
        execution: { adapterId: adapter ? adapter.adapterId : 'process-command' },
        detection: {
            detectorId:
                (adapter && adapter.detection && adapter.detection.detectorId) ||
                `executable:${agentId}`,
        },
        readinessId: provider ? provider.readinessId : 'agent-readiness',
        health: { status: 'unknown', maxConsecutiveFailures: 2 },
    };
    // No configuration layer is claimed here: the installer does not create
    // .faif/config, so projectConfigId stays absent and the readiness contract
    // reports the configuration check as skipped instead of "not-configured".
    const validation = require('./agent-contract').validateDescriptor(
        require('./agent-contract').createDescriptor(entry),
    );
    if (validation.status !== 'PASS') {
        const error = new Error(
            `INSTALLATION_AGENT_ENTRY_INVALID: ${agentId}: ${validation.problems.join(', ')}`,
        );
        error.code = 'INSTALLATION_AGENT_ENTRY_INVALID';
        throw error;
    }
    return entry;
}

function mergeAgentRegistry(registry, entry) {
    if (
        !registry ||
        typeof registry !== 'object' ||
        Array.isArray(registry) ||
        !Array.isArray(registry.agents)
    )
        return null;
    if (registry.agents.some((agent) => agent && agent.id === entry.id))
        return { registry, changed: false };
    return { registry: { ...registry, agents: [...registry.agents, entry] }, changed: true };
}

// Provisioning is additive-only: an existing registry keeps every field and
// entry it had, and a file that is not a registry at all is reported and left
// untouched — the installer never guesses at a file it does not own.
function provisionProjectAgent(projectRoot, agentId) {
    const entry = projectAgentEntry(agentId);
    // The registry belongs to the agent that registered it, so it lives inside that
    // agent's own directory: the project root then carries only the agent folders
    // and the runtime state. An existing registry is read where it already is, so
    // a host installed before the move is not abandoned with a second empty one.
    const hostRecords = require('./host-records');
    const agentRoot = require('./agent-paths').resolveAgentHome(agentId, {
        global: false,
        cwd: projectRoot,
    });
    const file = hostRecords.recordPath(agentRoot, REGISTRY_RECORD);
    // Display path only — nothing consumes this as a filesystem path. Forward
    // slashes on every platform: the message is read and copied by humans and by
    // tests on Linux, and `path.relative` would otherwise emit `\` on Windows and
    // make the same output platform-dependent.
    const relative = path.relative(projectRoot, file).split(path.sep).join('/');
    if (!fs.existsSync(file)) {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(
            file,
            JSON.stringify(
                { version: 1, agents: [entry], fallbackPolicy: { enabled: false } },
                null,
                2,
            ) + '\n',
        );
        return {
            status: 'CREATED',
            changed: true,
            file,
            relative,
            entry,
            message: `agent "${agentId}" registered for this project: ${relative} (select it with: faif agent use ${agentId})`,
        };
    }
    let parsed = null;
    try {
        parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
        parsed = null;
    }
    const merged = mergeAgentRegistry(parsed, entry);
    if (!merged) {
        return {
            status: 'UNCHANGED_INVALID',
            changed: false,
            file,
            relative,
            entry,
            message: `${relative} is not a FAIF agent registry ({ "version": 1, "agents": [...] }); left unchanged — add an entry for "${agentId}" manually to enable "faif agent use ${agentId}"`,
        };
    }
    if (!merged.changed) {
        return {
            status: 'PRESENT',
            changed: false,
            file,
            relative,
            entry,
            message: `agent "${agentId}" is already registered in ${relative}; registry left unchanged`,
        };
    }
    fs.writeFileSync(file, JSON.stringify(merged.registry, null, 2) + '\n');
    return {
        status: 'APPENDED',
        changed: true,
        file,
        relative,
        entry,
        message: `agent "${agentId}" appended to ${relative} (select it with: faif agent use ${agentId})`,
    };
}

module.exports = {
    MANIFEST_PATH,
    REGISTRY_RELATIVE_PATH,
    loadManifest,
    getAgentPlan,
    validateManifest,
    projectAgentEntry,
    mergeAgentRegistry,
    provisionProjectAgent,
};

if (require.main === module) {
    try {
        const validation = validateManifest();
        console.log(JSON.stringify(validation, null, 2));
        process.exitCode = validation.valid ? 0 : 1;
    } catch (error) {
        console.error(
            JSON.stringify({
                valid: false,
                code: error.code || 'INSTALLATION_MANIFEST_INVALID',
                message: error.message,
            }),
        );
        process.exitCode = 1;
    }
}
