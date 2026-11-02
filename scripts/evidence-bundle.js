#!/usr/bin/env node
// FAIF Evidence Bundle v1 — packages machine-readable runtime evidence without rerunning agents.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const trace = require('./unified-trace');
const integrity = require('./runtime-integrity');
const repro = require('./reproducibility');
function arg(name, fallback = null) {
    const p = `${name}=`;
    const x = process.argv.find((a) => a.startsWith(p));
    return x ? x.slice(p.length) : fallback;
}
function sha(v) {
    return crypto.createHash('sha256').update(v).digest('hex');
}
function build(project, runId) {
    project = path.resolve(project);
    const statePath = path.join(project, '.faif/runtime-state.json');
    if (!fs.existsSync(statePath)) throw new Error('Runtime state not found');
    const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    const id = runId || state.runId;
    const t = trace.build(project, id);
    const i = integrity.check(project);
    const r = repro.build(project, id);
    return {
        schemaVersion: 1,
        runId: id,
        generatedAt: new Date().toISOString(),
        status: state.status,
        task: state.task,
        integrity: i,
        reproducibility: r,
        trace: t,
        artifacts: {
            state: '.faif/runtime-state.json',
            events: '.faif/runtime-events.jsonl',
            integrity: '.faif/runtime-integrity.json',
        },
    };
}
function main() {
    const project = arg('--project', process.cwd());
    const id = arg('--run-id');
    const out = arg(
        '--output',
        path.join(path.resolve(project), '.faif', `evidence-bundle-${id || 'latest'}.json`),
    );
    const b = build(project, id);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(b, null, 2) + '\n');
    console.log(`Evidence bundle: ${out}`);
    console.log(`Integrity: ${b.integrity.status}`);
}
if (require.main === module)
    try {
        main();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
module.exports = { build, sha };
