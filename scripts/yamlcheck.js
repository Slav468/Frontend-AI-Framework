const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'triggers');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.yaml'));
let missing = 0;
for (const f of files) {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    const hasName = /^name:\s*\S/m.test(t);
    const hasMatch = /^match:/m.test(t);
    const hasInclude = /^include:/m.test(t);
    if (!hasName || !hasMatch || !hasInclude) {
        console.log('MISSING in ' + f + ':', {
            name: hasName,
            match: hasMatch,
            include: hasInclude,
        });
        missing++;
    }
}
console.log('trigger yamls checked:', files.length, 'missing:', missing);
process.exit(missing ? 1 : 0);
