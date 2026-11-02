#!/usr/bin/env node
// Claude Code adapter: a process-mode agent, matching the host-command boundary
// scripts/agent-preflight.js already establishes (FAIF_CLAUDE_COMMAND, falling
// back to the shared FAIF_HOST_AGENT_COMMAND). FAIF never invents Claude Code
// CLI flags; the non-interactive invocation template is host-owned. Execution
// is shell-free and cwd-scoped, matching agent-adapter-copilot.js.
const contract = require('./agent-adapter-contract');

module.exports = contract.createProcessCommandAdapter({
    adapterId: 'claude',
    agentId: 'claude',
    description: 'Claude Code (host-owned command template, shell-free execution)',
    executionMode: 'process',
    executionModes: ['process'],
    command: (input, deps) =>
        input.command ||
        (deps.env || process.env).FAIF_CLAUDE_COMMAND ||
        (deps.env || process.env).FAIF_HOST_AGENT_COMMAND ||
        null,
    detection: { detectorId: 'executable:claude', executableCandidates: ['claude'] },
});
