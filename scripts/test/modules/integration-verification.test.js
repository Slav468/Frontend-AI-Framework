// Integration tests for FAIF verification.js.
// Zero-dependency, built on Node's built-in node:test.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const verification = require('../../verification');

const pkgPath = path.join(process.cwd(), 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

test('verification: buildReport returns structured report', () => {
  const report = verification.buildReport(process.cwd(), 'test task', {
    noRun: true,
    maxFiles: 10,
  });
  assert.ok(report, 'buildReport should return result');
  assert.ok(typeof report.status === 'string', 'status should be a string');
});

test('verification: detectPackageManager returns manager info', () => {
  const pm = verification.detectPackageManager(process.cwd());
  assert.ok(pm, 'detectPackageManager should return result');
});

test('verification: runQualityGates returns gates results', () => {
  const gates = verification.runQualityGates(process.cwd(), pkg, { noRun: true, maxFiles: 10 });
  assert.ok(Array.isArray(gates), 'gates should be an array');
});

test('verification: gitDiff returns diff info', () => {
  const diff = verification.gitDiff(process.cwd());
  assert.ok(diff, 'gitDiff should return result');
});

test('verification: changedFilesCheck returns files info', () => {
  const files = verification.changedFilesCheck(process.cwd());
  assert.ok(files, 'changedFilesCheck should return result');
});

test('verification: taskSignalCheck returns signal info', () => {
  const signal = verification.taskSignalCheck(process.cwd(), 'fix login bug');
  assert.ok(signal, 'taskSignalCheck should return result');
});
