#!/usr/bin/env node
// sync-agent-config.js — Config Resolver -> Config Adapter -> native agent files.
//
// Canonical Framework Config
//         v
//     Config Resolver     (scripts/config-resolver.js)
//         v
//     Config Adapter       (scripts/config-adapter-registry.js)
//         v
//     Native Agent Config  (.cline/, .github/, .cursor/, ...)
//
// Default mode is DRY_RUN: it resolves and renders, and prints what it would
// write, without touching the project. Nothing is written to a real project
// unless --write is passed explicitly (REAL_RUN) — mirroring the DRY_RUN /
// REAL_RUN distinction already used by scripts/agent-readiness.js.
const fs = require('fs');
const path = require('path');
const resolver = require('./config-resolver');
const configAdapters = require('./config-adapter-registry');

function parseArgs(argv) {
    const args = { write: false };
    for (const arg of argv) {
        if (arg === '--write') args.write = true;
        else if (arg.startsWith('--project=')) args.project = arg.slice('--project='.length);
        else if (arg.startsWith('--agent=')) args.agentId = arg.slice('--agent='.length);
    }
    return args;
}

function run({ project, agentId, write }) {
    if (!agentId) throw new Error('--agent=<agentId> is required');
    const resolvedProject = path.resolve(project || process.cwd());
    const config = resolver.resolve({ project: resolvedProject, agentId });
    if (config.errors.length) {
        return {
            mode: write ? 'REAL_RUN' : 'DRY_RUN',
            status: 'INVALID_CONFIG',
            config,
            written: [],
        };
    }
    const adapter = configAdapters.createRegistry().resolve(agentId);
    const native = adapter.toNative(config.effective);
    const targetDir = path.join(resolvedProject, native.targetDir);
    const written = [];
    for (const file of native.files) {
        const filePath = path.join(targetDir, file.relativePath);
        written.push({ path: filePath, bytes: Buffer.byteLength(file.content, 'utf8') });
        if (write) {
            fs.mkdirSync(path.dirname(filePath), { recursive: true });
            fs.writeFileSync(filePath, file.content, 'utf8');
        }
    }
    return { mode: write ? 'REAL_RUN' : 'DRY_RUN', status: 'OK', config, native, written };
}

module.exports = { run };

if (require.main === module) {
    const args = parseArgs(process.argv.slice(2));
    try {
        const result = run(args);
        console.log(JSON.stringify(result, null, 2));
        process.exitCode = result.status === 'OK' ? 0 : 1;
    } catch (error) {
        console.error(
            JSON.stringify({
                status: 'ERROR',
                code: error.code || 'SYNC_FAILED',
                message: error.message,
            }),
        );
        process.exitCode = 1;
    }
}
