#!/usr/bin/env node
// P10 resource-limit policy: deterministic, host-owned, fail-closed checks.
const fs = require('fs');
const path = require('path');
const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'resource-limits-v1.json'), 'utf8'));
function validate(opts = {}) {
  const problems = [];
  const task = String(opts.task || '');
  if (task.length > CONFIG.maxTaskChars) problems.push(`TASK_TOO_LARGE:${task.length}>${CONFIG.maxTaskChars}`);
  const paths = Array.isArray(opts.paths) ? opts.paths : [];
  if (paths.length > CONFIG.maxPaths) problems.push(`PATH_COUNT_EXCEEDED:${paths.length}>${CONFIG.maxPaths}`);
  for (const p of paths) if (String(p).length > CONFIG.maxPathChars) problems.push(`PATH_TOO_LARGE:${String(p).length}>${CONFIG.maxPathChars}`);
  if (opts.agentTimeoutMs != null && Number(opts.agentTimeoutMs) > CONFIG.maxAgentTimeoutMs) problems.push(`AGENT_TIMEOUT_EXCEEDED:${opts.agentTimeoutMs}>${CONFIG.maxAgentTimeoutMs}`);
  if (opts.maxAttempts != null && Number(opts.maxAttempts) > CONFIG.maxReworkAttempts) problems.push(`REWORK_ATTEMPTS_EXCEEDED:${opts.maxAttempts}>${CONFIG.maxReworkAttempts}`);
  if (opts.maxFiles != null && Number(opts.maxFiles) > CONFIG.maxFiles) problems.push(`MAX_FILES_EXCEEDED:${opts.maxFiles}>${CONFIG.maxFiles}`);
  if (opts.implementCommand && String(opts.implementCommand).length > CONFIG.maxCommandChars) problems.push(`COMMAND_TOO_LARGE:${String(opts.implementCommand).length}>${CONFIG.maxCommandChars}`);
  if (opts.reworkCommand && String(opts.reworkCommand).length > CONFIG.maxCommandChars) problems.push(`REWORK_COMMAND_TOO_LARGE:${String(opts.reworkCommand).length}>${CONFIG.maxCommandChars}`);
  return { status: problems.length ? 'FAIL' : 'PASS', problems, config: CONFIG };
}
function checkFile(file, maxBytes) {
  try { const bytes = fs.statSync(file).size; return { status: bytes > maxBytes ? 'FAIL' : 'PASS', bytes, maxBytes }; }
  catch (e) { return { status: 'MISSING', bytes: 0, maxBytes, error: e.message }; }
}
module.exports = { CONFIG, validate, checkFile };
if (require.main === module) {
  const args = Object.fromEntries(process.argv.slice(2).filter(x => x.startsWith('--')).map(x => { const [k,...v]=x.slice(2).split('='); return [k,v.join('=') || true]; }));
  const result = validate(args);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.status === 'PASS' ? 0 : 1);
}
