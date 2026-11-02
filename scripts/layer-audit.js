#!/usr/bin/env node
// layer-audit — semantic similarity audit across FAIF content layers.
// Informational by default; --check fails only when an explicit threshold is crossed.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const layers = ['checklists', 'playbooks', 'workflows', 'commands', 'skills', 'standards', 'rules'];
const pairs = [
    ['workflows', 'playbooks'],
    ['workflows', 'commands'],
    ['playbooks', 'commands'],
    ['playbooks', 'checklists'],
    ['workflows', 'checklists'],
    ['skills', 'standards'],
    ['rules', 'standards'],
];
const threshold =
    Number((process.argv.find((a) => a.startsWith('--threshold=')) || '').split('=')[1]) || 0.72;
function walk(dir, out = []) {
    if (!fs.existsSync(dir)) return out;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, out);
        else if (e.name.endsWith('.md') && e.name !== 'README.md') out.push(p);
    }
    return out;
}
function tokens(file) {
    const raw = fs
        .readFileSync(file, 'utf8')
        .replace(/^---\n[\s\S]*?\n---\n/, '')
        .replace(/```[\s\S]*?```/g, ' ');
    return new Set(
        raw
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, ' ')
            .split(/\s+/)
            .filter((w) => w.length >= 4),
    );
}
function jaccard(a, b) {
    let inter = 0;
    for (const x of a) if (b.has(x)) inter++;
    const union = a.size + b.size - inter;
    return union ? inter / union : 0;
}
const byLayer = {};
for (const l of layers)
    byLayer[l] = walk(path.join(root, l)).map((p) => ({
        p,
        rel: path.relative(root, p).replace(/\\/g, '/'),
        sig: tokens(p),
    }));
const findings = [];
for (const [a, b] of pairs) {
    for (const x of byLayer[a])
        for (const y of byLayer[b]) {
            const s = jaccard(x.sig, y.sig);
            if (s >= threshold) findings.push({ a: x.rel, b: y.rel, score: s });
        }
}
findings.sort((a, b) => b.score - a.score);
console.log(`layer-audit: ${findings.length} cross-layer similarity candidates at >= ${threshold}`);
findings.slice(0, 80).forEach((f) => console.log(` - ${f.score.toFixed(2)}  ${f.a}  <->  ${f.b}`));
if (!findings.length) console.log('OK: no high-similarity cross-layer candidates.');
if (process.argv.includes('--check') && findings.length) process.exit(1);
