#!/usr/bin/env node
// FAIF Event Schema v1 — validates persisted runtime event contracts.
const fs = require('fs');
const path = require('path');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'config', 'evidence-event-schema-v1.json'), 'utf8'),
);
function validateEvent(event) {
    const problems = [];
    for (const key of CONFIG.required) {
        if (event?.[key] === undefined || event?.[key] === null || event?.[key] === '')
            problems.push(`missing ${key}`);
    }
    if (event?.schemaVersion !== CONFIG.schemaVersion)
        problems.push(`unsupported schemaVersion: ${event?.schemaVersion}`);
    if (event?.type && CONFIG.types[event.type])
        for (const key of CONFIG.types[event.type])
            if (event[key] === undefined) problems.push(`${event.type}: missing ${key}`);
    if (event?.type && !CONFIG.types[event.type])
        problems.push(`unknown event type: ${event.type}`);
    return { status: problems.length ? 'FAIL' : 'PASS', problems };
}
function validateEvents(events = []) {
    const rows = Array.isArray(events) ? events : [];
    const results = rows.map((event, index) => ({
        index,
        type: event?.type || null,
        eventId: event?.eventId || null,
        ...validateEvent(event),
    }));
    const problems = results.flatMap((r) => r.problems.map((p) => `event[${r.index}]: ${p}`));
    const runIds = [...new Set(rows.map((e) => e.runId).filter(Boolean))];
    const terminal = rows.filter((e) => CONFIG.terminalTypes.includes(e.type));
    if (runIds.length > 1) problems.push('multiple runIds in one event stream');
    if (terminal.length > 1) problems.push('multiple terminal events in one run');
    return {
        schemaVersion: CONFIG.schemaVersion,
        engine: CONFIG.engine,
        status: problems.length ? 'FAIL' : 'PASS',
        events: rows.length,
        runIds,
        terminalEvents: terminal.length,
        problems,
    };
}
function read(project) {
    const file = path.join(path.resolve(project), '.faif', 'runtime-events.jsonl');
    if (!fs.existsSync(file)) return [];
    return fs
        .readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => JSON.parse(line));
}
function main() {
    const args = process.argv.slice(2);
    const project = args.find((a) => a.startsWith('--project='))?.slice(10) || process.cwd();
    const r = validateEvents(read(project));
    console.log(JSON.stringify(r, null, 2));
    if (r.status === 'FAIL') process.exit(1);
}
if (require.main === module) main();
module.exports = { CONFIG, validateEvent, validateEvents, read };
