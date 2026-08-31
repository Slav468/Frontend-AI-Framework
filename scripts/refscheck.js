const fs = require('fs'), path = require('path');

// refscheck — verify that every include ref in triggers/*.yaml resolves
// against the layer directories (run alongside fmcheck/mdcheck/yamlcheck).
//
// Usage: node scripts/refscheck.js [targetDir] [layout]
//   targetDir — directory containing triggers/ (default: '.')
//   layout    — 'root' (framework repo, default) or 'cline' (installed
//               .cline copy where policies live under rules/policies and
//               commands under prompts/commands)

const layouts = {
  root: {
    policies: ['policies'],
    rules: ['rules'],
    skills: ['skills'],
    standards: ['standards'],
    persona: ['personas'],
    personas: ['personas'],
    workflows: ['workflows'],
    commands: ['commands'],
  },
  cline: {
    // Cline layout tolerates both the repo root layout (policies/, commands/)
    // and an installed copy (rules/policies, prompts/commands) — so
    // `validate:cline` passes whether run from the repo or against a copy.
    policies: ['rules/policies', 'policies'],
    rules: ['rules'],
    skills: ['skills'],
    standards: ['standards'],
    persona: ['personas'],
    personas: ['personas'],
    workflows: ['workflows'],
    commands: ['prompts/commands', 'commands'],
  },
};

const target = process.argv[2] || '.';
const layoutName = process.argv[3] || 'root';
const sectionDirs = layouts[layoutName];
if (!sectionDirs) {
  console.log(`unknown layout: ${layoutName} (expected: ${Object.keys(layouts).join(', ')})`);
  process.exit(1);
}

function existsAny(ref, dirs) {
  const bases = ['', '.md', '.yaml'];
  for (const d of dirs) for (const ext of bases) {
    if (fs.existsSync(path.join(target, d, ref + ext))) return path.join(d, ref + ext);
  }
  return null;
}

let total = 0, unresolved = [];
for (const t of fs.readdirSync(path.join(target, 'triggers'))) {
  const y = fs.readFileSync(path.join(target, 'triggers', t), 'utf8');
  const inc = y.slice(y.indexOf('include:'));
  // parse section blocks
  let section = null;
  for (const line of inc.split(/\r?\n/)) {
    const sec = line.match(/^\s{2}(\w+):\s*$/);
    if (sec) { section = sec[1]; continue; }
    const item = line.match(/^\s*-\s*(.+?)\s*$/);
    if (!item || !section || !sectionDirs[section]) continue;
    const ref = item[1].replace(/^["']|["']$/g, '');
    total++;
    const hit = existsAny(ref, sectionDirs[section]);
    if (!hit) unresolved.push(`${t} [${section}] ${ref}`);
  }
}
console.log('include refs checked:', total);
if (unresolved.length === 0) {
  console.log('OK: all trigger includes resolve.');
} else {
  console.log(`UNRESOLVED (${unresolved.length}):`);
  unresolved.forEach((x) => console.log(' - ' + x));
}
process.exit(unresolved.length ? 1 : 0);
