#!/usr/bin/env node
// Built-in readiness provider catalog — the composition root that binds readiness
// ids to implementations, mirroring scripts/agent-detector-registry.js and
// scripts/agent-adapter-registry.js.
//
// Resolution chain: descriptor.health.readinessId → createRegistry().resolve(id).
// A descriptor without an explicit readinessId resolves to 'agent-readiness'
// (the default projected by scripts/agent-contract.js), so every agent has a
// deterministic provider without a provider-name branch in core.
const contract = require('./agent-readiness-contract');
const genericProvider =
    require('./agent-readiness-provider-generic').createGenericReadinessProvider({
        readinessId: 'agent-readiness',
        agentId: '*',
        description:
            'Generic readiness: detection, adapter, host-owned command, configuration, authentication and policy',
    });

const clineProvider = require('./agent-readiness-provider-cline');
const copilotProvider = require('./agent-readiness-provider-copilot');
const codexProvider = require('./agent-readiness-provider-codex');
const claudeProvider = require('./agent-readiness-provider-claude');
const geminiProvider = require('./agent-readiness-provider-gemini');
const cursorProvider = require('./agent-readiness-provider-cursor');

const BUILTIN_READINESS_IDS = Object.freeze([
    'agent-readiness',
    'cline-readiness',
    'copilot-readiness',
    'codex-readiness',
    'claude-readiness',
    'gemini-readiness',
    'cursor-readiness',
]);

function builtinProviders() {
    return [
        genericProvider,
        clineProvider,
        copilotProvider,
        codexProvider,
        claudeProvider,
        geminiProvider,
        cursorProvider,
    ];
}

function createRegistry(extraProviders = []) {
    return contract.createReadinessRegistry([...builtinProviders(), ...extraProviders]);
}

function resolveForDescriptor(descriptor) {
    return createRegistry().forDescriptor(descriptor);
}

module.exports = { BUILTIN_READINESS_IDS, builtinProviders, createRegistry, resolveForDescriptor };

if (require.main === module) {
    console.log(
        JSON.stringify(
            {
                readinessContractVersion: contract.READINESS_CONTRACT_VERSION,
                providers: createRegistry().list(),
            },
            null,
            2,
        ),
    );
}
