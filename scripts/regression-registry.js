#!/usr/bin/env node
// FAIF Regression Registry + Decision Reconciliation v2.11.
// Keeps recurring regression evidence, conflicts, targeted validation profiles,
// and ADR reconciliation explicit. It never silently creates or accepts ADRs.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'regression-registry-v2.json'), 'utf8'));

function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function slug(s) { return norm(s).toLowerCase().replace(/[^a-z0-9а-яё]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'record'; }
function hash(s) { return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 12); }
function registryDir(root) { return path.join(root, CONFIG.registryRoot); }
function registryFile(root) { return path.join(registryDir(root), CONFIG.registryFile); }
function walkMd(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkMd(p));
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}
function parseFrontmatter(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  const fm = {};
  if (match) for (const line of match[1].split('\n')) {
    const m = line.match(/^(\w+):\s*(.*)$/);
    if (m) fm[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  const title = (text.match(/^#\s+(.+)$/m) || [])[1] || path.basename(file, '.md');
  return { file, text, frontmatter: fm, title: norm(title) };
}
function readMemory(root) {
  return walkMd(path.join(root, CONFIG.memoryRoot)).map(parseFrontmatter);
}
function readCandidates(root) {
  return walkMd(path.join(root, CONFIG.candidateRoot)).map(parseFrontmatter);
}
function readAdrs(root) {
  return walkMd(path.join(root, CONFIG.adrRoot)).filter(x => path.basename(x) !== 'template.md').map(parseFrontmatter);
}
function findAdrIndex(root) {
  const file = path.join(root, CONFIG.adrIndex);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}
function recordKey(r) {
  const explicit = r.frontmatter.fingerprint;
  if (explicit) return explicit;
  const body = norm(r.text.replace(/^---[\s\S]*?---\n/, '')).toLowerCase();
  return `${r.frontmatter.type || 'unknown'}:${hash(body)}`;
}
function extractIssueRecords(root) {
  return [...readMemory(root), ...readCandidates(root)].filter(r => ['lesson', 'known-issue'].includes(r.frontmatter.type));
}
function classifyProfile(record) {
  const hay = `${record.title} ${record.text}`.toLowerCase();
  const profiles = [];
  const map = [
    ['authentication', /auth|login|logout|session|permission|role|middleware/],
    ['routing', /route|router|navigation|redirect|middleware/],
    ['forms', /form|input|select|dropdown|validation/],
    ['ui', /component|button|modal|dropdown|render|visual|accessib/],
    ['state', /state|zustand|redux|context|store|query cache/],
    ['api', /api|fetch|request|endpoint|graphql|mutation/],
    ['styling', /css|scss|style|tailwind|responsive|layout/],
  ];
  for (const [name, re] of map) if (re.test(hay)) profiles.push(name);
  return profiles.length ? profiles : ['regression'];
}
function buildRegistry(root) {
  const records = extractIssueRecords(root);
  const groups = new Map();
  for (const r of records) {
    const key = recordKey(r);
    const row = groups.get(key) || { fingerprint: key, title: r.title, occurrences: 0, sources: [], profiles: new Set(), confidence: 'medium', priority: 'medium' };
    row.occurrences++;
    row.sources.push(path.relative(root, r.file));
    for (const p of classifyProfile(r)) row.profiles.add(p);
    if (r.frontmatter.confidence === 'high') row.confidence = 'high';
    if (r.frontmatter.priority === 'critical') row.priority = 'critical';
    else if (r.frontmatter.priority === 'high' && row.priority !== 'critical') row.priority = 'high';
    groups.set(key, row);
  }
  const regressions = [...groups.values()].map(r => ({ ...r, profiles: [...r.profiles], recurring: r.occurrences >= CONFIG.recurrenceThreshold, targetedValidation: [...r.profiles].flatMap(p => CONFIG.validationProfiles[p] || []).filter((x, i, a) => a.indexOf(x) === i) }));
  const conflicts = detectConflicts(root);
  return {
    schemaVersion: 1,
    engine: CONFIG.engine,
    generatedAt: new Date().toISOString(),
    regressions: regressions.slice(0, CONFIG.maxFindings),
    conflicts: conflicts.slice(0, CONFIG.maxFindings),
    summary: {
      findings: regressions.length,
      recurring: regressions.filter(x => x.recurring).length,
      conflicts: conflicts.length,
      targetedProfiles: [...new Set(regressions.filter(x => x.recurring).flatMap(x => x.profiles))].slice(0, CONFIG.maxProfiles),
    }
  };
}
function decisionRecords(root) {
  return readMemory(root).filter(r => r.frontmatter.type === 'decision' && r.frontmatter.status === 'active');
}
function decisionSimilarity(a, b) {
  const aw = new Set((`${a.title} ${a.text}`.toLowerCase().match(/[a-z0-9а-яё]{4,}/gi) || []).filter(x => !['decision','candidate','project','status','accepted','active'].includes(x)));
  const bw = new Set((`${b.title} ${b.text}`.toLowerCase().match(/[a-z0-9а-яё]{4,}/gi) || []).filter(x => !['decision','candidate','project','status','accepted','active'].includes(x)));
  const common = [...aw].filter(x => bw.has(x));
  return common.length / Math.max(1, Math.min(aw.size || 1, bw.size || 1));
}
function detectConflicts(root) {
  const decisions = decisionRecords(root);
  const candidates = readCandidates(root).filter(r => ['decision', 'constraint'].includes(r.frontmatter.type));
  const all = [...decisions, ...candidates];
  const out = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j];
    const sim = decisionSimilarity(a, b);
    if (sim < 0.55) continue;
    const aText = a.text.toLowerCase(), bText = b.text.toLowerCase();
    const negA = /\b(?:reject|rejected|avoid|do not|don't|never|replace)\b/.test(aText);
    const negB = /\b(?:reject|rejected|avoid|do not|don't|never|replace)\b/.test(bText);
    if (negA !== negB || (a.frontmatter.type !== b.frontmatter.type && sim >= 0.7)) {
      out.push({ left: path.relative(root, a.file), right: path.relative(root, b.file), similarity: Number(sim.toFixed(2)), reason: 'overlapping decision/constraint evidence requires reconciliation' });
    }
  }
  return out;
}
function saveRegistry(root, report) {
  fs.mkdirSync(registryDir(root), { recursive: true });
  fs.writeFileSync(registryFile(root), JSON.stringify(report, null, 2) + '\n');
  return registryFile(root);
}
function reconcile(root, opts = {}) {
  const decisions = decisionRecords(root);
  const adrIndex = findAdrIndex(root);
  const adrs = readAdrs(root);
  const rows = [];
  for (const d of decisions) {
    const existing = adrs.find(a => a.frontmatter.source_decision === path.relative(root, d.file)) || adrs.find(a => a.title.toLowerCase() === d.title.toLowerCase());
    const inIndex = new RegExp(`\\[[^\\]]*${d.title.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}[^\\]]*\\]`, 'i').test(adrIndex);
    rows.push({ decision: path.relative(root, d.file), title: d.title, adr: existing ? path.relative(root, existing.file) : null, indexed: Boolean(existing && inIndex), action: existing ? 'verify-index' : 'create-adr' });
  }
  const conflicts = detectConflicts(root);
  if (opts.apply && conflicts.length) return { schemaVersion: 1, engine: CONFIG.engine, decisions: rows, applied: false, blockedByConflicts: conflicts };
  if (opts.apply) {
    const adrDir = path.join(root, CONFIG.adrRoot); fs.mkdirSync(adrDir, { recursive: true });
    let next = adrs.map(a => Number((path.basename(a.file).match(/^(\d{3})-/) || [0, 0])[1])).filter(Boolean).reduce((m, n) => Math.max(m, n), 0) + 1;
    for (const row of rows.filter(r => r.action === 'create-adr')) {
      const d = decisions.find(x => path.relative(root, x.file) === row.decision);
      const num = String(next++).padStart(3, '0');
      const filename = `${num}-${slug(d.title)}.md`;
      const dest = path.join(adrDir, filename);
      const body = `---\nsource_decision: ${row.decision}\nstatus: Accepted\n---\n\n# ADR-${num}: ${d.title}\n\n## Status\n\nAccepted\n\n## Context\n\nThis ADR reconciles accepted project decision memory with the architectural decision index.\n\nSource decision: \`${row.decision}\`\n\n## Decision\n\n${extractDecision(d.text)}\n\n## Consequences\n\nThis decision is now represented as an indexed ADR. Existing project constraints and implementation evidence remain authoritative within their configured precedence.\n`;
      fs.writeFileSync(dest, body);
      row.adr = path.relative(root, dest); row.action = 'created';
    }
    if (rows.some(r => r.adr && !r.indexed)) updateAdrIndex(root, rows);
  }
  return { schemaVersion: 1, engine: CONFIG.engine, decisions: rows, applied: Boolean(opts.apply) };
}
function extractDecision(text) {
  const m = text.match(/## Decision\s+([\s\S]*?)(?=\n## |$)/i);
  if (m) return norm(m[1]).replace(/^>.*$/gm, '').trim() || 'See source decision memory.';
  const body = text.replace(/^---[\s\S]*?---\n/, '').replace(/^#.*$/m, '').trim();
  return body.slice(0, 3000) || 'See source decision memory.';
}
function updateAdrIndex(root, rows) {
  const file = path.join(root, CONFIG.adrIndex);
  let text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '# Architectural Decision Records\n\n## Index\n\n| # | Title | Status |\n| --- | --- | --- |\n';
  for (const row of rows.filter(r => r.adr && (r.action === 'created' || r.action === 'verify-index'))) {
    const base = path.basename(row.adr);
    const num = base.slice(0, 3);
    const line = `| ${num} | [${row.title}](${base}) | Accepted |`;
    if (!text.includes(`](${base})`)) {
      const marker = /\| --- \| ---+ \| ---+ \|\n/;
      const match = text.match(marker);
      if (match) {
        const pos = match.index + match[0].length;
        text = text.slice(0, pos) + line + '\n' + text.slice(pos);
      } else text += `\n${line}\n`;
    }
  }
  fs.writeFileSync(file, text);
}
function validate(root) {
  const report = fs.existsSync(registryFile(root)) ? JSON.parse(fs.readFileSync(registryFile(root), 'utf8')) : buildRegistry(root);
  const problems = [];
  for (const r of report.regressions || []) if (r.recurring && !r.targetedValidation.length) problems.push(`recurring finding without validation profile: ${r.title}`);
  for (const c of report.conflicts || []) if (!c.left || !c.right) problems.push('malformed conflict');
  return { status: problems.length ? 'FAIL' : 'PASS', problems, summary: report.summary };
}
function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'build';
  const rootArg = args.find(a => a.startsWith('--project='));
  const root = path.resolve(rootArg ? rootArg.slice(10) : process.cwd());
  if (command === 'build') { const r = buildRegistry(root); if (args.includes('--save')) console.log(`registry: ${saveRegistry(root, r)}`); else console.log(JSON.stringify(r, null, 2)); return; }
  if (command === 'reconcile') { console.log(JSON.stringify(reconcile(root, { apply: args.includes('--apply') }), null, 2)); return; }
  if (command === 'validate') { const r = validate(root); console.log(JSON.stringify(r, null, 2)); if (r.status === 'FAIL') process.exit(1); return; }
  throw new Error('Usage: regression-registry.js <build|reconcile|validate> [--project=dir] [--save|--apply]');
}
if (require.main === module) { try { main(); } catch (e) { console.error(e.message); process.exit(1); } }
module.exports = { buildRegistry, detectConflicts, reconcile, validate, classifyProfile };
