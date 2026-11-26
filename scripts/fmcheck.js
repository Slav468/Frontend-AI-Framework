const fs = require('fs');
const path = require('path');

const { parseFrontmatter } = require('./shared/frontmatter');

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
  // Read by the shared parser, as the exporters read it: a description that
  // is empty, a bare block indicator or a list fails here, not in the export.
  const description = fm && parseFrontmatter(t).description;
  const hasDesc = typeof description === 'string' && description.trim() !== '';
  // A line that is neither a key, nor indented, nor blank is a continuation
  // written at column 0: invalid YAML whose first line alone is what every
  // parser reads, so the description silently loses its tail (GAP-20261125-005).
  let strayLine = false;
  if (fm) {
    for (const line of fm[1].split('\n')) {
      if (line === '' || /^\s/.test(line) || /^[\w-]+:/.test(line)) continue;
      strayLine = true;
      break;
    }
  }
  const tierM = fm && fm[1].match(/^tier:\s*(\S+)/m);
  const tier = tierM ? tierM[1] : 'extended';
  if (tier === 'core') core++;
  let tierOk = true;
  if (tierM && !VALID_TIERS.includes(tierM[1])) tierOk = false;
  if (!hasName || !hasDesc || !tierOk || strayLine) {
    console.log('bad fm:', path.basename(f), {
      name: hasName,
      desc: hasDesc,
      tier: tierOk ? tier : tierM[1],
      strayLine,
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
