#!/usr/bin/env node
// FAIF v2.15 — Validation Portfolio Optimization.
// Selects a bounded advisory portfolio. Required risk/constraint gates are immutable.
const fs = require('fs');
const path = require('path');
const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'validation-portfolio-v2.json'), 'utf8'));
const adaptive = require('./adaptive-validation');
const regression = require('./regression-registry');
function unique(a) { return [...new Set(a)]; }
function optimize(project, required = []) {
  const reg = regression.buildRegistry(project);
  const requiredGates = unique(required);
  const requiredProfiles = Object.keys(CONFIG.profileGates).filter(p => requiredGates.some(g => CONFIG.profileGates[p].includes(g)));
  const candidates = unique([...requiredProfiles, ...reg.regressions.filter(r => r.recurring).flatMap(r => r.profiles), ...adaptive.recommend(project, reg.summary.targetedProfiles || []).recommended]);
  const history = adaptive.aggregate(adaptive.readHistory(project));
  const score = p => { const h = history.find(x => x.profile === p); return h && h.observations >= CONFIG.minObservations ? h.catchRate : 0; };
  const selected = [];
  for (const p of candidates.sort((a,b) => (requiredProfiles.includes(b)-requiredProfiles.includes(a)) || score(b)-score(a))) {
    if (selected.length >= CONFIG.maxProfiles) break;
    selected.push(p);
  }
  let gates = unique(selected.flatMap(p => CONFIG.profileGates[p] || []));
  for (const gate of requiredGates) {
    if (!gates.includes(gate)) {
      const profile = Object.keys(CONFIG.profileGates).find(p => CONFIG.profileGates[p].includes(gate));
      if (profile && !selected.includes(profile)) selected.unshift(profile);
      gates = unique(selected.flatMap(p => CONFIG.profileGates[p] || []));
    }
  }
  const boundedSelected = unique(selected).slice(0, CONFIG.maxProfiles);
  gates = unique(boundedSelected.flatMap(p => CONFIG.profileGates[p] || []));
  const missingRequired = requiredGates.filter(g => !gates.includes(g));
  const cost = gates.reduce((sum, g) => sum + (CONFIG.cost[g] || 1), 0);
  return { schemaVersion: 1, engine: CONFIG.engine, generatedAt: new Date().toISOString(), requiredGates, requiredProfiles, selected: boundedSelected, gates, cost, rationale: boundedSelected.map(profile => ({ profile, required: requiredProfiles.includes(profile), observedCatchRate: score(profile) })), safety: { requiredGatesPreserved: missingRequired.length === 0, missingRequired } };
}
function validate(project, required = []) { const r = optimize(project, required); const problems = r.safety.requiredGatesPreserved ? [] : ['portfolio would weaken required validation']; return { status: problems.length ? 'FAIL' : 'PASS', selected: r.selected, gates: r.gates, problems }; }
function main() { const args = process.argv.slice(2); const project = path.resolve((args.find(a => a.startsWith('--project=')) || '').slice(10) || process.cwd()); const required = (args.find(a => a.startsWith('--required='))?.slice(11) || '').split(',').map(x => x.trim()).filter(Boolean); const r = optimize(project, required); if (args.includes('--validate')) { const v = validate(project, required); console.log(JSON.stringify(v, null, 2)); if (v.status === 'FAIL') process.exit(1); return; } console.log(JSON.stringify(r, null, 2)); }
if (require.main === module) main();
module.exports = { optimize, validate };
