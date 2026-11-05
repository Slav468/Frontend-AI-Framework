// scripts/test/modules/stage-activity.test.js
// Tests for scripts/stage-activity.js
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, test, path, SCRIPTS } = require('./helpers.js');
const fs = require('fs');
const os = require('os');

const SCRIPT = path.join(SCRIPTS, 'stage-activity.js');

test('stage-activity.js runs without error on missing file', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-stage-'));
  const result = require('node:child_process').spawnSync(process.execPath, [SCRIPT], {
    cwd: tmp,
    encoding: 'utf8',
  });
  assert.equal(
    result.status,
    0,
    `stage-activity.js should exit 0 on missing file: ${result.stderr}`,
  );
  assert.ok(result.stdout.includes('no data yet'), 'Should report no data yet');
});

test('stage-activity.js reports active stages', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-stage-'));
  const faifDir = path.join(tmp, '.faif');
  fs.mkdirSync(faifDir, { recursive: true });
  // Write sample stage-activity.jsonl
  fs.writeFileSync(
    path.join(faifDir, 'stage-activity.jsonl'),
    [
      JSON.stringify({
        runId: 'run1',
        ts: '2026-01-01T00:00:00Z',
        stages: { context: true, router: false, agent: true },
      }),
      JSON.stringify({
        runId: 'run2',
        ts: '2026-01-02T00:00:00Z',
        stages: { context: false, router: true, agent: false },
      }),
    ].join('\n'),
  );
  const result = require('node:child_process').spawnSync(process.execPath, [SCRIPT], {
    cwd: tmp,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `stage-activity.js should exit 0: ${result.stderr}`);
  const output = result.stdout;
  assert.ok(output.includes('context'), 'Should show context stage');
  assert.ok(output.includes('router'), 'Should show router stage');
  assert.ok(output.includes('agent'), 'Should show agent stage');
  // context: 1/2 = 50%, router: 1/2 = 50%, agent: 1/2 = 50%
  assert.ok(output.includes('50%'), 'Should show percentage');
});

test('stage-activity.js identifies never-active stages', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-stage-'));
  const faifDir = path.join(tmp, '.faif');
  fs.mkdirSync(faifDir, { recursive: true });
  fs.writeFileSync(
    path.join(faifDir, 'stage-activity.jsonl'),
    [
      JSON.stringify({
        runId: 'run1',
        ts: '2026-01-01T00:00:00Z',
        stages: { context: true, router: false, agent: false },
      }),
    ].join('\n'),
  );
  const result = require('node:child_process').spawnSync(process.execPath, [SCRIPT], {
    cwd: tmp,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0);
  const output = result.stdout;
  // router and agent should be listed as never active
  assert.ok(output.includes('router'), 'router should be listed');
  assert.ok(output.includes('agent'), 'agent should be listed');
  assert.ok(output.includes('0%'), 'Should show 0% for never-active stages');
});

test('evidenceHandoffLines function works correctly', () => {
  const { evidenceHandoffLines } = require(path.join(SCRIPTS, 'runtime.js'));

  // Test with all-zero state (fresh project)
  const runtime1 = {
    evidenceQuality: { level: 'UNKNOWN', score: 0 },
    validationPolicy: { policies: 0 },
    testSynthesis: { candidates: 0 },
    portfolio: { selected: [] },
    testEffectiveness: { effective: 0, testsObserved: 0 },
    causal: { nodes: 0, edges: 0 },
    provenance: { records: 0 },
    counterfactual: { summary: { total: 0, matched: 0 } },
    experimentDesign: { summary: { designs: 0 } },
    experimentExecution: { records: 0, experiments: 0 },
    statisticalOutcome: { summary: { observations: 0, sufficientExperiments: 0 } },
    provenanceReconciliation: { status: 'UNKNOWN', summary: { unresolved: 0 } },
    experimentReproducibility: { summary: { reproducibleGroups: 0, groups: 0 } },
    evidenceQualityGates: { status: 'ADVISORY_ONLY', promotion: 'ADVISORY_ONLY' },
    replicationQueue: { summary: { eligible: 0, blocked: 0 } },
    evidenceRetention: { summary: { archiveRecommended: 0 } },
    replicationWorker: { matched: [] },
    evidenceArchiveIndex: { status: 'UNKNOWN', summary: { checkedEntries: 0 } },
    workerResultReconciliation: { matched: [] },
    archiveIntegrity: { status: 'UNKNOWN', summary: { checkedEntries: 0 } },
  };

  const { active, idle } = evidenceHandoffLines(runtime1);
  assert.ok(
    active.length === 0,
    `Expected no active lines, got ${active.length}: ${active.join(', ')}`,
  );
  assert.ok(idle.length > 0, `Expected some idle lines, got ${idle.length}`);
  // All 18 evidence lines should be idle
  assert.ok(idle.length === 18, `Expected 18 idle lines, got ${idle.length}`);
});

test('evidenceHandoffLines shows active lines for non-zero values', () => {
  const { evidenceHandoffLines } = require(path.join(SCRIPTS, 'runtime.js'));

  const runtime1 = {
    evidenceQuality: { level: 'PASS', score: 5 },
    validationPolicy: { policies: 0 },
    testSynthesis: { candidates: 0 },
    portfolio: { selected: [] },
    testEffectiveness: { effective: 0, testsObserved: 0 },
    causal: { nodes: 0, edges: 0 },
    provenance: { records: 0 },
    counterfactual: { summary: { total: 0, matched: 0 } },
    experimentDesign: { summary: { designs: 0 } },
    experimentExecution: { records: 0, experiments: 0 },
    statisticalOutcome: { summary: { observations: 0, sufficientExperiments: 0 } },
    provenanceReconciliation: { status: 'UNKNOWN', summary: { unresolved: 0 } },
    experimentReproducibility: { summary: { reproducibleGroups: 0, groups: 0 } },
    evidenceQualityGates: { status: 'ADVISORY_ONLY', promotion: 'ADVISORY_ONLY' },
    replicationQueue: { summary: { eligible: 0, blocked: 0 } },
    evidenceRetention: { summary: { archiveRecommended: 0 } },
    replicationWorker: { matched: [] },
    evidenceArchiveIndex: { status: 'UNKNOWN', summary: { checkedEntries: 0 } },
    workerResultReconciliation: { matched: [] },
    archiveIntegrity: { status: 'UNKNOWN', summary: { checkedEntries: 0 } },
  };

  const { active, idle } = evidenceHandoffLines(runtime1);
  // Evidence quality has score=5 (non-zero), so should be active
  assert.ok(
    active.some((line) => line.includes('Evidence quality: PASS (5)')),
    `Expected evidence quality line in active, got: ${active.join(', ')}`,
  );
  // All others should be idle
  assert.ok(idle.length > active.length, `Expected more idle than active lines`);
});
