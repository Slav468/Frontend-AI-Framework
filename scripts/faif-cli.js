#!/usr/bin/env node
// Unified FAIF DX CLI. Thin dispatcher; execution remains in canonical scripts.
//
// `bin` in package.json maps the `faif` executable onto this file, so a linked
// or globally installed FAIF exposes the same surface from any project
// directory (`npm link` in this repository, then `faif agent current`).
// Every route delegates to its canonical script and never re-implements it.
const { spawnSync } = require('child_process');
const path = require('path');

const routes = {
    doctor: 'doctor.js',
    diagnostics: 'diagnostics.js',
    trace: 'unified-trace.js',
    replay: 'replay.js',
    benchmark: 'benchmark-matrix.js',
    report: 'execution-report.js',
    bundle: 'evidence-bundle.js',
    repro: 'reproducibility.js',
    integrity: 'runtime-integrity.js',
    export: 'evidence-export.js',
    events: 'event-schema.js',
    runtime: 'runtime.js',
    context: 'context-engine.js',
    'context-quality': 'context-quality.js',
    'agent-readiness': 'agent-readiness.js',
    install: 'install-agent.js',
    init: 'init-agent.js',
    agent: 'agent-command.js',
    feedback: 'feedback-command.js',
    versions: 'version-resolver.js',
    dependencies: 'dependency-guardrail.js',
};

const [command, ...args] = process.argv.slice(2);
if (!routes[command]) {
    console.error(`Usage: faif <${Object.keys(routes).join('|')}> [options]`);
    process.exit(1);
}
const result = spawnSync(process.execPath, [path.join(__dirname, routes[command]), ...args], {
    stdio: 'inherit',
    cwd: process.cwd(),
});
process.exit(result.status === null ? 1 : result.status);
