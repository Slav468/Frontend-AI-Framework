#!/usr/bin/env node
// Claude Code detection: a shell-free PATH lookup for the `claude` executable,
// matching the provider list already used by scripts/agent-preflight.js and
// scripts/agent-readiness.js. This detector never installs Claude Code, never
// selects an agent and never invokes the CLI.
const contract = require('./agent-detection');

module.exports = contract.createExecutableDetector({
    detectorId: 'executable:claude',
    agentId: 'claude',
    description: 'Claude Code executable detection (shell-free PATH lookup)',
    candidates: ['claude'],
});
