#!/usr/bin/env node
// Release readiness is a gate report, not a benchmark or agent simulator.
// Local gates are reported as AVAILABLE; only independently executed evidence may be PASS.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'release-gates-v1.json'), 'utf8'));
const results = config.gates.map(g => {
  if (g.requiresExternalAgent) return {...g, status:'BLOCKED', reason:'EXTERNAL_AGENT_REQUIRED'};
  if (g.requiresHumanReview) return {...g, status:'BLOCKED', reason:'HUMAN_SECURITY_REVIEW_REQUIRED'};
  return {...g, status:'AVAILABLE', reason:'RUN_REQUIRED_FOR_RELEASE_CLAIM'};
});
const blocking = results.filter(g => g.blocking && g.status === 'BLOCKED');
console.log(JSON.stringify({schemaVersion:1,status:blocking.length?'BLOCKED':'REQUIRES_VERIFICATION',gates:results,blockingGates:blocking.map(g=>g.id)},null,2));
process.exit(blocking.length?2:3);
