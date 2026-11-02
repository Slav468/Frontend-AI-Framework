#!/usr/bin/env node
// FAIF Evidence Export v1 — deterministic, read-only export manifest for audit/CI.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const trace = require('./unified-trace');
const integrity = require('./runtime-integrity');
const repro = require('./reproducibility');
const eventSchema = require('./event-schema');
function arg(name, fallback = null) {
    const p = `${name}=`;
    const x = process.argv.find((a) => a.startsWith(p));
    return x ? x.slice(p.length) : fallback;
}
function hashFile(p) {
    return fs.existsSync(p)
        ? crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
        : null;
}
function build(project, runId = null) {
    project = path.resolve(project);
    const statePath = path.join(project, '.faif/runtime-state.json');
    if (!fs.existsSync(statePath)) throw new Error('Runtime state not found');
    const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    const id = runId || state.runId;
    const events = eventSchema.read(project).filter((e) => e.runId === id);
    const schema = eventSchema.validateEvents(events);
    if (schema.status === 'FAIL')
        throw new Error(`EVENT_SCHEMA_INVALID: ${schema.problems.join('; ')}`);
    const files = [
        'runtime-state.json',
        'runtime-events.jsonl',
        'runtime-integrity.json',
        `runtime-trace-${id}.json`,
        `reproducibility-${id}.json`,
    ].map((name) => {
        const p = path.join(project, '.faif', name);
        return {
            name,
            exists: fs.existsSync(p),
            sha256: hashFile(p),
            bytes: fs.existsSync(p) ? fs.statSync(p).size : 0,
        };
    });
    return {
        schemaVersion: 1,
        exportType: 'FAIF_EVIDENCE_EXPORT',
        deterministic: true,
        runId: id,
        task: state.task,
        status: state.status,
        eventSchema: schema,
        integrity: integrity.check(project),
        reproducibility: repro.build(project, id),
        trace: trace.build(project, id),
        artifacts: files,
        exportPolicy: {
            readOnly: true,
            rerunAgent: false,
            includeSourceCode: false,
            includeSecrets: false,
        },
    };
}
function main() {
    const project = arg('--project', process.cwd());
    const id = arg('--run-id');
    const out = arg(
        '--output',
        path.join(path.resolve(project), '.faif', `evidence-export-${id || 'latest'}.json`),
    );
    const r = build(project, id);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(r, null, 2) + '\n');
    console.log(`Evidence export: ${out}`);
    console.log(`Event schema: ${r.eventSchema.status}`);
    console.log(`Integrity: ${r.integrity.status}`);
    if (r.eventSchema.status === 'FAIL' || r.integrity.status === 'FAIL') process.exit(1);
}
if (require.main === module)
    try {
        main();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
module.exports = { build };
