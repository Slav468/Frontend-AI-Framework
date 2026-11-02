#!/usr/bin/env node
// Cline detection: provider-specific executable knowledge lives here, the Detection
// Contract owns the result shape. This detector never installs Cline, never selects
// an agent, never reads editor configuration and never invokes the CLI; it only
// answers whether a Cline entry point (or a host-owned command) is technically
// available on this host.
//
// `scripts/agent-adapter-cline.js` declares the same detector id
// (`executable:cline`) plus its executable candidates as an advisory hint; the
// adapter may inform detection but detection never executes the adapter.
const contract = require('./agent-detection');

module.exports = contract.createExecutableDetector({
    detectorId: 'executable:cline',
    agentId: 'cline',
    description: 'Cline host-agent executable detection (shell-free PATH lookup)',
    candidates: ['cline'],
});
