#!/usr/bin/env node
// Codex CLI detection: a shell-free PATH lookup for the `codex` executable,
// matching the provider list already used by scripts/agent-preflight.js and
// scripts/agent-readiness.js. This detector never installs Codex, never
// selects an agent and never invokes the CLI.
const contract = require('./agent-detection');

module.exports = contract.createExecutableDetector({
    detectorId: 'executable:codex',
    agentId: 'codex',
    description: 'Codex CLI executable detection (shell-free PATH lookup)',
    candidates: ['codex'],
});
