#!/usr/bin/env node
// Codex CLI adapter: a process-mode agent, matching the host-command boundary
// scripts/agent-preflight.js already establishes (FAIF_CODEX_COMMAND, falling
// back to the shared FAIF_HOST_AGENT_COMMAND). FAIF never invents Codex CLI
// flags; the non-interactive invocation template is host-owned. Execution is
// shell-free and cwd-scoped, matching agent-adapter-copilot.js.
const contract = require('./agent-adapter-contract');

module.exports = contract.createProcessCommandAdapter({
    adapterId: 'codex',
    agentId: 'codex',
    description: 'Codex CLI (host-owned command template, shell-free execution)',
    executionMode: 'process',
    executionModes: ['process'],
    command: (input, deps) =>
        input.command ||
        (deps.env || process.env).FAIF_CODEX_COMMAND ||
        (deps.env || process.env).FAIF_HOST_AGENT_COMMAND ||
        null,
    detection: { detectorId: 'executable:codex', executableCandidates: ['codex'] },
});
