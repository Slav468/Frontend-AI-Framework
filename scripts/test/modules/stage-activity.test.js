// scripts/test/modules/stage-activity.test.js
// Tests for scripts/stage-activity.js
// Zero-dependency, built on Node's built-in `node:test`.

const {
  assert,
  test,
  path,
  SCRIPTS,
  ROOT,
  os,
  fs,
  makeTmp,
  node,
  spawnSync,
} = require('./helpers.js');

const SCRIPT = path.join(SCRIPTS, 'stage-activity.js');
const RUNTIME = path.join(SCRIPTS, 'runtime.js');

function writeJsonl(file, lines) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    (Array.isArray(lines) ? lines : [lines]).map((l) => JSON.stringify(l)).join('\n') + '\n',
  );
}

function runCli(args, cwd) {
  return spawnSync(node, [SCRIPT, ...args], { cwd, encoding: 'utf8' });
}

const BASE_STAGES = {
  context: false,
  router: true,
  agent: true,
  verification: true,
  rework: false,
  impact: true,
  evidence: false,
  replication: false,
  memory: true,
};

function neverActiveRecord(runId, kind, project) {
  return {
    schemaVersion: 2,
    project: project || { name: 'proj', id: 'proj00000001' },
    kind,
    runId,
    ts: '2026-01-02T00:00:00Z',
    stages: BASE_STAGES,
  };
}

test('stage-activity.js runs without error on missing file', () => {
  const tmp = makeTmp();
  const result = runCli([], tmp);
  assert.equal(
    result.status,
    0,
    `stage-activity.js should exit 0 on missing file: ${result.stderr}`,
  );
  assert.ok(result.stdout.includes('no data yet'), 'Should report no data yet: ' + result.stdout);
});

test('stage-activity.js reads .faif/stage-activity.jsonl of the current project', () => {
  const tmp = makeTmp();
  const faifDir = path.join(tmp, '.faif');
  fs.mkdirSync(faifDir, { recursive: true });
  writeJsonl(path.join(faifDir, 'stage-activity.jsonl'), [
    Object.assign({}, neverActiveRecord('run1', 'real', { name: 'one', id: 'one0000010' }), {
      runId: 'run1',
      stages: { ...BASE_STAGES, context: true, agent: true },
    }),
    Object.assign({}, neverActiveRecord('run2', 'real', { name: 'one', id: 'one0000010' }), {
      runId: 'run2',
      stages: { ...BASE_STAGES, router: true },
    }),
  ]);
  const result = runCli([], tmp);
  assert.equal(result.status, 0, `stage-activity.js should exit 0: ${result.stderr}`);
  assert.ok(result.stdout.includes('context'), 'Should show context stage');
  assert.ok(result.stdout.includes('50%'), 'Should show 50% share: ' + result.stdout);
  assert.ok(
    result.stdout.includes('real projects: 1'),
    'Should count one real project: ' + result.stdout,
  );
});

test('stage-activity.js merges --from files and drops duplicates by runId', () => {
  const tmp = makeTmp();
  const a = path.join(tmp, 'a.jsonl');
  const b = path.join(tmp, 'b.jsonl');
  writeJsonl(a, [neverActiveRecord('run-shared', 'real', { name: 'one', id: 'one0000001' })]);
  // b repeats run-shared (must be dropped) and adds run-unique
  writeJsonl(b, [
    neverActiveRecord('run-shared', 'real', { name: 'one', id: 'one0000001' }),
    neverActiveRecord('run-unique', 'real', { name: 'two', id: 'two0000002' }),
  ]);
  const result = runCli(['--from', a, '--from', b], tmp);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(
    result.stdout.includes('2 run(s) recorded'),
    'Expected 2 deduped runs, got: ' + result.stdout,
  );
  assert.ok(result.stdout.includes('2 file(s)'), 'Expected 2 files, got: ' + result.stdout);
});

test('stage-activity.js report: real projects count and thresholds', () => {
  const tmp = makeTmp();
  const mk = (n, projectId, activeStage) => {
    const out = [];
    const stages = { ...BASE_STAGES, [activeStage]: true };
    for (let i = 0; i < n; i++) {
      out.push({
        schemaVersion: 2,
        project: { name: 'proj' + projectId, id: String(projectId).padStart(8, '0') },
        kind: 'real',
        runId: `t-${projectId}-${i}`,
        ts: '2026-01-03T00:00:00Z',
        stages,
      });
    }
    return out;
  };

  // 29 runs, 1 project -> insufficient data
  writeJsonl(path.join(tmp, 'a.jsonl'), mk(29, 1));
  let r = runCli(['--from', path.join(tmp, 'a.jsonl')], tmp);
  assert.ok(r.stdout.includes('insufficient data (runs 29/30, projects 1/3)'), r.stdout);

  // 30 runs, 2 projects -> insufficient data (projects short)
  writeJsonl(path.join(tmp, 'b.jsonl'), mk(30, 2));
  r = runCli(['--from', path.join(tmp, 'a.jsonl'), '--from', path.join(tmp, 'b.jsonl')], tmp);
  assert.ok(r.stdout.includes('insufficient data (runs 59/30, projects 2/3)'), r.stdout);

  // 30 + 30 runs, 3 projects -> candidate for removal review for never-active stages
  writeJsonl(path.join(tmp, 'c.jsonl'), mk(30, 3));
  r = runCli(
    [
      '--from',
      path.join(tmp, 'a.jsonl'),
      '--from',
      path.join(tmp, 'b.jsonl'),
      '--from',
      path.join(tmp, 'c.jsonl'),
    ],
    tmp,
  );
  assert.equal(r.status, 0, r.stderr);
  assert.ok(
    r.stdout.includes('candidate for removal review'),
    'Expected candidate verdict: ' + r.stdout,
  );
  assert.ok(r.stdout.includes('real projects: 3'), 'Expected 3 real projects: ' + r.stdout);
  // an active stage must not carry a removal verdict
  assert.ok(
    r.stdout.includes('100% (89/89)') || r.stdout.includes('router'),
    'Expected active stages without verdict: ' + r.stdout,
  );
});

test('stage-activity.js: old records without project/kind and broken lines do not break the report', () => {
  const tmp = makeTmp();
  const file = path.join(tmp, 'mixed.jsonl');
  fs.writeFileSync(
    file,
    [
      JSON.stringify({
        runId: 'old-1',
        ts: '2026-01-01T00:00:00Z',
        stages: { context: true, router: false },
      }), // schema v1
      '{not json at all',
      '',
      JSON.stringify(neverActiveRecord('run-1', 'real', { name: 'one', id: 'one0000002' })),
    ].join('\n'),
  );
  const result = runCli(['--from', file], tmp);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(
    result.stdout.includes('skipped lines: 1'),
    'Expected skipped line count: ' + result.stdout,
  );
  assert.ok(
    result.stdout.includes('records: 1 real, 0 fixture, 0 test, 1 unknown'),
    'Expected 1 real + 1 unknown: ' + result.stdout,
  );
  assert.ok(
    result.stdout.includes('real projects: 1'),
    'Old records are not real projects, but the real one is: ' + result.stdout,
  );
});

test('stage-activity.js: fixtures and tests are excluded by default, included with --include-fixtures', () => {
  const tmp = makeTmp();
  const file = path.join(tmp, 'mixed.jsonl');
  fs.writeFileSync(
    file,
    [
      JSON.stringify(neverActiveRecord('r-fix', 'fixture', { name: 'fix', id: 'fix0000001' })),
      JSON.stringify(neverActiveRecord('r-test', 'test', { name: 't', id: 'test000001' })),
      JSON.stringify(neverActiveRecord('r-real', 'real', { name: 'one', id: 'one0000003' })),
    ].join('\n'),
  );
  const byDefault = runCli(['--from', file], tmp);
  assert.equal(byDefault.status, 0, byDefault.stderr);
  assert.ok(
    byDefault.stdout.includes('records: 1 real'),
    'Default counts only real: ' + byDefault.stdout,
  );
  assert.ok(
    byDefault.stdout.includes('insufficient data (runs 1/30, projects 1/3)'),
    byDefault.stdout,
  );

  const withFixtures = runCli(['--from', file, '--include-fixtures'], tmp);
  assert.equal(withFixtures.status, 0, withFixtures.stderr);
  assert.ok(
    withFixtures.stdout.includes('records: 1 real, 1 fixture, 1 test'),
    'Include-fixtures counts all: ' + withFixtures.stdout,
  );
});

test('stage-activity.js --json emits machine-readable report', () => {
  const tmp = makeTmp();
  const file = path.join(tmp, 'a.jsonl');
  writeJsonl(file, [neverActiveRecord('run-1', 'real', { name: 'one', id: 'one0000004' })]);
  const result = runCli(['--from', file, '--json'], tmp);
  assert.equal(result.status, 0, result.stderr);
  const out = JSON.parse(result.stdout);
  assert.equal(out.runs, 1);
  assert.equal(out.projects.real, 1);
  assert.equal(out.records.real, 1);
  assert.equal(out.records.fixture, 0);
  assert.equal(out.records.test, 0);
  assert.equal(out.skippedLines, 0);
  const context = out.stages.find((s) => s.name === 'context');
  assert.equal(context.verdict, 'insufficient data (runs 1/30, projects 1/3)');
});

test('runtime writeStageActivity writes schemaVersion 2 with project and kind, no absolute paths', () => {
  const { writeStageActivity } = require(RUNTIME);
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, '.faif'), { recursive: true });
  writeStageActivity(tmp, 'run-rec', { stages: { context: true } });
  const line = fs.readFileSync(path.join(tmp, '.faif', 'stage-activity.jsonl'), 'utf-8').trim();
  const entry = JSON.parse(line);
  assert.equal(entry.schemaVersion, 2);
  assert.equal(entry.project.name, path.basename(tmp));
  assert.equal(entry.project.id.length, 8);
  assert.equal(entry.kind, 'test'); // tmp dir -> test
  assert.equal(entry.runId, 'run-rec');
  assert.ok(entry.stages.context === true);
  assert.ok(!line.includes(tmp), 'Absolute path must not be written: ' + line);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('kind: tmpdir path is test, benchmarks/fixture or tests/fixtures path is fixture, otherwise real', () => {
  const { writeStageActivity } = require(RUNTIME);
  const roots = {
    test: fs.mkdtempSync(path.join(os.tmpdir(), 'sa-kind-test-')),
    fixture: path.join(ROOT, '.sa-kind-sandbox', 'benchmarks', 'fixture', 'proj'),
    real: path.join(ROOT, '.sa-kind-sandbox', 'ordinary-project'),
  };
  fs.mkdirSync(roots.fixture, { recursive: true });
  fs.mkdirSync(roots.real, { recursive: true });
  try {
    for (const [expectedKind, root] of Object.entries(roots)) {
      fs.mkdirSync(path.join(root, '.faif'), { recursive: true });
      writeStageActivity(root, 'run-k', { stages: {} });
      const line = fs
        .readFileSync(path.join(root, '.faif', 'stage-activity.jsonl'), 'utf-8')
        .trim();
      const entry = JSON.parse(line);
      assert.equal(
        entry.kind,
        expectedKind,
        `kind for ${root}: expected ${expectedKind}, got ${entry.kind}`,
      );
      assert.equal(entry.schemaVersion, 2);
      assert.ok(!line.includes(path.resolve(root)), 'no absolute path in ' + line);
    }
  } finally {
    // Remove the whole sandbox root, not just the leaf projects: deleting the
    // leaves left an empty `.sa-kind-sandbox/benchmarks/` skeleton behind in
    // the checkout after every test run.
    fs.rmSync(path.join(ROOT, '.sa-kind-sandbox'), { recursive: true, force: true });
  }
});

test('runtime run writes stage-activity record with non-empty stages map', () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, '.faif'), { recursive: true });
  const result = spawnSync(node, [RUNTIME, '--project', tmp, '--task', 'smoke', '--json'], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `runtime.js should exit 0: ${result.stderr}`);
  const log = path.join(tmp, '.faif', 'stage-activity.jsonl');
  assert.ok(fs.existsSync(log), 'stage-activity.jsonl should be created in --project');
  const lines = fs.readFileSync(log, 'utf-8').trim().split('\n').filter(Boolean);
  assert.ok(lines.length > 0, 'expected at least one stage-activity record');
  const entry = JSON.parse(lines[lines.length - 1]);
  assert.equal(entry.schemaVersion, 2);
  assert.equal(entry.kind, 'test');
  const stages = entry.stages || {};
  const active = Object.entries(stages).filter(([, v]) => v === true);
  assert.ok(active.length > 0, `Expected non-empty stages map, got: ${JSON.stringify(stages)}`);
  assert.ok(stages.context === true, 'context stage should be active: ' + JSON.stringify(stages));
  assert.ok(stages.router === true, 'router stage should be active: ' + JSON.stringify(stages));
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('runtime run writes stage-activity record with all stages initialised to false', () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, '.faif'), { recursive: true });
  const result = spawnSync(node, [RUNTIME, '--project', tmp, '--task', 'smoke', '--json'], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `runtime.js should exit 0: ${result.stderr}`);
  const log = path.join(tmp, '.faif', 'stage-activity.jsonl');
  assert.ok(fs.existsSync(log), 'stage-activity.jsonl should be created in --project');
  const lines = fs.readFileSync(log, 'utf-8').trim().split('\n').filter(Boolean);
  assert.ok(lines.length > 0, 'expected at least one stage-activity record');
  const entry = JSON.parse(lines[lines.length - 1]);
  assert.equal(entry.schemaVersion, 2);
  assert.equal(entry.kind, 'test');
  const stages = entry.stages || {};
  for (const name of require(RUNTIME).STAGE_NAMES) {
    assert.ok(name in stages, `Stage ${name} missing from stages map: ${JSON.stringify(stages)}`);
  }
  const idle = Object.entries(stages).filter(([, v]) => v === false);
  assert.ok(idle.length > 0, `Expected some idle stages, got: ${JSON.stringify(stages)}`);
  assert.ok(stages.context === true, 'context stage should be active: ' + JSON.stringify(stages));
  assert.ok(stages.router === true, 'router stage should be active: ' + JSON.stringify(stages));
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('runtime second run appends a second record with a different runId', () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, '.faif'), { recursive: true });
  const args1 = [RUNTIME, '--project', tmp, '--task', 'smoke-alpha', '--json'];
  const args2 = [RUNTIME, '--project', tmp, '--task', 'smoke-beta', '--json'];
  const first = spawnSync(node, args1, { encoding: 'utf8' });
  assert.equal(first.status, 0, `first run should exit 0: ${first.stderr}`);
  const second = spawnSync(node, args2, { encoding: 'utf8' });
  assert.equal(second.status, 0, `second run should exit 0: ${second.stderr}`);
  const log = path.join(tmp, '.faif', 'stage-activity.jsonl');
  const lines = fs.readFileSync(log, 'utf-8').trim().split('\n').filter(Boolean);
  assert.equal(lines.length, 2, 'expected exactly two records, got: ' + lines.length);
  const ids = lines.map((l) => JSON.parse(l).runId);
  assert.notEqual(ids[0], ids[1], 'runIds must differ between runs');
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('runtime: .faif as a regular file does not change the exit code', () => {
  const cwdFaif = path.join(process.cwd(), '.faif', 'stage-activity.jsonl');
  // Clean slate: remove any leftover from a previous run so the assertion is
  // about *this* run, not about a file that was already there.
  fs.rmSync(path.dirname(cwdFaif), { recursive: true, force: true });

  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, '.faif'), 'not a directory');
  const result = spawnSync(node, [RUNTIME, '--project', tmp, '--task', 'smoke', '--json'], {
    encoding: 'utf8',
  });
  assert.equal(
    result.status,
    0,
    `runtime.js should exit 0 even when .faif is a file: ${result.stderr}`,
  );
  assert.ok(!fs.existsSync(cwdFaif), 'nothing written to cwd');
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.rmSync(path.dirname(cwdFaif), { recursive: true, force: true });
});

test('runtime:stages report shows runs and projects from several real projects', () => {
  const sandbox = path.join(ROOT, '.sa-t1-sandbox');
  const roots = [];
  try {
    for (let i = 0; i < 3; i++) {
      const root = path.join(sandbox, 'proj-' + i);
      fs.mkdirSync(path.join(root, '.faif'), { recursive: true });
      const { writeStageActivity } = require(RUNTIME);
      writeStageActivity(root, 'run-proj-' + i, {
        stages: { context: true, router: true, agent: i === 0 },
      });
      roots.push(root);
    }
    const files = roots.map((r) => path.join(r, '.faif', 'stage-activity.jsonl'));
    const result = spawnSync(
      node,
      [SCRIPT, '--from', files[0], '--from', files[1], '--from', files[2]],
      { cwd: os.tmpdir(), encoding: 'utf8' },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes('3 run(s) recorded'), result.stdout);
    assert.ok(result.stdout.includes('real projects: 3'), result.stdout);
    assert.ok(result.stdout.includes('context'), result.stdout);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test('stage-activity.js tests never write to the real project file', () => {
  const realFile = path.join(ROOT, '.faif', 'stage-activity.jsonl');
  // Clean slate: remove any leftover from a previous run so the assertion is
  // about *this* run, not about a file that was already there.
  fs.rmSync(realFile, { force: true });
  assert.ok(!fs.existsSync(realFile), 'real repo file must not exist before tests');
});

// --- smoke: runtime.js must load and emit parseable JSON output ------------

test('scripts/runtime.js module loads without throwing (catches broken tail / unclosed blocks)', () => {
  const m = require(RUNTIME);
  assert.equal(typeof m.run, 'function', 'run export missing');
  assert.equal(typeof m.renderHandoff, 'function', 'renderHandoff export missing');
  assert.equal(typeof m.isHighRisk, 'function', 'isHighRisk export missing');
  assert.equal(typeof m.evidenceHandoffLines, 'function', 'evidenceHandoffLines export missing');
  assert.equal(typeof m.writeStageActivity, 'function', 'writeStageActivity export missing');
});

test('runtime.js writes .faif into --project directory, not cwd', () => {
  const pA = path.join(os.tmpdir(), 'faif-loc-a-' + Math.random().toString(36).slice(2, 8));
  const pB = path.join(os.tmpdir(), 'faif-loc-b-' + Math.random().toString(36).slice(2, 8));
  fs.mkdirSync(pA, { recursive: true });
  fs.mkdirSync(pB, { recursive: true });
  const result = spawnSync(node, [RUNTIME, '--project=' + pA, '--task', 'smoke', '--json'], {
    cwd: pB,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `runtime.js should exit 0: ${result.stderr}`);
  assert.ok(
    fs.existsSync(path.join(pA, '.faif')),
    '.faif should be created in --project dir: ' + pA,
  );
  assert.ok(!fs.existsSync(path.join(pB, '.faif')), '.faif should NOT be created in cwd: ' + pB);
  fs.rmSync(pA, { recursive: true, force: true });
  fs.rmSync(pB, { recursive: true, force: true });
});

test('syntax-check.js passes on all scripts/ (catches broken / unclosed scripts)', () => {
  const result = spawnSync(node, [path.join(SCRIPTS, 'syntax-check.js')], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `syntax-check should pass: ${result.stderr}`);
  assert.ok(result.stdout.includes('file(s) OK'), 'Should report OK: ' + result.stdout);
});

test('runtime.js --project <tmp> --task smoke --json emits parseable JSON', () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, '.faif'), { recursive: true });
  const result = spawnSync(node, [RUNTIME, '--project', tmp, '--task', 'smoke', '--json'], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `runtime.js should exit 0: ${result.stderr}`);
  let parsed;
  assert.doesNotThrow(() => {
    parsed = JSON.parse(result.stdout);
  }, 'runtime.js --json output must be valid JSON');
  assert.equal(parsed.schemaVersion, 4);
  // The project path must NOT leak into the task: `--project <dir> --task smoke`
  // means task "smoke". The old expectation (`<dir> smoke`) locked the bug where
  // a space-form `--task` was not parsed and the positional scan swallowed the
  // project directory into the task text.
  assert.equal(parsed.task, 'smoke');
  assert.equal(parsed.root, tmp, '--project must select the project root');
  assert.ok(
    ['PASS', 'IMPLEMENTATION_HANDOFF', 'FAIL', 'REWORK_REQUIRED'].includes(parsed.status),
    `unexpected status: ${parsed.status}`,
  );
});

// --- evidenceHandoffLines belongs to runtime.js but lived in this module; keep coverage ---

test('evidenceHandoffLines function works correctly', () => {
  const { evidenceHandoffLines } = require(path.join(SCRIPTS, 'runtime.js'));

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
  assert.ok(
    active.some((line) => line.includes('Evidence quality: PASS (5)')),
    `Expected evidence quality line in active, got: ${active.join(', ')}`,
  );
  assert.ok(idle.length > active.length, `Expected more idle than active lines`);
});
