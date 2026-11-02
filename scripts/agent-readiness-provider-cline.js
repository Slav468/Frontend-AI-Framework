#!/usr/bin/env node
// Cline readiness provider. Cline is an IDE host agent, so its default FAIF
// boundary is `handoff`: FAIF prepares routing, context and verification evidence
// and the host implements. A host-owned CLI command is optional (`process` mode)
// and is only required when the requested execution mode is explicitly `process` —
// that rule is derived from the resolved Cline adapter, not hardcoded here.
//
// FAIF-native Cline installation (project/global layout, version stamp, skill
// export) is verified by `scripts/doctor.js` and stays an installer-boundary
// concern; readiness never inspects installation paths.
const generic = require('./agent-readiness-provider-generic');

module.exports = generic.createGenericReadinessProvider({
    readinessId: 'cline-readiness',
    agentId: 'cline',
    description: 'Cline readiness: handoff-first, with an optional host-owned CLI command',
    notes: [
        'Cline is a host agent: handoff readiness needs no command, and a missing CLI is not a blocker in handoff mode.',
        'Installation diagnostics belong to doctor.js, not to readiness.',
    ],
});
