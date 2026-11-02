#!/usr/bin/env node
// codex readiness provider. Process-mode agent: readiness requires a host-owned
// non-interactive command (readiness never invents flags). No extra checks
// beyond the generic ones are needed here, unlike Copilot's loader-path check.
const generic = require('./agent-readiness-provider-generic');

module.exports = generic.createGenericReadinessProvider({
    readinessId: 'codex-readiness',
    agentId: 'codex',
    description: 'codex readiness: a host-owned command is required',
    notes: [
        'Runs in process mode: configure FAIF_HOST_AGENT_COMMAND or FAIF_CODEX_COMMAND.',
        'The executable is codex; see scripts/agent-detector-codex.js.',
    ],
});
