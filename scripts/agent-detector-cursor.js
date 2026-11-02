#!/usr/bin/env node
// Cursor detection: Cursor's headless agent executable is `cursor-agent`, not
// `cursor` — the same name scripts/agent-preflight.js and
// scripts/agent-readiness.js already use in their PROVIDERS list. Registering
// this detector under the framework's default convention (`executable:cursor`,
// i.e. `executable:<agentId>`) means a project only has to register the agent
// id `cursor`; it never has to know the executable is named differently.
const contract = require('./agent-detection');

module.exports = contract.createExecutableDetector({
    detectorId: 'executable:cursor',
    agentId: 'cursor',
    description: 'Cursor executable detection (shell-free PATH lookup for cursor-agent)',
    candidates: ['cursor-agent'],
});
