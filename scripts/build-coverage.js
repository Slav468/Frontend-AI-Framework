// build-coverage.js — generate an HTML coverage dashboard.
//
// This script consumes the same reachability + token-budget analysis that
// `coverage.js` performs and renders an interactive HTML report:
//
//   - a layer inventory pie/bar (file counts)
//   - a reachability summary (wired vs orphan skills)
//   - a per-trigger token-budget table (sortable, colour-coded)
//   - a list of orphan skills (if any)
//
// The output is written to `docs/coverage-report.html` so it can be opened
// directly in a browser or served from the repo root.
//
// Usage:
//   node scripts/build-coverage.js            # -> docs/coverage-report.html
//   node scripts/build-coverage.js --open     # ... and attempt to open in the default browser
//   node scripts/build-coverage.js --out <path>  # custom output path
//
// Exit 0 always (generation never fails the build; run `coverage.js --check`
// in CI for a hard gate).

const fs = require('fs');
const path = require('path');
const os = require('os');

const root = path.resolve(__dirname, '..');
const LAYERS = [
    'policies',
    'triggers',
    'context',
    'commands',
    'rules',
    'standards',
    'personas',
    'skills',
    'workflows',
    'playbooks',
    'templates',
    'snippets',
    'checklists',
    'examples',
    'prompts',
    'docs',
    'adapters',
];
const SKILLS_META = new Set(['README.md', 'CONTRACT.md']);
const DEFAULT_BUDGET_TOKENS = 35000;
const ORPHAN_ALLOWLIST = new Map(); // kept in sync with coverage.js

function hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h << 5) - h + str.charCodeAt(i);
    return (h >>> 0).toString(36).padStart(6, '0');
}

function countFiles(dir) {
    if (!fs.existsSync(dir)) return 0;
    let n = 0;
    (function walk(d) {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            if (e.isDirectory() && (e.name === 'node_modules' || e.name === '.git')) continue;
            const p = path.join(d, e.name);
            if (e.isDirectory()) walk(p);
            else n++;
        }
    })(dir);
    return n;
}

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
};

const { parseInclude, fileTokens } = require('./shared/layout-parse');

function walk(dir, arr, rootDir) {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) walk(path.join(dir, e.name), arr, rootDir);
        else if (e.name.endsWith('.md'))
            arr.push(path.relative(rootDir, path.join(dir, e.name)).replace(/\\/g, '/'));
    }
}

// ------------------------------------------------- gather data

const layerCounts = {};
for (const layer of LAYERS) layerCounts[layer] = countFiles(path.join(root, layer));

const skills = [];
walk(path.join(root, 'skills'), skills, path.join(root, 'skills'));
const skillSet = new Set(
    skills.filter((f) => !SKILLS_META.has(f)).map((f) => f.replace(/\.md$/, '')),
);

const triggers = fs
    .readdirSync(path.join(root, 'triggers'))
    .filter((f) => f.endsWith('.yaml'))
    .sort();

const rows = [];
const wired = new Set();

for (const t of triggers) {
    const yaml = fs.readFileSync(path.join(root, 'triggers', t), 'utf8');
    const include = parseInclude(yaml, layouts);
    const budgetMatch = yaml.match(/^#\s*budget:\s*(\d+)\s*$/m);
    const budget = budgetMatch ? Number(budgetMatch[1]) : DEFAULT_BUDGET_TOKENS;
    let tokens = 0;
    const counts = {};
    for (const section of Object.keys(include)) {
        const dirs = layouts.root[section];
        counts[section] = include[section].length || 0;
        for (const ref of include[section]) {
            const hit = dirs
                .map((d) => path.join(root, d, ref + '.md'))
                .find((p) => fs.existsSync(p));
            tokens += hit ? fileTokens(hit) : 0;
            if (section === 'skills') wired.add(ref);
        }
    }
    const anySkills = !!include.skills && include.skills.length > 0;
    if (anySkills) {
        const contract = path.join(root, 'skills', 'CONTRACT.md');
        if (fs.existsSync(contract)) tokens += fileTokens(contract);
    }
    rows.push({ name: t.replace(/\.yaml$/, ''), tokens, budget, counts });
}

const orphans = [...skillSet].filter((s) => !wired.has(s)).sort();
const totalTokens = rows.reduce((a, r) => a + r.tokens, 0);
const overBudget = rows.filter((r) => r.tokens > r.budget);

// ------------------------------------------------- render HTML

function esc(s) {
    return String(s).replace(
        /[&<>"']/g,
        (c) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[c],
    );
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const generated = new Date().toISOString();

function colorForName(name) {
    const h = hash(name);
    const r = parseInt(h.slice(0, 2), 36) % 256;
    const g = parseInt(h.slice(2, 4), 36) % 256;
    const b = parseInt(h.slice(4, 6), 36) % 256;
    return `rgb(${r},${g},${b})`;
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Frontend AI Framework — Coverage Dashboard</title>
  <style>
    :root {
      --bg: #0f1117;
      --card: #1a1d27;
      --border: #2d3240;
      --text: #e4e7eb;
      --muted: #8b9099;
      --accent: #4f9aff;
      --green: #2ecc71;
      --yellow: #f1c40f;
      --red: #e74c3c;
      --over-bg: #2a1a1a;
      --over-border: #5a2a2a;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      padding: 24px;
    }
    h1 { font-size: 1.8rem; margin: 0 0 4px; }
    h2 { font-size: 1.3rem; margin: 24px 0 12px; border-bottom: 1px solid var(--border); padding-bottom: 4px; }
    .sub { color: var(--muted); font-size: 0.9rem; margin-bottom: 20px; }
    .grid { display: grid; gap: 16px; }
    @media(min-width: 1024px) { .grid { grid-template-columns: repeat(3, 1fr); } }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
    }
    .stat { font-size: 2rem; font-weight: 700; }
    .stat-label { color: var(--muted); font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; }
    .pill {
      display: inline-block; padding: 2px 8px; border-radius: 12px;
      font-size: 0.75rem; font-weight: 600;
    }
    .pill-ok { background: rgba(46,204,113,0.15); color: var(--green); }
    .pill-warn { background: rgba(241,196,15,0.15); color: var(--yellow); }
    .pill-over { background: rgba(231,76,60,0.15); color: var(--red); }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; }
    td.num { text-align: right; font-variant-numeric: tabular-nums; }
    .bar-bg { background: var(--border); border-radius: 4px; height: 8px; margin-top: 4px; overflow: hidden; }
    .bar-fill { height: 100%; background: var(--accent); }
    .bar-fill.over { background: var(--red); }
    .tag { display:inline-block; padding:2px 6px; border-radius:3px; font-size:0.75rem; background:rgba(255,255,255,0.05); margin-right:4px; }
    .orphan { color: var(--red); }
    .footer { margin-top: 32px; color: var(--muted); font-size: 0.8rem; }
    a { color: var(--accent); }
  </style>
</head>
<body>
  <h1>Framework Coverage Dashboard</h1>
  <div class="sub">Framework v${esc(pkg.version)} • Generated ${esc(new Date(generated).toLocaleString())}</div>

  <div class="grid">
    <div class="card">
      <div class="stat-label">Layers</div>
      <div class="stat">${LAYERS.filter((l) => layerCounts[l] > 0).length}/${LAYERS.length}</div>
      <div class="sub">with content</div>
    </div>
    <div class="card">
      <div class="stat-label">Reachability</div>
      <div class="stat">${Math.round(((skillSet.size - orphans.length) / Math.max(skillSet.size, 1)) * 100)}%</div>
      <div class="sub">${skillSet.size - orphans.length}/${skillSet.size} skills wired</div>
    </div>
    <div class="card">
      <div class="stat-label">Triggers</div>
      <div class="stat" style="color:${overBudget.length ? 'var(--red)' : 'var(--green)'}">${triggers.length}</div>
      <div class="sub">${overBudget.length} over budget</div>
    </div>
  </div>

  <h2>Layer Inventory</h2>
  <table>
    <thead><tr><th>Layer</th><th>Files</th></tr></thead>
    <tbody>
      ${LAYERS.map((l) => `<tr><td>${esc(l)}</td><td class="num">${layerCounts[l]}</td></tr>`).join('')}
    </tbody>
  </table>

  <h2>Per-Trigger Token Budget</h2>
  <table id="trigger-table">
    <thead>
      <tr>
        <th>Trigger</th>
        <th>Tokens</th>
        <th>Budget</th>
        <th>Status</th>
        <th>Includes</th>
      </tr>
    </thead>
    <tbody>
      ${rows
          .map((r) => {
              const pct = Math.min((r.tokens / r.budget) * 100, 100);
              const status =
                  r.tokens > r.budget
                      ? '<span class="pill pill-over">OVER</span>'
                      : r.tokens > r.budget * 0.8
                        ? '<span class="pill pill-warn">WARN</span>'
                        : '<span class="pill pill-ok">OK</span>';
              const includes = Object.entries(r.counts)
                  .map(([k, v]) => (v > 0 ? `<span class="tag">${esc(k)}:${v}</span>` : ''))
                  .join('');
              return `<tr>
          <td>${esc(r.name)}</td>
          <td class="num">${r.tokens.toLocaleString()}</td>
          <td class="num">${r.budget.toLocaleString()}</td>
          <td>${status}</td>
          <td>${includes || '<span style="color:var(--muted)">—</span>'}</td>
        </tr>`;
          })
          .join('')}
    </tbody>
  </table>

  ${
      orphans.length
          ? `<h2 class="orphan">Orphan Skills (${orphans.length})</h2>
       <table>
         <thead><tr><th>Skill</th><th>Action</th></tr></thead>
         <tbody>
           ${orphans
               .map(
                   (o) => `<tr>
             <td>${esc(o)}</td>
             <td><span class="pill pill-warn">needs wiring</span></td>
           </tr>`,
               )
               .join('')}
         </tbody>
       </table>`
          : '<h2>Orphan Skills</h2><p style="color:var(--green)">✓ All skills are reachable by at least one trigger.</p>'
  }

  <div class="footer">
    Framework version: ${esc(pkg.version)} · ${triggers.length} triggers · ${skillSet.size} skills · ${totalTokens.toLocaleString()} total included tokens · Generated by build-coverage.js
  </div>
</body>
</html>
`;

let outDir;
if (process.argv.includes('--out')) {
    const idx = process.argv.indexOf('--out');
    outDir = path.resolve(process.argv[idx + 1]);
} else {
    outDir = path.resolve(root, 'docs');
}
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'coverage-report.html');
fs.writeFileSync(outPath, html);

console.log(`coverage dashboard written: ${outPath}`);
console.log(`  skills: ${skillSet.size} (${orphans.length} orphans)`);
console.log(`  triggers: ${triggers.length} (${overBudget.length} over budget)`);

if (process.argv.includes('--open')) {
    const cmd =
        os.platform() === 'win32' ? 'start' : os.platform() === 'darwin' ? 'open' : 'xdg-open';
    const { spawn } = require('child_process');
    const target = os.platform() === 'win32' ? [outPath] : [outPath];
    spawn(cmd, target, { detached: true });
}

process.exit(0);
