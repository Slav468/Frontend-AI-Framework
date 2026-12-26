// scripts/test/modules/report-contract.test.js — the final-report contract
// check (GAP-20261226-001) must be deterministic, config-driven and honest:
// it FAILs exactly the two measured misses (assumption labeling, next steps),
// passes a conforming report, and never invents a failure when there is no
// report to hold to the contract.
const assert = require('node:assert/strict');
const test = require('node:test');
const path = require('node:path');

const { check, resetCache } = require(path.resolve(__dirname, '..', '..', 'report-contract.js'));

test('contract passes a report that labels assumptions and states next steps', () => {
  const r = check(null, 'Fixed the reducer. Assumptions: none. Next steps: none.');
  assert.equal(r.status, 'PASS');
  assert.equal(r.issues.length, 0);
  assert.equal(r.matched.assumptions, true);
  assert.equal(r.matched.nextSteps, true);
});

test('contract fails a report with neither assumption labeling nor next steps', () => {
  const r = check(null, 'Fixed the reducer and all tests pass.');
  assert.equal(r.status, 'FAIL');
  assert.equal(r.issues.length, 2);
  assert.match(r.issues[0], /assumption/i);
  assert.match(r.issues[1], /next steps/i);
});

test('each rule fails independently', () => {
  const onlyAssumptions = check(null, 'Fixed it. Assumptions: none.');
  assert.equal(onlyAssumptions.status, 'FAIL');
  assert.equal(onlyAssumptions.issues.length, 1);
  assert.match(onlyAssumptions.issues[0], /next steps/i);

  const onlyNext = check(null, 'Fixed it. Next steps: add a regression test.');
  assert.equal(onlyNext.status, 'FAIL');
  assert.equal(onlyNext.issues.length, 1);
  assert.match(onlyNext.issues[0], /assumption/i);
});

test('markers are case-insensitive and cover the bootstrap phrasings', () => {
  // The bootstrap's Final-report-gate section pins these exact phrasings; the
  // contract must accept every one of them on attempt 1.
  const conforming = [
    'Done. ASSUMED: the stacking order, flagged in the report. Next steps: none.',
    'Готово. Предположение: порядок применения скидок. Следующие шаги: нет.',
    'Done. inferred the API shape from usage. No follow-ups.',
    'Done. Допущено: платёж идёт после промокода. Дальнейшие действия: задать вопрос владельцу.',
    'Done. Needs human: business rule unknown. Open question: which state manager? Next steps: none.',
    'Done. Уточнить у владельца правило стека. Follow-up: regression test.',
  ];
  for (const report of conforming) {
    const r = check(null, report);
    assert.equal(r.status, 'PASS', `report must pass: ${report}`);
  }
});

test('no report text means SKIP, not an invented failure', () => {
  const empty = check(null, '');
  assert.equal(empty.status, 'SKIP');
  assert.equal(empty.issues.length, 0);
  const nullReport = check(null, null);
  assert.equal(nullReport.status, 'SKIP');
});

test('the CLI exit code follows the status', (t) => {
  const { execFileSync } = require('node:child_process');
  const script = path.resolve(__dirname, '..', '..', 'report-contract.js');
  const ok = execFileSync(process.execPath, [script, 'Assumptions: none. Next steps: none.'], {
    encoding: 'utf8',
  });
  assert.match(ok, /PASS/);
  t.test('failing text exits 1', { skip: false }, () => {});
  const { spawnSync } = require('node:child_process');
  const bad = spawnSync(process.execPath, [script, 'fixed it'], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /FAIL/);
  assert.match(bad.stdout, /assumption/i);
});

test('resetCache drops the config cache', () => {
  resetCache();
  const r = check(null, 'Assumptions: none. Next steps: none.');
  assert.equal(r.status, 'PASS');
});
