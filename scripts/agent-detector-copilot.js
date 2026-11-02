#!/usr/bin/env node
// Copilot detection: GitHub Copilot CLI is a process-mode agent whose entry point
// is either the `copilot` executable or the npm loader referenced by
// FAIF_COPILOT_LOADER_PATH — the same host boundary scripts/test/e2e-real-agent.js
// already uses. Loader knowledge stays in this Copilot implementation; the
// Detection Contract stays provider-neutral.
//
// A configured loader path that no longer exists is reported as a partial
// installation (NOT_AVAILABLE, reason LOADER_PATH_MISSING), which is a different
// state from "never installed".
const contract = require('./agent-detection');

module.exports = contract.createExecutableDetector({
    detectorId: 'copilot-cli',
    agentId: 'copilot',
    description: 'GitHub Copilot CLI executable/loader detection (read-only)',
    candidates: ['copilot', 'copilot.cmd', 'copilot.exe'],
    loaderEnv: 'FAIF_COPILOT_LOADER_PATH',
});
