#!/usr/bin/env node
// FAIF v2.15 — Causal Evidence Graph.
// Builds an auditable, bounded graph from runtime events and project evidence.
// Edges describe observed sequence/association only; they are never proof of causality.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'causal-evidence-v2.json'), 'utf8'));
function hash(s) { return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 12); }
function readJsonl(file) { if (!fs.existsSync(file)) return []; return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).slice(-CONFIG.eventLimit).flatMap(x => { try { return [JSON.parse(x)]; } catch { return []; } }); }
function node(id, type, label, data = {}) { return { id, type, label: String(label || id).slice(0, 300), data }; }
function build(project) {
  const events = readJsonl(path.join(project, '.faif', 'runtime-events.jsonl'));
  const stateFile = path.join(project, '.faif', 'runtime-state.json');
  let state = null; if (fs.existsSync(stateFile)) { try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch {} }
  const nodes = new Map(), edges = [];
  const addNode = n => { if (!nodes.has(n.id) && nodes.size < CONFIG.maxNodes) nodes.set(n.id, n); };
  const addEdge = (from, to, label, evidence) => { if (edges.length < CONFIG.maxEdges && nodes.has(from) && nodes.has(to)) edges.push({ from, to, label, evidence: evidence || 'observed' }); };
  const tasks = new Map();
  for (const e of events) {
    if (e.type === 'runtime.start') { const id = `task:${hash(e.task || e.at)}`; addNode(node(id, 'task', e.task || 'task', { at: e.at })); tasks.set(e.task, id); }
  }
  const taskId = state?.task ? `task:${hash(state.task)}` : (tasks.values().next().value || null);
  if (state?.task && !nodes.has(taskId)) addNode(node(taskId, 'task', state.task));
  const changed = state?.impact?.changedFiles || [];
  for (const file of changed) { const id = `change:${hash(file)}`; addNode(node(id, 'change', file)); if (taskId) addEdge(taskId, id, 'produced-change'); }
  for (const a of state?.attempts || []) {
    const vid = `validation:${a.attempt}:${hash(JSON.stringify(a.verification || {}))}`;
    addNode(node(vid, 'validation', `verification attempt ${a.attempt}`, { status: a.verification?.status, evidenceQuality: a.evidenceQuality }));
    if (taskId) addEdge(taskId, vid, 'validated-by');
    for (const file of changed) addEdge(`change:${hash(file)}`, vid, 'validated');
  }
  const synth = state?.testSynthesis;
  if (synth?.candidates) { const id = `test:candidates:${hash(state.task || 'task')}`; addNode(node(id, 'test', `${synth.candidates} regression test candidate(s)`, { candidates: synth.candidates })); if (taskId) addEdge(taskId, id, 'suggested-test'); }
  const regression = state?.regression;
  if (regression?.recurring) { const id = `regression:recurring:${hash(state.task || 'regression')}`; addNode(node(id, 'regression', `${regression.recurring} recurring regression finding(s)`, { recurring: regression.recurring, profiles: regression.targetedProfiles || [] })); if (taskId) addEdge(taskId, id, 'associated-regression', 'associated'); }
  const testEffectiveness = state?.testEffectiveness;
  if (testEffectiveness?.prevented > 0) { const id = `prevention:${hash(state.task || 'prevention')}`; addNode(node(id, 'prevention', 'observed regression prevention', testEffectiveness)); for (const n of nodes.values()) if (n.type === 'regression') addEdge(n.id, id, 'followed-by-prevention', 'observed'); }
  return { schemaVersion: 1, engine: CONFIG.engine, generatedAt: new Date().toISOString(), nodes: [...nodes.values()], edges, summary: { nodes: nodes.size, edges: edges.length, tasks: [...nodes.values()].filter(n => n.type === 'task').length, changes: [...nodes.values()].filter(n => n.type === 'change').length, validations: [...nodes.values()].filter(n => n.type === 'validation').length, regressions: [...nodes.values()].filter(n => n.type === 'regression').length, tests: [...nodes.values()].filter(n => n.type === 'test').length, preventions: [...nodes.values()].filter(n => n.type === 'prevention').length } };
}
function save(project, report) { const dir = path.join(project, CONFIG.root); fs.mkdirSync(dir, { recursive: true }); const file = path.join(dir, CONFIG.graphFile); fs.writeFileSync(file, JSON.stringify(report, null, 2) + '\n'); return file; }
function validate(project) { const r = build(project), ids = new Set(r.nodes.map(n => n.id)), problems = []; for (const e of r.edges) { if (!ids.has(e.from) || !ids.has(e.to)) problems.push('edge references missing node'); if (!CONFIG.causalLabels.includes(e.evidence)) problems.push(`unknown evidence label: ${e.evidence}`); } return { status: problems.length ? 'FAIL' : 'PASS', nodes: r.nodes.length, edges: r.edges.length, problems }; }
function main() { const args = process.argv.slice(2); const project = path.resolve((args.find(a => a.startsWith('--project=')) || '').slice(10) || process.cwd()); const r = build(project); if (args.includes('--save')) console.log(`graph: ${save(project, r)}`); else console.log(JSON.stringify(r, null, 2)); if (args.includes('--validate')) { const v = validate(project); console.log(JSON.stringify(v, null, 2)); if (v.status === 'FAIL') process.exit(1); } }
if (require.main === module) main();
module.exports = { build, save, validate };
