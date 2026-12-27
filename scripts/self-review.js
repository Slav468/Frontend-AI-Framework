#!/usr/bin/env node
// FAIF Self-Review v2.9. Deterministic review of the implementation diff
// against bounded constraints. Optional LLM review is deliberately separate.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const CONFIG = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'config', 'self-review-v2.json'), 'utf8'),
);
const { build: buildConstraints, protectedPath } = require('./constraints');
const { buildReport } = require('./verification');
const { check: reportContractCheck } = require('./report-contract');

function git(root, args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : '';
}
function changedFiles(root) {
  return git(root, ['status', '--porcelain=v1', '--untracked-files=all'])
    .split(/\r?\n/)
    .filter(Boolean)
    .map((x) => x.slice(3).trim().replace(/^"|"$/g, ''))
    .filter(Boolean);
}
function diff(root) {
  return (
    git(root, ['diff', '--no-ext-diff', '--unified=20']) +
    git(root, ['diff', '--cached', '--no-ext-diff', '--unified=20'])
  );
}
function review(task, root, opts = {}) {
  const files = changedFiles(root);
  const constraints = buildConstraints(task || '', root, files);
  const issues = [];
  const warnings = [];
  if (files.length > CONFIG.maxChangedFiles)
    issues.push(
      `Changed files exceed self-review budget: ${files.length} > ${CONFIG.maxChangedFiles}`,
    );
  const protectedFiles = files.filter(protectedPath);
  if (protectedFiles.length)
    issues.push(`Protected/generated paths changed: ${protectedFiles.join(', ')}`);
  const blocking = constraints.implementation.constraints.filter((c) => c.level === 'BLOCKING');
  if (blocking.length) issues.push(...blocking.map((c) => c.rule));
  if (!files.length)
    warnings.push('No changed files detected; implementation evidence is incomplete.');
  const verification = opts.noVerify
    ? null
    : buildReport(root, task || null, {
        noRun: true,
        maxFiles: Math.min(CONFIG.maxChangedFiles, Number(opts.maxFiles || 12)),
      });
  if (verification && verification.status === 'FAIL')
    issues.push('Deterministic verification reports FAIL.');
  if (constraints.review.required && !verification)
    warnings.push('Verification evidence was not supplied for a required review.');
  // Final-report contract (GAP-20261226-001): the report is part of the
  // implementation's evidence, so its contract belongs in the review. Only the
  // runtime knows the agent's report text (implementation/rework stdout), so it
  // arrives via opts; without reportText there is nothing to hold to the
  // contract and the check reports SKIP rather than inventing a failure.
  const reportContract =
    opts.reportText != null ? reportContractCheck(task, opts.reportText) : null;
  if (reportContract && reportContract.status === 'FAIL') issues.push(...reportContract.issues);
  const status = issues.length ? 'FAIL' : warnings.length ? 'WARN' : 'PASS';
  return {
    schemaVersion: 1,
    engine: 'self-review-v2.9',
    task,
    root,
    status,
    risk: constraints.risk,
    impact: constraints.impact,
    changedFiles: files,
    issues,
    warnings,
    checks: constraints.review.checks,
    constraints: constraints.implementation.constraints,
    verification: verification
      ? { status: verification.status, checks: verification.checks }
      : null,
    reportContract,
    diff: { chars: diff(root).length, bounded: true, maxChars: CONFIG.maxDiffChars },
    evidence: { deterministic: true, changedFiles: files.length },
  };
}
function main() {
  const task = process.argv.find((a) => a.startsWith('--task='))?.slice(7) || '';
  const root = path.resolve(
    process.argv.find((a) => a.startsWith('--project='))?.slice(10) || process.cwd(),
  );
  const report = review(task, root, { noVerify: process.argv.includes('--no-verify') });
  if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`FAIF Self-Review v2.9: ${report.status}`);
    console.log(`risk: ${report.risk}; impact: ${report.impact}`);
    for (const i of report.issues) console.log(`- ISSUE: ${i}`);
    for (const w of report.warnings) console.log(`- WARN: ${w}`);
  }
  process.exit(report.status === 'FAIL' ? 1 : 0);
}
if (require.main === module) main();
module.exports = { review, changedFiles, diff };
