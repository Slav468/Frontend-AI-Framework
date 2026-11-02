#!/usr/bin/env node
// Built-in detector catalog — the composition root that binds detector ids to
// implementations, mirroring scripts/agent-adapter-registry.js.
//
// Resolution chain: descriptor.detection.detectorId → createRegistry().resolve(id).
// Unknown `executable:<name>` ids resolve to the generic shell-free executable
// detector, so a future agent only needs a descriptor; any other id must be
// registered explicitly (otherwise detection fails with DETECTOR_UNKNOWN).
//
// Adapter detection hints are advisory metadata handed to the detector: the
// Detection Contract itself never depends on the Adapter Contract.
const contract = require('./agent-detection');
const clineDetector = require('./agent-detector-cline');
const copilotDetector = require('./agent-detector-copilot');
const codexDetector = require('./agent-detector-codex');
const claudeDetector = require('./agent-detector-claude');
const geminiDetector = require('./agent-detector-gemini');
const cursorDetector = require('./agent-detector-cursor');

const BUILTIN_DETECTOR_IDS = Object.freeze([
    'executable:cline',
    'copilot-cli',
    'executable:codex',
    'executable:claude',
    'executable:gemini',
    'executable:cursor',
]);

function builtinDetectors() {
    return [
        clineDetector,
        copilotDetector,
        codexDetector,
        claudeDetector,
        geminiDetector,
        cursorDetector,
    ];
}

// adapter.detection → detector hints (candidates, loader environment variable).
// A missing or unknown adapter yields no hints; detection then uses its own defaults.
function adapterHints(descriptor) {
    const adapterId = descriptor && descriptor.execution ? descriptor.execution.adapterId : null;
    if (!adapterId) return {};
    try {
        const adapter = require('./agent-adapter-registry').createRegistry().resolve(adapterId);
        const hints =
            adapter.detection && typeof adapter.detection === 'object' ? adapter.detection : {};
        return { ...hints, adapterId };
    } catch (error) {
        return { adapterId };
    }
}

function createRegistry(extraDetectors = []) {
    const registry = contract.createDetectorRegistry([...builtinDetectors(), ...extraDetectors]);
    registry.hintsFor = adapterHints;
    return registry;
}

function resolveForDescriptor(descriptor) {
    return createRegistry().forDescriptor(descriptor);
}

module.exports = {
    BUILTIN_DETECTOR_IDS,
    builtinDetectors,
    adapterHints,
    createRegistry,
    resolveForDescriptor,
};

if (require.main === module) {
    console.log(
        JSON.stringify(
            {
                detectionContractVersion: contract.DETECTION_CONTRACT_VERSION,
                detectors: createRegistry().list(),
            },
            null,
            2,
        ),
    );
}
