#!/usr/bin/env node
// Gemini CLI detection: a shell-free PATH lookup for the `gemini` executable,
// matching the provider list already used by scripts/agent-preflight.js and
// scripts/agent-readiness.js. This detector never installs Gemini CLI, never
// selects an agent and never invokes the CLI.
const contract = require('./agent-detection');

module.exports = contract.createExecutableDetector({
    detectorId: 'executable:gemini',
    agentId: 'gemini',
    description: 'Gemini CLI executable detection (shell-free PATH lookup)',
    candidates: ['gemini'],
});
