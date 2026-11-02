#!/usr/bin/env node
// Deterministic feedback ledger: converts prior runtime outcomes into bounded context hints.
const fs = require('fs');
const path = require('path');
const FILE = '.faif/context-feedback.jsonl';
const schemaVersion = 1;

function readEntries(root) {
    const file = path.join(root, FILE);
    if (!fs.existsSync(file)) return { rows: [], unreadable: 0 };
    // A ledger line is appended by a previous run; a truncated write (crash
    // mid-append, disk full) leaves a fragment that is not JSON. Throwing here
    // took the whole context-engine down over an advisory hint file, while
    // dropping silently is the silent-drop defect this report keeps finding —
    // so the bad line is skipped AND counted, and the count travels upward.
    const rows = [];
    let unreadable = 0;
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
        if (!line.trim()) continue;
        try {
            rows.push(JSON.parse(line));
        } catch {
            unreadable += 1;
        }
    }
    return { rows, unreadable };
}
function read(root) {
    return readEntries(root).rows;
}
function record(root, input = {}) {
    const dir = path.join(root, '.faif');
    fs.mkdirSync(dir, { recursive: true });
    const entry = {
        schemaVersion,
        at: new Date().toISOString(),
        runId: input.runId || null,
        task: input.task || '',
        outcome: input.outcome || 'UNKNOWN',
        selected: input.selected || [],
        metrics: input.metrics || null,
    };
    fs.appendFileSync(path.join(root, FILE), JSON.stringify(entry) + '\n');
    return entry;
}
function recommend(root, task) {
    const { rows: all, unreadable } = readEntries(root);
    const rows = all.filter((x) => !task || x.task === task).slice(-20);
    const hints = [];
    const failed = rows.filter((x) => x.outcome !== 'PASS');
    if (failed.length >= 2) hints.push('feedback:prior-failures-present');
    if (rows.some((x) => Number(x.metrics?.coverage) < 0.5))
        hints.push('feedback:increase-task-signal-coverage');
    if (rows.some((x) => Number(x.metrics?.relevance) < 0.5))
        hints.push('feedback:prefer-relevant-context');
    if (rows.some((x) => Number(x.metrics?.redundancy) > 0.5))
        hints.push('feedback:reduce-redundant-context');
    // A skipped line must be visible somewhere or the loss is silent. The count
    // rides along in the feedback object the context engine already exposes.
    return { schemaVersion, observations: rows.length, unreadable, hints };
}
module.exports = { schemaVersion, FILE, read, record, recommend };
