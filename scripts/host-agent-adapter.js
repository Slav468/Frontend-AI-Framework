#!/usr/bin/env node
// Generic host coding-agent adapter. FAIF owns the contract; the host owns the CLI.
// No provider-specific SDK/API is assumed. The exact command is supplied by the host.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { tokenize, resolveSpawn } = require('./secure-command');
const agentPaths = require('./agent-paths');

const CONTRACT_VERSION = 1;
function arg(name, fallback = null) {
    const hit = process.argv.find((a) => a.startsWith(`${name}=`));
    return hit ? hit.slice(name.length + 1) : fallback;
}
function loadJson(file) {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function render(command, values) {
    return command
        .replaceAll('{task}', values.task)
        .replaceAll('{project}', values.project)
        .replaceAll('{handoff}', values.handoff || '');
}
function runHostAgent({ command, task, project, handoff = '', timeoutMs = 30 * 60 * 1000 }) {
    if (!command) throw new Error('host agent command is required');
    const rendered = render(command, { task, project, handoff });
    const started = Date.now();
    const [program, ...rest] = tokenize(rendered);
    const { file, args } = resolveSpawn(program, rest);
    // The host-command agent is a secondary agent: hand it the canonical FAIF
    // location through env when resolvable. Unresolved → nothing is injected and
    // framework-level commands report NOT CONFIGURED / DEFERRED.
    const framework = agentPaths.resolveFrameworkRoot(project);
    const childEnv = { ...process.env, ...(framework ? { FAIF_ROOT: framework.root } : {}) };
    const result = spawnSync(file, args, {
        cwd: project,
        encoding: 'utf8',
        timeout: timeoutMs,
        maxBuffer: 16 * 1024 * 1024,
        env: childEnv,
    });
    const timedOut = result.error && result.error.code === 'ETIMEDOUT';
    return {
        contractVersion: CONTRACT_VERSION,
        status: result.status === 0 ? 'PASS' : 'FAIL',
        exitCode: result.status,
        timedOut,
        durationMs: Date.now() - started,
        command: rendered,
        framework: { resolvedVia: framework ? framework.via : 'not-configured' },
        stdout: (result.stdout || '').slice(-12000),
        stderr: (result.stderr || '').slice(-12000),
    };
}
function main() {
    const project = path.resolve(arg('--project', process.cwd()));
    const task = arg('--task');
    const command = arg('--command', process.env.FAIF_HOST_AGENT_COMMAND || '');
    const handoff = arg('--handoff', '');
    const timeoutMs = Number(
        arg('--timeout-ms', process.env.FAIF_HOST_AGENT_TIMEOUT_MS || 30 * 60 * 1000),
    );
    if (!task) throw new Error('--task is required');
    if (!fs.existsSync(project)) throw new Error(`project does not exist: ${project}`);
    const result = runHostAgent({ command, task, project, handoff, timeoutMs });
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.status === 'PASS' ? 0 : 1;
}
if (require.main === module) main();
module.exports = { CONTRACT_VERSION, render, runHostAgent, tokenize };
