#!/usr/bin/env node
// Cursor adapter: `cursor-agent` is a process-mode headless CLI (distinct from
// the Cursor IDE itself), matching the host-command boundary
// scripts/agent-preflight.js already establishes for it
// (FAIF_CURSOR_AGENT_COMMAND, falling back to the shared
// FAIF_HOST_AGENT_COMMAND). FAIF never invents Cursor CLI flags; the
// non-interactive invocation template is host-owned. Execution is shell-free
// and cwd-scoped, matching agent-adapter-copilot.js.
const contract = require('./agent-adapter-contract');

module.exports = contract.createProcessCommandAdapter({
    adapterId: 'cursor',
    agentId: 'cursor',
    description: 'Cursor (cursor-agent CLI; host-owned command template, shell-free execution)',
    executionMode: 'process',
    executionModes: ['process'],
    command: (input, deps) =>
        input.command ||
        (deps.env || process.env).FAIF_CURSOR_AGENT_COMMAND ||
        (deps.env || process.env).FAIF_HOST_AGENT_COMMAND ||
        null,
    detection: { detectorId: 'executable:cursor', executableCandidates: ['cursor-agent'] },
});
