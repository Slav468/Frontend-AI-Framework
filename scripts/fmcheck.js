const fs = require('fs');
const path = require('path');

const files = [];
(function walk(d) {
    fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith('.md') && e.name !== 'README.md') files.push(p);
    });
})('skills');

const VALID_TIERS = ['core', 'extended'];
let bad = 0;
let core = 0;
for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8');
    const t = raw.replace(/\r\n/g, '\n');
    const fm = t.match(/^---\n([\s\S]*?)\n---/);
    const hasName = fm && /^name:/m.test(fm[1]);
    // non-empty value required: a bare "description:" previously slipped through
    const hasDesc = fm && /^description:\s*\S/m.test(fm[1]);
    const tierM = fm && fm[1].match(/^tier:\s*(\S+)/m);
    const tier = tierM ? tierM[1] : 'extended';
    if (tier === 'core') core++;
    let tierOk = true;
    if (tierM && !VALID_TIERS.includes(tierM[1])) tierOk = false;
    if (!hasName || !hasDesc || !tierOk) {
        console.log('bad fm:', path.basename(f), {
            name: hasName,
            desc: hasDesc,
            tier: tierOk ? tier : tierM[1],
        });
        bad++;
    }
}
console.log(
    'skills checked:',
    files.length,
    `(tier: core ${core}, extended ${files.length - core})`,
    'bad fm:',
    bad,
);
process.exit(bad ? 1 : 0);
