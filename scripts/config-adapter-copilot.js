#!/usr/bin/env node
// Copilot Config Adapter — renders the canonical EffectiveConfiguration into the
// native files GitHub Copilot actually loads.
//
// EVIDENCE (docs.github.com/en/copilot/reference/custom-instructions-support, plus
// the installed Copilot CLI's own help output):
//   - `.github/copilot-instructions.md` is auto-loaded repository-wide instructions.
//   - `.github/instructions/**/*.instructions.md` is auto-loaded, optionally gated by
//     an `applyTo` glob in the frontmatter.
//
// The previous entry in scripts/config-adapter-registry.js declared a second file,
// `faif.copilot.settings.json`, for this agent. No such Copilot mechanism exists: the
// CLI has no repository settings file, its `~/.copilot/config.json` is
// "managed automatically", and `~/.copilot/settings.json` is the user's own. Writing
// that file proved nothing about discovery, so it is removed rather than kept as
// fictional support. This adapter therefore emits exactly one file: the one Copilot
// reads. The full artifact contract (global + project levels, skills, agent) lives in
// scripts/agent-install-copilot.js and is what the installer and readiness use.
const { createGenericConfigAdapter } = require('./config-adapter-contract');

const RULES_FILE = 'copilot-instructions.md';

function copilotConfigAdapter() {
    const base = createGenericConfigAdapter({
        agentId: 'copilot',
        nativeConfigDir: '.github',
        rulesFileName: RULES_FILE,
        description:
            'GitHub Copilot repository custom instructions (.github/copilot-instructions.md)',
    });
    return {
        ...base,
        // Drop the settings file: it is not part of the Copilot contract (see header).
        toNative(effectiveConfig = {}) {
            const native = base.toNative(effectiveConfig);
            return {
                ...native,
                description: 'GitHub Copilot repository custom instructions',
                files: native.files.filter((file) => file.relativePath === RULES_FILE),
            };
        },
    };
}

module.exports = { copilotConfigAdapter, RULES_FILE };
