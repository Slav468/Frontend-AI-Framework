#!/usr/bin/env node
// FAIF Evidence Quality v2.12.
// Scores verification evidence without replacing deterministic gates.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'evidence-quality-v2.json'), 'utf8'));

function clamp(n) { return Math.max(0, Math.min(1, n)); }
function level(score) { return score >= CONFIG.levels.high ? 'HIGH' : score >= CONFIG.levels.medium ? 'MEDIUM' : 'LOW'; }
function scoreEvidence(input = {}) {
  const v = input.verification || {};
  const sr = input.selfReview || {};
  const judge = input.judge || {};
  let score = 0.5;
  const factors = [];
  if (v.status === 'PASS') { score += CONFIG.weights.deterministicPass; factors.push('deterministic-pass'); }
  else if (v.status === 'FAIL') { score -= CONFIG.weights.deterministicFail; factors.push('deterministic-fail'); }
  else factors.push(`deterministic-${String(v.status || 'unknown').toLowerCase()}`);
  if (sr.status === 'PASS') { score += CONFIG.weights.selfReviewPass; factors.push('self-review-pass'); }
  else if (sr.status === 'FAIL') { score -= CONFIG.weights.selfReviewFail; factors.push('self-review-fail'); }
  const ts = v.checks?.taskSignal?.status;
  if (ts === 'PASS') { score += CONFIG.weights.taskSignalPass; factors.push('task-signal-pass'); }
  else if (ts === 'WARN') { score += CONFIG.weights.taskSignalWarn; factors.push('task-signal-warn'); }
  if (judge.verdict === 'PASS') { score += CONFIG.weights.judgePass; factors.push('judge-pass'); }
  else if (judge.verdict === 'REWORK') { score -= CONFIG.weights.judgeRework; factors.push('judge-rework'); }
  else if (judge.verdict === 'INSUFFICIENT_EVIDENCE') { score -= CONFIG.weights.judgeInsufficient; factors.push('judge-insufficient'); }
  if (input.targetedProfileHit) { score += CONFIG.weights.targetedProfileHit; factors.push('targeted-profile-hit'); }
  if (input.targetedProfileMiss) { score -= CONFIG.weights.targetedProfileMiss; factors.push('targeted-profile-miss'); }
  if (input.recurring) { score += CONFIG.weights.recurrence; factors.push('recurring-evidence'); }
  const normalized = Number(clamp(score).toFixed(3));
  return { schemaVersion: 1, engine: CONFIG.engine, score: normalized, level: level(normalized), factors };
}
function main() {
  const input = process.argv.includes('--input') ? null : null;
  if (input) console.log(input);
  else console.log(JSON.stringify(scoreEvidence({ verification: { status: 'PASS' }, selfReview: { status: 'PASS' } }), null, 2));
}
if (require.main === module) main();
module.exports = { scoreEvidence, level };
