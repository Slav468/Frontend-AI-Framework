#!/usr/bin/env node
// memory.js — deterministic FAIF v2 memory manager.
// Usage:
//   node scripts/memory.js init
//   node scripts/memory.js validate
//   node scripts/memory.js query "zustand state"
//   node scripts/memory.js query "authentication" --limit 5 --json

const fs = require('node:fs');
const path = require('node:path');
const { resolveLayerRoot } = require('./agent-paths');

const ROOT = path.resolve(__dirname, '..');
const MEMORY_ROOT = path.join(resolveLayerRoot() || ROOT, 'memory');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'memory-v2.json'), 'utf8'));

function walk(dir) {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const p = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : [];
    });
}

function parseRecord(file) {
    const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (!text.startsWith('---\n')) return { file, valid: false, errors: ['missing frontmatter'] };
    const end = text.indexOf('\n---', 4);
    if (end === -1) return { file, valid: false, errors: ['unterminated frontmatter'] };
    const fm = {};
    let listKey = null;
    for (const line of text.slice(4, end).split('\n')) {
        // A bare `tags:` opens a list. It has to be recognised before the scalar
        // pattern below, which matches it too — as a key with an empty value — and
        // continues. That left fm.tags as the empty string and made the list branch
        // below dead code, so no tag in the repository ever reached the scorer.
        if (/^tags:\s*$/.test(line)) {
            fm.tags = [];
            listKey = 'tags';
            continue;
        }
        const scalar = line.match(/^(\w+):\s*(.*)$/);
        if (scalar) {
            fm[scalar[1]] = scalar[2].replace(/^['"]|['"]$/g, '');
            listKey = null;
            continue;
        }
        const item = line.match(/^\s+-\s*(.+)$/);
        if (item && listKey) (fm[listKey] ||= []).push(item[1].replace(/^['"]|['"]$/g, ''));
    }
    const errors = [];
    for (const key of ['id', 'type', 'scope', 'priority', 'confidence', 'status'])
        if (!fm[key]) errors.push(`missing ${key}`);
    if (fm.scope && !CONFIG.scopes.includes(fm.scope)) errors.push(`invalid scope: ${fm.scope}`);
    if (fm.confidence && !CONFIG.confidence.includes(fm.confidence))
        errors.push(`invalid confidence: ${fm.confidence}`);
    return { file, valid: errors.length === 0, errors, ...fm, body: text.slice(end + 4).trim() };
}

function score(record, query) {
    const q = query.toLowerCase();
    const hay =
        `${record.id} ${record.type} ${record.scope} ${record.priority} ${(record.tags || []).join(' ')} ${record.body}`.toLowerCase();
    const words = q.split(/[^a-zа-я0-9_-]+/i).filter((w) => w.length >= 3);
    let points = 0;
    for (const word of words) {
        if (hay.includes(word)) points += 4;
        if ((record.tags || []).some((tag) => tag.toLowerCase() === word)) points += 4;
    }
    if (record.scope === 'project') points += 2;
    if (record.confidence === 'high') points += 2;
    if (record.priority === 'critical') points += 3;
    else if (record.priority === 'high') points += 2;
    return points;
}

function init() {
    const dirs = ['project', 'decisions', 'lessons', 'history'].map((x) =>
        path.join(MEMORY_ROOT, x),
    );
    dirs.forEach((dir) => fs.mkdirSync(dir, { recursive: true }));
    console.log(`Memory initialized: ${path.relative(ROOT, MEMORY_ROOT)}`);
}

function validate() {
    const files = walk(MEMORY_ROOT).filter(
        (file) => path.basename(file).toLowerCase() !== 'readme.md',
    );
    const records = files.map(parseRecord);
    const errors = records.flatMap((r) =>
        r.errors.map((e) => `${path.relative(ROOT, r.file)}: ${e}`),
    );
    if (errors.length) {
        console.error(errors.join('\n'));
        process.exitCode = 1;
        return;
    }
    console.log(`Memory valid: ${records.length} records`);
}

function query(args) {
    const queryText = args
        .filter((x) => !x.startsWith('--'))
        .join(' ')
        .trim();
    if (!queryText)
        throw new Error('Usage: node scripts/memory.js query "search terms" [--limit N] [--json]');
    const limitIndex = args.indexOf('--limit');
    const limit = limitIndex !== -1 ? Number(args[limitIndex + 1]) : CONFIG.defaultLimit;
    const json = args.includes('--json');
    const results = walk(MEMORY_ROOT)
        .map(parseRecord)
        .filter((r) => r.valid)
        .map((r) => ({ ...r, score: score(r, queryText) }))
        .filter((r) => r.score >= CONFIG.minimumScore)
        .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
        .slice(0, Number.isFinite(limit) ? limit : CONFIG.defaultLimit);
    const clean = results.map(({ file, body, ...r }) => ({
        file: path.relative(ROOT, file),
        ...r,
        excerpt: body.replace(/\s+/g, ' ').slice(0, 220),
    }));
    if (json) console.log(JSON.stringify(clean, null, 2));
    else
        clean.forEach((r, i) =>
            console.log(
                `${i + 1}. ${r.id} [${r.type}/${r.scope}] score=${r.score}\n   ${r.excerpt}`,
            ),
        );
}

function main() {
    const [command, ...args] = process.argv.slice(2);
    if (command === 'init') return init();
    if (command === 'validate') return validate();
    if (command === 'query') return query(args);
    console.error('Usage: node scripts/memory.js <init|validate|query>');
    process.exit(1);
}

try {
    main();
} catch (error) {
    console.error(error.message);
    process.exit(1);
}
