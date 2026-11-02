// Project-local FAIF active-agent state. No machine-global source of truth.
const fs = require('fs');
const path = require('path');
const agentContract = require('./agent-contract');

const STATE_SCHEMA_VERSION = 1;
const STATE_RELATIVE_PATH = path.join('.faif', 'active-agent.json');

function statePath(project) {
    return path.join(path.resolve(project), STATE_RELATIVE_PATH);
}

function stateError(code, message) {
    const error = new Error(`${code}: ${message}`);
    error.code = code;
    return error;
}

function readActiveAgent(project) {
    const file = statePath(project);
    if (!fs.existsSync(file)) return null;
    let state;
    try {
        state = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
        throw stateError('AGENT_SELECTION_STATE_INVALID', error.message);
    }
    if (state.schemaVersion !== STATE_SCHEMA_VERSION) {
        throw stateError(
            'AGENT_SELECTION_STATE_UNSUPPORTED',
            `unsupported selection state version: ${state.schemaVersion}`,
        );
    }
    if (!agentContract.supportedContractVersion(state.contractVersion)) {
        throw stateError(
            'AGENT_CONTRACT_VERSION_UNSUPPORTED',
            `unsupported contract version: ${state.contractVersion}`,
        );
    }
    if (typeof state.activeAgent !== 'string' || !state.activeAgent) {
        throw stateError('AGENT_SELECTION_STATE_INVALID', 'activeAgent must be a non-empty string');
    }
    return state.activeAgent;
}

function writeActiveAgent(project, agentId) {
    const file = statePath(project);
    const directory = path.dirname(file);
    fs.mkdirSync(directory, { recursive: true });
    const state = {
        schemaVersion: STATE_SCHEMA_VERSION,
        contractVersion: agentContract.CONTRACT_VERSION,
        activeAgent: agentId,
    };
    fs.writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`);
    return state.activeAgent;
}

function clearActiveAgentState(project) {
    const file = statePath(project);
    if (!fs.existsSync(file)) return false;
    fs.rmSync(file);
    return true;
}

module.exports = {
    STATE_SCHEMA_VERSION,
    STATE_RELATIVE_PATH,
    statePath,
    readActiveAgent,
    writeActiveAgent,
    clearActiveAgentState,
};
