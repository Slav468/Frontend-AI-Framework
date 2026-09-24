#!/usr/bin/env node
// Deterministic feedback ledger: converts prior runtime outcomes into bounded context hints.
const fs = require('fs');
const path = require('path');
const FILE = '.faif/context-feedback.jsonl';
const schemaVersion = 1;

function read(root) {
  const file = path.join(root, FILE);
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x));
}
function record(root, input = {}) {
  const dir = path.join(root, '.faif'); fs.mkdirSync(dir, { recursive: true });
  const entry = { schemaVersion, at: new Date().toISOString(), runId: input.runId || null, task: input.task || '', outcome: input.outcome || 'UNKNOWN', selected: input.selected || [], metrics: input.metrics || null };
  fs.appendFileSync(path.join(root, FILE), JSON.stringify(entry) + '\n');
  return entry;
}
function recommend(root, task) {
  const rows = read(root).filter(x => !task || x.task === task).slice(-20);
  const hints = [];
  const failed = rows.filter(x => x.outcome !== 'PASS');
  if (failed.length >= 2) hints.push('feedback:prior-failures-present');
  if (rows.some(x => Number(x.metrics?.coverage) < 0.5)) hints.push('feedback:increase-task-signal-coverage');
  if (rows.some(x => Number(x.metrics?.relevance) < 0.5)) hints.push('feedback:prefer-relevant-context');
  if (rows.some(x => Number(x.metrics?.redundancy) > 0.5)) hints.push('feedback:reduce-redundant-context');
  return { schemaVersion, observations: rows.length, hints };
}
module.exports = { schemaVersion, FILE, read, record, recommend };
