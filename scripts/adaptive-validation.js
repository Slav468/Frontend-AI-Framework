#!/usr/bin/env node
// FAIF Adaptive Validation v2.12.
// Learns which targeted profiles correlate with caught regressions. Recommendations only.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'adaptive-validation-v2.json'), 'utf8'));

function rootDir(project) { return path.join(project, CONFIG.root); }
function stateFile(project) { return path.join(rootDir(project), CONFIG.stateFile); }
function historyFile(project) { return path.join(rootDir(project), CONFIG.historyFile); }
function readHistory(project) {
  const f = historyFile(project); if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean).slice(-CONFIG.maxHistory);
}
function record(project, event) {
  fs.mkdirSync(rootDir(project), { recursive: true });
  fs.appendFileSync(historyFile(project), JSON.stringify({ at: new Date().toISOString(), ...event }) + '\n');
}
function aggregate(history) {
  const map = new Map();
  for (const h of history) for (const p of h.profiles || []) {
    const row = map.get(p) || { profile: p, observations: 0, caught: 0, missed: 0, passes: 0 };
    row.observations++;
    if (h.outcome === 'CAUGHT') row.caught++;
    if (h.outcome === 'MISSED') row.missed++;
    if (h.outcome === 'PASS') row.passes++;
    map.set(p, row);
  }
  return [...map.values()].map(r => ({ ...r, catchRate: Number((r.caught / Math.max(1, r.caught + r.missed)).toFixed(3)), confidence: r.observations >= CONFIG.minObservations ? 'observed' : 'insufficient' }));
}
function recommend(project, profiles = []) {
  const stats = aggregate(readHistory(project));
  const rows = profiles.map(p => stats.find(x => x.profile === p) || { profile: p, observations: 0, caught: 0, missed: 0, passes: 0, catchRate: 0, confidence: 'insufficient' });
  const recommended = rows.filter(r => r.observations >= CONFIG.minObservations && r.catchRate >= CONFIG.successThreshold).sort((a,b) => b.catchRate - a.catchRate).slice(0, CONFIG.maxRecommendedProfiles).map(r => r.profile);
  const review = rows.filter(r => r.observations >= CONFIG.minObservations && r.catchRate < CONFIG.failureThreshold).map(r => r.profile);
  return { schemaVersion: 1, engine: CONFIG.engine, profiles: rows, recommended, review }; 
}
function build(project, profiles = []) { return recommend(project, profiles); }
function validate(project) {
  const history = readHistory(project);
  const problems = [];
  for (const h of history) if (!Array.isArray(h.profiles) || !h.outcome) problems.push('malformed adaptive validation event');
  return { status: problems.length ? 'FAIL' : 'PASS', observations: history.length, problems };
}
function main() {
  const args = process.argv.slice(2); const projectArg = args.find(a => a.startsWith('--project='));
  const project = path.resolve(projectArg ? projectArg.slice(10) : process.cwd());
  const profilesArg = args.find(a => a.startsWith('--profiles='));
  const profiles = profilesArg ? profilesArg.slice(11).split(',').map(x => x.trim()).filter(Boolean) : ['regression'];
  const command = args[0] || 'build';
  if (command === 'record') { const outcome = args.find(a => a.startsWith('--outcome='))?.slice(10) || 'PASS'; record(project, { profiles, outcome }); console.log(JSON.stringify({ status: 'RECORDED', profiles, outcome }, null, 2)); return; }
  if (command === 'validate') { const r = validate(project); console.log(JSON.stringify(r, null, 2)); if (r.status === 'FAIL') process.exit(1); return; }
  console.log(JSON.stringify(build(project, profiles), null, 2));
}
if (require.main === module) main();
module.exports = { record, readHistory, aggregate, recommend, build, validate };
