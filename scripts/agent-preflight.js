#!/usr/bin/env node
// Detect whether the current host has a usable coding-agent executable configured.
// Executable lookup is delegated to the Detection Contract (shell-free PATH
// resolution, fs only): no `where`, no `command -v`, no spawn, no shell.
const detection = require('./agent-detection');

const names = ['codex', 'claude', 'cline', 'cursor-agent', 'gemini', 'copilot'];

function executable(name) {
    try {
        return Boolean(detection.findExecutable(name));
    } catch (error) {
        return false;
    }
}

function build() {
    const configured = process.env.FAIF_HOST_AGENT_COMMAND || null;
    const candidates = names.map((id) => ({
        id,
        available: executable(id),
        command: process.env[`FAIF_${id.toUpperCase().replaceAll('-', '_')}_COMMAND`] || null,
    }));
    return {
        schemaVersion: 1,
        configuredHostCommand: Boolean(configured),
        hostCommand: configured,
        candidates,
    };
}

if (require.main === module) {
    const out = build();
    console.log(JSON.stringify(out, null, 2));
    process.exitCode = out.configuredHostCommand || out.candidates.some((x) => x.available) ? 0 : 2;
}

module.exports = { executable, names, build };
