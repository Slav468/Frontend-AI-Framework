#!/usr/bin/env node
// Copilot CLI adapter: the non-interactive command template is host-owned — FAIF
// never invents provider flags. The template comes from the execution input
// (input.command) or, matching the existing host-command boundary, from
// FAIF_HOST_AGENT_COMMAND. Execution is shell-free and cwd-scoped; authentication
// refusals and policy denials are classified as AUTHENTICATION, never retried.
const contract = require('./agent-adapter-contract');

module.exports = contract.createProcessCommandAdapter({
    adapterId: 'copilot',
    agentId: 'copilot',
    description: 'GitHub Copilot CLI (host-owned command template, shell-free execution)',
    executionMode: 'process',
    executionModes: ['process'],
    command: (input, deps) =>
        input.command || (deps.env || process.env).FAIF_HOST_AGENT_COMMAND || null,
    detection: {
        detectorId: 'copilot-cli',
        executableCandidates: ['copilot', 'copilot.cmd', 'copilot.exe'],
        loaderEnv: 'FAIF_COPILOT_LOADER_PATH',
    },
});
