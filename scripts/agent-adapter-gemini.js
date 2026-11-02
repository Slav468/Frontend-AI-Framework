#!/usr/bin/env node
// Gemini CLI adapter: a process-mode agent, matching the host-command boundary
// scripts/agent-preflight.js already establishes (FAIF_GEMINI_COMMAND, falling
// back to the shared FAIF_HOST_AGENT_COMMAND). FAIF never invents Gemini CLI
// flags; the non-interactive invocation template is host-owned. Execution is
// shell-free and cwd-scoped, matching agent-adapter-copilot.js.
const contract = require('./agent-adapter-contract');

module.exports = contract.createProcessCommandAdapter({
    adapterId: 'gemini',
    agentId: 'gemini',
    description: 'Gemini CLI (host-owned command template, shell-free execution)',
    executionMode: 'process',
    executionModes: ['process'],
    command: (input, deps) =>
        input.command ||
        (deps.env || process.env).FAIF_GEMINI_COMMAND ||
        (deps.env || process.env).FAIF_HOST_AGENT_COMMAND ||
        null,
    detection: { detectorId: 'executable:gemini', executableCandidates: ['gemini'] },
});
