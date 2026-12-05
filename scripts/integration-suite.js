#!/usr/bin/env node
// P10 integration suite. Runs both test sets and the fast validation gate.
// npm is resolved shell-free (see scripts/package-manager.js) so the gate works on
// Windows hosts too — spawning `npm.cmd` requires a shell and fails with EINVAL.
const { spawnSync } = require('child_process');
const path = require('path');
const packageManager = require('./package-manager');
const ROOT = path.resolve(__dirname, '..');
function run(args) {
  const [file, ...rest] = packageManager.resolve('npm', ['run', ...args]);
  const r = spawnSync(file, rest, { cwd: ROOT, encoding: 'utf8', stdio: 'inherit' });
  return r.status === 0;
}
// `npm test` runs scripts/test/modules/ only; the suites directly under
// scripts/test/ are a second set with its own script. A suite named
// "integration" that skipped them reported green while they were failing.
const gates = [['test'], ['test:integration'], ['validate:fast']];
const results = gates.map(([x]) => ({ gate: x, pass: run([x]) }));
const pass = results.every((x) => x.pass);
console.log(
  JSON.stringify({ schemaVersion: 1, status: pass ? 'PASS' : 'FAIL', gates: results }, null, 2),
);
process.exit(pass ? 0 : 1);
