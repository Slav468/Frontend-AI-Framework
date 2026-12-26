// scripts/test/benchmark-harness.test.js — the benchmark harness must measure
// honestly, and must fail when a measurement is wrong.
//
// The harness is the part of a benchmark that can lie: if it attributes FAIF's
// installation to the agent's work, or cannot tell the two workflows apart, every
// number it reports is worthless. These tests exercise the real harness against a
// throwaway fixture with a deterministic stub agent — no model calls — and assert
// the properties that make a reported number meaningful.
//
// What is locked:
//   BM1  the preflight rejects an unconfigured agent profile
//   BM2  a plan-only run produces no measurements
//   BM3  both variants are executed and receive the byte-identical task text
//   BM4  the gate decides completion, identically for both variants
//   BM5  FAIF installation is not attributed to the agent's diff
//   BM6  the baseline variant has no FAIF state, so comparison uses the gate
//   BM7  the summary refuses to compare a run whose gate never ran
//   BM8  the fixture gate is unsatisfied before a task and reachable after
//   BM9  the task text carries no hint of the framework under test
//   BM10 the aggregate refuses a direction until enough comparable pairs exist
//
// Run: node --test scripts/test/benchmark-harness.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const node = process.execPath;
const MATRIX = path.join(ROOT, 'scripts', 'benchmark-matrix.js');
const MANIFEST = path.join(ROOT, 'benchmarks', 'baseline-vs-faif.json');
const STUB_PROFILE = path.join(ROOT, 'benchmarks', 'agents.stub.json');
const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));

// Run the real harness. The stub profile makes it deterministic and free.
function runHarness(outDir, extraArgs = []) {
  return spawnSync(
    node,
    [
      MATRIX,
      `--manifest=${MANIFEST}`,
      `--agents=${STUB_PROFILE}`,
      '--repetitions=1',
      `--output=${outDir}`,
      ...extraArgs,
    ],
    {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 10 * 60 * 1000,
    },
  );
}

const tmpOut = (name) => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'faif-bm-')), name);

test('BM1: the preflight rejects an unconfigured agent profile', () => {
  // A profile with a placeholder command must fail loudly, not silently "run" nothing.
  const broken = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'faif-bm-')), 'agents.json');
  fs.writeFileSync(
    broken,
    JSON.stringify({
      agents: {
        baseline: { command: 'YOUR_AGENT {task} {project}' },
        faif: { command: 'YOUR_AGENT {task} {project}' },
      },
    }),
    'utf8',
  );
  const r = spawnSync(node, [MATRIX, `--manifest=${MANIFEST}`, `--agents=${broken}`, '--check'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.equal(r.status, 2, 'an unconfigured profile must fail the preflight');
  assert.match(r.stderr, /command is not configured/);
});

test('BM2: a plan-only run measures nothing', () => {
  const out = tmpOut('plan');
  const r = spawnSync(
    node,
    [MATRIX, `--manifest=${MANIFEST}`, `--agents=${STUB_PROFILE}`, `--output=${out}`],
    { cwd: ROOT, encoding: 'utf8' },
  );
  assert.equal(r.status, 0, r.stderr);
  const report = JSON.parse(fs.readFileSync(path.join(out, 'matrix-report.json'), 'utf8'));
  assert.equal(report.mode, 'plan');
  assert.equal(
    report.summary.comparablePairs,
    0,
    'a plan-only run must not claim comparable pairs',
  );
  for (const row of report.runs) assert.equal(row.status, 'NOT_RUN');
});

test('BM10: the aggregate refuses a direction until enough comparable pairs exist', () => {
  const out = tmpOut('verdict');
  const r = runHarness(out);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const report = JSON.parse(fs.readFileSync(path.join(out, 'matrix-report.json'), 'utf8'));
  assert.equal(
    report.summary.verdict.status,
    'INSUFFICIENT_DATA',
    'a run below the recommended pair count must not read as a verdict',
  );
  assert.match(report.summary.verdict.note, /below the recommended/);
  // every task carries its own pair count, so a reviewer sees what drives the aggregate
  for (const task of manifest.tasks) {
    const per = report.summary.perTask[task.id];
    assert.ok(per, `perTask must have an entry for ${task.id}`);
    assert.equal(per.pairs, 0, 'a plan-only run pairs nothing');
    assert.equal(per.baselinePassed, 0);
    assert.equal(per.faifPassed, 0);
  }
});

test('BM3/BM4/BM5: both variants run the same task, and only agent work is measured', () => {
  const out = tmpOut('exec');
  const r = runHarness(out, ['--execute']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const report = JSON.parse(fs.readFileSync(path.join(out, 'matrix-report.json'), 'utf8'));
  assert.equal(
    report.summary.totalRuns,
    report.summary.comparablePairs * 2,
    'every task must produce a baseline and a FAIF run',
  );

  for (const task of manifest.tasks) {
    const rows = report.runs.filter((x) => x.taskId === task.id);
    const baseline = rows.find((x) => x.variant === 'baseline');
    const faif = rows.find((x) => x.variant === 'faif');
    // BM3 — the same declared gate reached both workflows, byte for byte.
    assert.equal(
      faif.gate.command,
      task.verify,
      "the FAIF gate must be the task's declared verify command",
    );
    assert.equal(baseline.gate.command, task.verify, 'the baseline gate must be the same command');
    // BM4 — completion is decided by the gate, for both variants, never by judgement.
    assert.equal(typeof baseline.gate.passed, 'boolean');
    assert.equal(typeof faif.gate.passed, 'boolean');
    // BM5 — the FAIF variant's diff must not contain installation scaffolding.
    const installed = faif.workspace.changedFileList.filter(
      (f) => f.startsWith('.cline/') || f.startsWith('.faif/') || f === 'package.json',
    );
    assert.deepEqual(
      installed,
      [],
      `FAIF installation leaked into the measured diff: ${installed.join(', ')}`,
    );
    // Twelve pairs at N=1 are plumbing evidence, not a comparison: the report
    // must refuse to hint at a direction at this sample size.
    assert.equal(
      report.summary.verdict.status,
      'INSUFFICIENT_DATA',
      'a run below the recommended pair count must not read as a verdict',
    );
    const per = report.summary.perTask[task.id];
    assert.ok(per, `perTask must have an entry for ${task.id}`);
    assert.equal(per.pairs, 1, `${task.id} must count exactly one comparable pair at N=1`);
    assert.ok(
      per.baselinePassed >= 0 && per.baselinePassed <= per.pairs,
      `${task.id}: baseline pass count out of range`,
    );
    assert.ok(
      per.faifPassed >= 0 && per.faifPassed <= per.pairs,
      `${task.id}: faif pass count out of range`,
    );
  }
});

test('BM6: the FAIF variant produces runtime evidence the baseline structurally cannot', () => {
  const out = tmpOut('evidence');
  const r = runHarness(out, ['--execute']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const report = JSON.parse(fs.readFileSync(path.join(out, 'matrix-report.json'), 'utf8'));
  const faif = report.runs.find((x) => x.variant === 'faif');
  const baseline = report.runs.find((x) => x.variant === 'baseline');
  assert.ok(
    faif.runtimeEvidence && faif.runtimeEvidence.runId,
    'the FAIF run must leave a runtime runId',
  );
  assert.equal(faif.runtimeEvidence.hasStart, true);
  assert.equal(
    baseline.metrics,
    null,
    'a baseline run has no FAIF state — that is the whole reason the gate exists',
  );
});

test('BM7: a run whose gate never executed cannot be counted as comparable', () => {
  // A task with no verify command must be reported honestly rather than assumed to pass.
  const noGate = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'faif-bm-')), 'tasks.json');
  const stripped = JSON.parse(JSON.stringify(manifest));
  stripped.tasks = [
    { id: 'B4', name: 'no gate', project: 'benchmarks/fixture', task: 'fix cartTotal' },
  ];
  fs.writeFileSync(noGate, JSON.stringify(stripped), 'utf8');
  const out = tmpOut('nogate');
  const r = spawnSync(
    node,
    [
      MATRIX,
      `--manifest=${noGate}`,
      `--agents=${STUB_PROFILE}`,
      '--repetitions=1',
      '--execute',
      `--output=${out}`,
    ],
    { cwd: ROOT, encoding: 'utf8' },
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const report = JSON.parse(fs.readFileSync(path.join(out, 'matrix-report.json'), 'utf8'));
  assert.equal(report.runs[0].gate.status, 'NO_GATE');
  assert.equal(report.runs[0].gate.passed, undefined, 'a missing gate is not a pass');
  assert.equal(
    report.summary.comparablePairs,
    0,
    'a task without a gate must not produce a comparable pair',
  );
});

test('BM8: the fixture gate is unsatisfied before a task and reachable after', () => {
  // Work on a COPY. The fixture in the repository must stay in its seeded state:
  // if a check "verifies" the gate by solving the task in place, the next benchmark
  // run would start from an already-fixed project.
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-gate-'));
  fs.cpSync(path.join(ROOT, 'benchmarks', 'fixture'), work, { recursive: true });
  const before = spawnSync(node, [path.join(work, 'gate.js'), 'B4'], {
    cwd: work,
    encoding: 'utf8',
  });
  assert.equal(before.status, 1, 'the pristine fixture must fail its own task gate');
  assert.match(before.stdout, /FAIL/);
  // and the reference solution makes it pass, so the gate is reachable, not a trap
  const stub = spawnSync(
    node,
    [
      path.join(ROOT, 'benchmarks', 'stub-agent.js'),
      'cartTotal B4',
      `--project=${work}`,
      '--task-id=B4',
    ],
    { cwd: ROOT, encoding: 'utf8' },
  );
  assert.equal(stub.status, 0, stub.stdout + stub.stderr);
  const after = spawnSync(node, [path.join(work, 'gate.js'), 'B4'], {
    cwd: work,
    encoding: 'utf8',
  });
  assert.equal(after.status, 0, 'a correct implementation must satisfy the gate');
  assert.match(after.stdout, /PASS/);
  // every other task must still be unsolved — one solution must not satisfy another gate
  const b2 = spawnSync(node, [path.join(work, 'gate.js'), 'B2'], { cwd: work, encoding: 'utf8' });
  assert.equal(b2.status, 1, 'a solution for B4 must not satisfy the B2 gate');
  // and the repository's own fixture is untouched by this check
  const repo = spawnSync(node, [path.join(ROOT, 'benchmarks', 'fixture', 'gate.js'), 'B4'], {
    cwd: path.join(ROOT, 'benchmarks', 'fixture'),
    encoding: 'utf8',
  });
  assert.equal(repo.status, 1, 'this test must not leave the repository fixture solved');
});

test('BM9: the task text carries no hint of the framework under test', () => {
  // A task that mentions FAIF's machinery would tilt the comparison by construction.
  for (const task of manifest.tasks) {
    assert.doesNotMatch(
      task.task,
      /FAIF|rework|decision trace|runtime lifecycle|verification gate/i,
      `task ${task.id} leaks a framework hint into the task text`,
    );
    assert.ok(task.verify, `task ${task.id} must declare a gate`);
  }
});

test('BM11: a quota-rejected run whose agent never executed is not comparable', () => {
  // Found the hard way in the 2026-12-26 run: the team-plan quota ran out
  // mid-matrix, every later agent call was rejected with "Insufficient balance",
  // the gates still produced verdicts, and 30 rejected runs counted as 0/5
  // passes — poisoning the aggregate. A run the agent never executed must be
  // excluded from comparison, not reported as a loss.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-bm-'));
  const failScript = path.join(tmp, 'quota-fail.cjs');
  fs.writeFileSync(
    failScript,
    "console.error('Insufficient balance or no resource package. Please recharge.'); process.exit(1);",
    'utf8',
  );
  const oneExit = path.join(tmp, 'exit-one.cjs');
  fs.writeFileSync(oneExit, 'process.exit(1);', 'utf8');
  const profile = path.join(tmp, 'agents.json');
  fs.writeFileSync(
    profile,
    JSON.stringify({
      schemaVersion: 1,
      id: 'quota-test',
      description: 'test-only: both arms are rejected before any model call',
      repetitions: 1,
      agents: {
        baseline: { command: `node ${JSON.stringify(failScript)}` },
        faif: {
          command: `node ${JSON.stringify(path.join(ROOT, 'benchmarks', 'faif-run.js'))} "{task}" --project={project} --agent-command-argv='["node",${JSON.stringify(oneExit)}]'`,
        },
      },
    }),
    'utf8',
  );
  const manifestFile = path.join(tmp, 'tasks.json');
  const stripped = JSON.parse(JSON.stringify(manifest));
  stripped.tasks = [
    {
      id: 'B4',
      name: 'quota test',
      project: 'benchmarks/fixture',
      task: 'fix cartTotal',
      verify: 'node gate.js B4',
    },
  ];
  fs.writeFileSync(manifestFile, JSON.stringify(stripped), 'utf8');
  const out = tmpOut('quota');
  const r = spawnSync(
    node,
    [
      MATRIX,
      `--manifest=${manifestFile}`,
      `--agents=${profile}`,
      '--repetitions=1',
      '--execute',
      `--output=${out}`,
    ],
    { cwd: ROOT, encoding: 'utf8', timeout: 10 * 60 * 1000 },
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const report = JSON.parse(fs.readFileSync(path.join(out, 'matrix-report.json'), 'utf8'));
  assert.equal(report.runs.length, 2, 'both arms ran');
  for (const run of report.runs) {
    assert.equal(
      run.agentNeverRan,
      true,
      `run ${run.variant} was quota-rejected and must be flagged`,
    );
  }
  assert.equal(report.summary.comparablePairs, 0, 'rejected runs must not form pairs');
  assert.equal(report.summary.agentNeverRan, 2, 'the summary must report the exclusion count');
});
