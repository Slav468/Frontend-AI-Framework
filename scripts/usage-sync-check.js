#!/usr/bin/env node
// usage-sync-check — verify RU/EN Usage docs have the same heading hierarchy.
// Translation may differ; hierarchy/order must not drift.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function headings(file) {
    const text = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
    return [...text.matchAll(/^(#{1,6})\s+.+?\s*$/gm)].map((m, i) => ({
        index: i + 1,
        level: m[1].length,
    }));
}
const ru = headings('USAGE.md'),
    en = headings('USAGE.en.md');
const max = Math.max(ru.length, en.length),
    diffs = [];
for (let i = 0; i < max; i++) {
    const a = ru[i],
        b = en[i];
    if (!a || !b || a.level !== b.level)
        diffs.push(`#${i + 1}: RU ${a?.level ?? 'missing'}, EN ${b?.level ?? 'missing'}`);
}
console.log(`usage-sync: RU ${ru.length} headings, EN ${en.length} headings`);
if (!diffs.length) {
    console.log('OK: USAGE.md and USAGE.en.md heading hierarchy is synchronized.');
    process.exit(0);
}
console.log('DRIFT:');
diffs.slice(0, 40).forEach((x) => console.log(' - ' + x));
process.exit(1);
