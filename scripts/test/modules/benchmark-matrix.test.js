// scripts/test/modules/benchmark-matrix.test.js
// Guards benchmark-matrix.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, spawnSync, makeTmp } = require('./helpers.js');

test('benchmark-matrix.js parses without errors', () => {
  const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'benchmark-matrix.js')], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('benchmark-matrix.js exports expected function', () => {
  const mod = require(path.join(SCRIPTS, 'benchmark-matrix.js'));
  assert.ok(mod.matrix, 'must export matrix function');
});

// Profile resolution: a bare --check used to read agents.example.json
// unconditionally, so the gate failed in every fresh checkout.
test('bare --check passes and names the resolved profile', () => {
  const r = spawnSync(process.execPath, [path.join(SCRIPTS, 'benchmark-matrix.js'), '--check'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `preflight failed: ${r.stderr}`);
  assert.match(r.stdout, /preflight OK \(/);
  // Fresh checkouts resolve to the stub; a developer's gitignored agents.json wins if present.
  assert.match(r.stdout, /agents\.json|agents\.stub\.json/);
});

test('--check with the explicit stub profile passes and names it', () => {
  const r = spawnSync(
    process.execPath,
    [path.join(SCRIPTS, 'benchmark-matrix.js'), '--check', '--agents=benchmarks/agents.stub.json'],
    { cwd: ROOT, encoding: 'utf8' },
  );
  assert.equal(r.status, 0, `preflight failed: ${r.stderr}`);
  assert.match(r.stdout, /preflight OK \(benchmarks\/agents\.stub\.json\)/);
});

test('--check with the example template still fails on placeholders', () => {
  const r = spawnSync(
    process.execPath,
    [
      path.join(SCRIPTS, 'benchmark-matrix.js'),
      '--check',
      '--agents=benchmarks/agents.example.json',
    ],
    { cwd: ROOT, encoding: 'utf8' },
  );
  assert.equal(r.status, 2);
  assert.match(r.stderr, /command is not configured/);
});

test('a missing explicit profile fails with remediation', () => {
  const r = spawnSync(
    process.execPath,
    [
      path.join(SCRIPTS, 'benchmark-matrix.js'),
      '--check',
      '--agents=benchmarks/agents.missing.json',
    ],
    { cwd: ROOT, encoding: 'utf8' },
  );
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /No agents profile found/);
});

// Plan mode never invokes an agent, so it is safe to run end-to-end: every row
// must be NOT_RUN/plan-only and the report must record which profile was used.
test('plan mode records the agents profile and runs nothing', () => {
  const out = path.join(makeTmp(), 'matrix-plan');
  const r = spawnSync(
    process.execPath,
    [
      path.join(SCRIPTS, 'benchmark-matrix.js'),
      '--agents=benchmarks/agents.stub.json',
      '--repetitions=1',
      `--output=${out}`,
    ],
    { cwd: ROOT, encoding: 'utf8' },
  );
  assert.equal(r.status, 0, `plan run failed: ${r.stderr}`);
  const report = JSON.parse(fs.readFileSync(path.join(out, 'matrix-report.json'), 'utf8'));
  assert.equal(report.mode, 'plan');
  assert.equal(report.agentsProfile.source, 'explicit');
  assert.equal(report.agentsProfile.path, 'benchmarks/agents.stub.json');
  assert.ok(report.runs.length > 0, 'plan must list the runs it would execute');
  for (const row of report.runs) {
    assert.equal(row.status, 'NOT_RUN');
    assert.equal(row.reason, 'plan-only');
  }
});
