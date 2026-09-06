const fs = require('fs'), path = require('path');
const root = 'e:/PROJECTS/Frontend-AI-Framework';
process.chdir(root);

// ---- 1. Persona bindings ----
console.log('=== PERSONA BINDINGS ===');
const personas = fs.readdirSync('personas').filter(f => f.endsWith('.md') && f !== 'README.md');
const bindingCount = { skills: 0, adjacent: 0, rules: 0, standards: 0, behavior: 0 };
personas.forEach(f => {
  const fm = fs.readFileSync(path.join('personas', f), 'utf8').split('---')[1] || '';
  const cnt = k => {
    const m = fm.match(new RegExp('\\n' + k + ':\\n((?:\\s+-\\s.*\\n)+)'));
    return m ? m[1].split('\n').filter(l => l.trim().startsWith('-')).length : 0;
  };
  const s = cnt('skills'), a = cnt('adjacent'), r = cnt('rules'), st = cnt('standards'), b = cnt('behavior');
  ['skills', 'adjacent', 'rules', 'standards', 'behavior'].forEach(k => bindingCount[k] += cnt(k));
  const flags = [];
  if (s === 0) flags.push('NO-SKILLS');
  if (r === 0) flags.push('NO-RULES');
  if (st === 0) flags.push('no-standards');
  if (b === 0) flags.push('no-behavior');
  console.log(f.replace('.md', '').padEnd(32), `skills:${s} adjacent:${a} rules:${r} standards:${st} behavior:${b}`, flags.join(' '));
});
console.log('TOTALS:', JSON.stringify(bindingCount));

// ---- 2. Orphans per layer ----
const refs = { skills: new Set(), rules: new Set(), standards: new Set(), workflows: new Set(), policies: new Set(), commands: new Set(), playbooks: new Set() };
function scan(d) {
  fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) scan(p);
    else if (/\.(md|yaml)$/.test(e.name)) {
      fs.readFileSync(p, 'utf8').split('\n').forEach(l => {
        for (const k of Object.keys(refs)) {
          const re = new RegExp(k + '/[a-zA-Z0-9_-]+(\\.md)?', 'g');
          const m = l.match(re);
          if (m) m.forEach(x => refs[k].add(x.replace(/\.md$/, '')));
        }
      });
    }
  });
}
['triggers', 'personas', 'commands', 'workflows', 'policies', 'docs'].forEach(d => fs.existsSync(d) && scan(d));

function files(d) {
  let r = [];
  (function w(x) {
    fs.readdirSync(x, { withFileTypes: true }).forEach(e => {
      const p = path.join(x, e.name);
      e.isDirectory() ? w(p) : (e.name.endsWith('.md') && r.push(path.relative('.', p).replace(/\\/g, '/').replace(/\.md$/, '')));
    });
  })(d);
  return r;
}

console.log('\n=== ORPHANS (not referenced anywhere) ===');
for (const [k, dir] of [['skills', 'skills'], ['rules', 'rules'], ['standards', 'standards'], ['workflows', 'workflows'], ['policies', 'policies'], ['commands', 'commands'], ['playbooks', 'playbooks']]) {
  const all = files(dir).filter(f => { const b = f.split('/').pop(); return b !== 'README' && b !== 'CONTRACT' && b !== 'INDEX'; });
  const orphan = all.filter(f => { const set = refs[k]; let hit = false; set.forEach(r => { if (f === r || f.startsWith(r + '/')) hit = true; }); return !hit && !f.includes('orphan'); });
  console.log(k.toUpperCase() + ': total ' + all.length + ' | referenced ' + (all.length - orphan.length) + ' | ORPHANS ' + orphan.length);
  orphan.forEach(o => console.log('   -', o));
}
