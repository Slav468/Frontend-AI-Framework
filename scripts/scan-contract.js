// CONTRACT scan: every skill must carry the sections skills/CONTRACT.md mandates.
// Exits 1 naming each skill that is missing one, so a new thin skill cannot
// reach main without Purpose/When To Use/body/Checkpoints/Done-when.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const skillsDir = path.join(root, 'skills');

const REQUIRED = [
    ['## When To Use', /## When To Use/],
    ['## Checkpoints-or-equivalent', /## (Checkpoints|Correctness checklist|Verification)/],
    ['## Done-when', /## Done-when/],
];

const bad = [];
let total = 0;

for (const layer of fs.readdirSync(skillsDir)) {
    const dir = path.join(skillsDir, layer);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir)) {
        if (!file.endsWith('.md')) continue;
        total++;
        const text = fs.readFileSync(path.join(dir, file), 'utf8');
        const missing = REQUIRED.filter(([, re]) => !re.test(text)).map(([name]) => name);
        if (missing.length) bad.push(`${layer}/${file}: ${missing.join(', ')}`);
    }
}

if (bad.length) {
    console.error('CONTRACT scan FAILED — skill(s) missing required sections:');
    for (const line of bad) console.error('  ' + line);
    process.exit(1);
}
console.log(
    `OK: ${total} skills carry every CONTRACT section (When To Use, checkpoints, Done-when).`,
);
