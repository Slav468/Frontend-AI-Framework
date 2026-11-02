#!/usr/bin/env node
// Build a deterministic, read-only execution trace from one runtime run.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'config', 'runtime-v2.json'), 'utf8'),
);
function arg(name, fallback = null) {
    const p = `${name}=`;
    const hit = process.argv.find((a) => a.startsWith(p));
    return hit ? hit.slice(p.length) : fallback;
}
function load(p) {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
}
function sha(value) {
    return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
function build(project, runId = null) {
    const statePath = path.join(project, CONFIG.stateFile);
    const eventsPath = path.join(project, CONFIG.eventsFile);
    if (!fs.existsSync(statePath)) throw new Error(`Runtime state not found: ${statePath}`);
    const state = load(statePath);
    const all = fs.existsSync(eventsPath)
        ? fs.readFileSync(eventsPath, 'utf8').split('\n').filter(Boolean).map(JSON.parse)
        : [];
    const id = runId || state.runId;
    const events = all.filter((e) => e.runId === id);
    if (!id || !events.length)
        throw new Error(`No runtime events found for runId=${id || 'unknown'}`);
    const order = events.map((e) => e.type);
    const terminal = events.find((e) => ['runtime.complete', 'runtime.failed'].includes(e.type));
    const trace = {
        schemaVersion: 1,
        runId: id,
        task: state.task,
        status: state.status,
        startedAt: state.startedAt,
        finishedAt: state.finishedAt || null,
        eventCount: events.length,
        sequence: order,
        events,
        route: state.route || null,
        context: state.context || null,
        attempts: state.attempts || [],
        verificationMetrics: state.verificationMetrics || null,
        evidenceQuality: state.evidenceQuality || null,
        terminal: terminal ? { type: terminal.type, status: terminal.status || null } : null,
        integrity: null,
    };
    trace.integrity = {
        eventSequenceHash: sha(order),
        eventsHash: sha(events),
        stateHash: sha(state),
    };
    return trace;
}
function main() {
    const project = path.resolve(arg('--project', process.cwd()));
    const trace = build(project, arg('--run-id'));
    const out = path.resolve(
        arg('--output', path.join(project, '.faif', `runtime-trace-${trace.runId}.json`)),
    );
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(trace, null, 2) + '\n');
    console.log(`Unified execution trace: ${trace.runId}`);
    console.log(`Events: ${trace.eventCount}`);
    console.log(`Trace: ${out}`);
    if (process.argv.includes('--json')) console.log(JSON.stringify(trace, null, 2));
}
if (require.main === module)
    try {
        main();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
module.exports = { build };
