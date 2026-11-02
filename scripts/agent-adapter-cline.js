#!/usr/bin/env node
// Cline adapter: Cline is an IDE host agent. FAIF's execution boundary for Cline is
// the handoff artifact — FAIF prepares routing, context and verification evidence,
// and the host agent implements. A host-owned command may optionally be configured
// (mode: 'process') for headless CLI runs; this adapter then executes it shell-free
// through the shared contract. It never installs Cline, never selects an agent and
// never reads editor configuration.
const contract = require('./agent-adapter-contract');

module.exports = contract.createProcessCommandAdapter({
    adapterId: 'cline',
    agentId: 'cline',
    description: 'Cline IDE host agent (handoff-first; optional host-owned CLI command)',
    executionMode: 'handoff',
    executionModes: ['handoff', 'process'],
    command: (input) => input.command || null,
    detection: { detectorId: 'executable:cline', executableCandidates: ['cline'] },
});
