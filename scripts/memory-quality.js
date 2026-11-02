#!/usr/bin/env node
// Deterministic project-memory quality, usefulness, decay and invalidation engine.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'config', 'memory-quality-v1.json'), 'utf8'),
);
const USAGE_FILE = path.join('.faif', 'memory-usage.jsonl');
const FEEDBACK_FILE = path.join('.faif', 'memory-feedback.jsonl');

function walk(dir) {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : [];
    });
}
function parse(file) {
    const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const end = raw.indexOf('\n---', 4);
    if (!raw.startsWith('---\n') || end < 0)
        return { file, valid: false, errors: ['invalid frontmatter'] };
    const fm = {};
    let list = null;
    for (const line of raw.slice(4, end).split('\n')) {
        const scalar = line.match(/^(\w+):\s*(.*)$/);
        if (scalar) {
            fm[scalar[1]] = scalar[2].replace(/^['"]|['"]$/g, '');
            list = null;
            continue;
        }
        const item = line.match(/^\s+-\s*(.+)$/);
        if (item && list) (fm[list] ||= []).push(item[1].replace(/^['"]|['"]$/g, ''));
        if (/^tags:\s*$/.test(line)) {
            fm.tags = [];
            list = 'tags';
        }
    }
    const errors = [];
    for (const key of ['id', 'type', 'scope', 'priority', 'confidence', 'status'])
        if (!fm[key]) errors.push(`missing ${key}`);
    return { file, ...fm, valid: errors.length === 0, errors, body: raw.slice(end + 4).trim() };
}
// A corrupt line must not vanish. Dropping it silently understated the record's
// usefulness, and in the verified case flipped `stale` from false to true — so an
// interrupted write to the usage journal looked exactly like a memory that had
// never been used, and drove the same decay. This file already has a first-class
// concept of reporting invalid records (`summary.invalid`); the usage journal was
// the one reader that had none.
function readJsonl(root, file) {
    const p = path.join(root, file);
    if (!fs.existsSync(p)) return { rows: [], unreadable: [] };
    const rows = [],
        unreadable = [];
    fs.readFileSync(p, 'utf8')
        .split('\n')
        .filter(Boolean)
        .forEach((x, i) => {
            try {
                rows.push(JSON.parse(x));
            } catch (error) {
                unreadable.push({ line: i + 1, reason: error.message });
            }
        });
    return { rows, unreadable };
}
function append(root, file, entry) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.appendFileSync(path.join(root, file), JSON.stringify(entry) + '\n');
}
function hash(value) {
    return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 16);
}
function records(root) {
    return walk(path.join(root, 'memory'))
        .map(parse)
        .filter((r) => r.valid && path.basename(r.file).toLowerCase() !== 'readme.md');
}
function usageIndex(root) {
    const index = new Map();
    const { rows, unreadable } = readJsonl(root, USAGE_FILE);
    for (const row of rows) {
        for (const id of row.memoryIds || []) {
            const current = index.get(id) || {
                uses: 0,
                successes: 0,
                failures: 0,
                lastUsedAt: null,
            };
            current.uses += 1;
            if (row.outcome === 'PASS') current.successes += 1;
            if (row.outcome === 'FAIL') current.failures += 1;
            current.lastUsedAt = row.at || current.lastUsedAt;
            index.set(id, current);
        }
    }
    return { index, unreadable };
}
function ageDays(record, now = Date.now()) {
    const date = record.updatedAt || record.createdAt || null;
    if (!date) return null;
    const t = Date.parse(date);
    return Number.isFinite(t) ? Math.max(0, (now - t) / 86400000) : null;
}
function quality(root) {
    const rs = records(root),
        usage = usageIndex(root);
    const usageById = usage.index;
    const recurrence = new Map();
    rs.forEach((r) => {
        if (r.fingerprint) recurrence.set(r.fingerprint, (recurrence.get(r.fingerprint) || 0) + 1);
    });
    const items = rs.map((r) => {
        const u = usageById.get(r.id) || { uses: 0, successes: 0, failures: 0, lastUsedAt: null };
        const rec = r.fingerprint ? recurrence.get(r.fingerprint) || 1 : 1;
        const usefulness = Math.min(
            1,
            u.successes * 0.2 +
                Math.min(u.uses, 5) * 0.1 +
                (r.confidence === 'high' ? 0.2 : r.confidence === 'medium' ? 0.1 : 0) +
                (rec > 1 ? 0.2 : 0),
        );
        const age = ageDays(r);
        const stale =
            r.status === 'active' &&
            age !== null &&
            age >= CONFIG.decay.staleAfterDays &&
            usefulness < CONFIG.decay.minimumUsefulness;
        const invalid = r.status === 'invalid';
        return {
            id: r.id,
            file: path.relative(root, r.file),
            type: r.type,
            scope: r.scope,
            status: r.status,
            confidence: r.confidence,
            recurrence: rec,
            usefulness: Number(usefulness.toFixed(3)),
            uses: u.uses,
            successes: u.successes,
            failures: u.failures,
            ageDays: age === null ? null : Number(age.toFixed(2)),
            stale,
            invalid,
        };
    });
    const active = items.filter((x) => x.status === 'active');
    const averageUsefulness = items.length
        ? items.reduce((s, x) => s + x.usefulness, 0) / items.length
        : 0;
    return {
        schemaVersion: 1,
        engine: CONFIG.engine,
        summary: {
            records: items.length,
            active: active.length,
            stale: items.filter((x) => x.stale).length,
            invalid: items.filter((x) => x.invalid).length,
            unreadableUsageRecords: usage.unreadable.length,
            averageUsefulness: Number(averageUsefulness.toFixed(3)),
        },
        unreadableUsageRecords: usage.unreadable,
        items,
    };
}
function use(root, memoryIds, outcome = 'UNKNOWN', task = '') {
    const ids = Array.from(new Set(memoryIds || [])).filter(Boolean);
    const entry = { schemaVersion: 1, at: new Date().toISOString(), task, outcome, memoryIds: ids };
    append(root, USAGE_FILE, entry);
    append(root, FEEDBACK_FILE, { ...entry, event: 'memory-use' });
    return entry;
}
function decay(root, now = Date.now()) {
    const q = quality(root),
        changed = [];
    for (const item of q.items.filter((x) => x.stale)) {
        const abs = path.join(root, item.file);
        if (!fs.existsSync(abs)) continue;
        let raw = fs.readFileSync(abs, 'utf8');
        raw = raw.replace(/^status:\s*active$/m, 'status: stale');
        if (!/^staleAt:/m.test(raw))
            raw = raw.replace(/^(---)$/m, `staleAt: ${new Date(now).toISOString()}\n$1`);
        fs.writeFileSync(abs, raw);
        changed.push(item.id);
    }
    return { schemaVersion: 1, changed, count: changed.length };
}
function invalidate(root, id, reason = 'manual invalidation') {
    const r = records(root).find((x) => x.id === id);
    if (!r) throw new Error(`memory record not found: ${id}`);
    let raw = fs.readFileSync(r.file, 'utf8');
    raw = raw.replace(/^status:\s*[^\n]+$/m, 'status: invalid');
    if (/^invalidatedAt:/m.test(raw))
        raw = raw.replace(/^invalidatedAt:\s*.*$/m, `invalidatedAt: ${new Date().toISOString()}`);
    else
        raw = raw.replace(
            /^(---)$/m,
            `invalidatedAt: ${new Date().toISOString()}\ninvalidatedReason: ${reason.replace(/\n/g, ' ')}\n$1`,
        );
    fs.writeFileSync(r.file, raw);
    append(root, FEEDBACK_FILE, {
        schemaVersion: 1,
        at: new Date().toISOString(),
        event: 'memory-invalidated',
        memoryId: id,
        reason,
    });
    return { id, status: 'invalid', reason };
}
function main() {
    const [command, ...args] = process.argv.slice(2);
    const root = path.resolve(
        (args.find((a) => a.startsWith('--project=')) || '').slice(10) || process.cwd(),
    );
    if (command === 'quality') {
        const q = quality(root);
        console.log(
            args.includes('--json')
                ? JSON.stringify(q, null, 2)
                : `Memory quality: ${q.summary.records} records, avg usefulness=${q.summary.averageUsefulness}, stale=${q.summary.stale}, invalid=${q.summary.invalid}`,
        );
        return;
    }
    if (command === 'use') {
        const ids = (args.find((a) => a.startsWith('--ids=')) || '')
            .slice(6)
            .split(',')
            .filter(Boolean);
        const outcome = (args.find((a) => a.startsWith('--outcome=')) || '--outcome=UNKNOWN').slice(
            9,
        );
        const task = (args.find((a) => a.startsWith('--task=')) || '').slice(7);
        console.log(JSON.stringify(use(root, ids, outcome, task), null, 2));
        return;
    }
    if (command === 'decay') {
        console.log(JSON.stringify(decay(root), null, 2));
        return;
    }
    if (command === 'invalidate') {
        const id = (args.find((a) => a.startsWith('--id=')) || '').slice(5);
        const reason = (
            args.find((a) => a.startsWith('--reason=')) || '--reason=manual invalidation'
        ).slice(9);
        if (!id)
            throw new Error('Usage: memory-quality.js invalidate --id=<memory-id> [--reason=...]');
        console.log(JSON.stringify(invalidate(root, id, reason), null, 2));
        return;
    }
    throw new Error('Usage: memory-quality.js <quality|use|decay|invalidate>');
}
if (require.main === module) {
    try {
        main();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
}
module.exports = { quality, use, decay, invalidate, parse, records };
