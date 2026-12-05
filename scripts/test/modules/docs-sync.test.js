// scripts/test/modules/docs-sync.test.js
// Guards docs-sync.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const {
  assert,
  fs,
  makeTmp,
  path,
  run,
  test,
  SCRIPTS,
  fixtureScript,
  spawnSync,
} = require('./helpers.js');

test('docs-sync.js parses without errors', () => {
  const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'docs-sync.js')], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

// --- a fixture repository for docs-sync ----------------------------------------
// The script runs when required and exits non-zero for a repository that is out
// of sync. Required in this process it would end the whole test run with a bare
// "test failed" — so every test below runs it as a child, on a fixture that is
// in sync unless a test breaks exactly one thing on purpose.

const VERIFIED_ROW = '| Node.js `>=22.13.0` | VERIFIED | CI runs Node 22 |';
const NODE_22_LEG = [
  'jobs:',
  '  validate:',
  '    strategy:',
  '      matrix:',
  '        include:',
  '          - os: ubuntu-latest',
  '            node-version: 22',
  '',
].join('\n');

function docsSyncFixture(overrides = {}) {
  const tmp = makeTmp();
  const put = (rel, body) => {
    const file = path.join(tmp, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  };
  put('docs/evals/EVAL-01.md', '# EVAL-01\n');
  put('docs/evals/README.md', 'Run `npm run evals:ci` before every release.\n');
  put(
    'docs/GREENFIELD-COMPATIBLE-SET.md',
    [
      '| Area | Level | Evidence |',
      '| --- | --- | --- |',
      overrides.nodeRow || VERIFIED_ROW,
      '',
    ].join('\n'),
  );
  put('package.json', JSON.stringify({ engines: { node: overrides.engines || '>=22.13.0' } }));
  put('docs/IMPROVEMENT-PLAN.md', '## P1\n## P2\n## P3\n## P4\n');
  put('.github/workflows/validate.yml', overrides.workflow || NODE_22_LEG);
  fixtureScript(tmp, 'docs-sync.js');
  return { tmp, r: run('docs-sync.js', [tmp], { cwd: tmp }) };
}

test('docs-sync.js has expected exports', () => {
  const { tmp } = docsSyncFixture();
  const r = spawnSync(
    process.execPath,
    [
      '-e',
      "const m = require(process.argv[1]); process.exit(typeof m.sync === 'function' ? 0 : 3)",
      path.join(tmp, 'scripts', 'docs-sync.js'),
    ],
    { encoding: 'utf8', cwd: tmp },
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

// --- C3: the Node row of docs/GREENFIELD-COMPATIBLE-SET.md --------------------
// The check used to pass as long as the word DECLARED appeared anywhere in the
// file — which the legend alone provided — so the row could say anything.

test('docs-sync accepts a VERIFIED Node row that quotes the floor and is backed by CI', () => {
  const { r } = docsSyncFixture();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK\s+\[greenfield-node-row-level\]/);
  assert.match(r.stdout, /OK\s+\[greenfield-node-row-backing\]/);
});

test('docs-sync rejects a Node row whose level is not VERIFIED', () => {
  const { r } = docsSyncFixture({
    nodeRow: '| Node.js `>=22.13.0` | DECLARED | `package.json` `engines` |',
  });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /FAIL \[greenfield-node-row-level\].*found: DECLARED/);
});

test('docs-sync rejects a Node row that quotes a floor other than engines.node', () => {
  const { r } = docsSyncFixture({ engines: '>=22.14.0' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /FAIL \[greenfield-node-row-floor\]/);
});

test('docs-sync rejects a VERIFIED Node row once CI stops running the floor major', () => {
  const { r } = docsSyncFixture({
    workflow: NODE_22_LEG.replace('node-version: 22', 'node-version: 24'),
  });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /FAIL \[greenfield-node-row-backing\].*runs Node 22/);
});

test('the repository itself passes docs-sync', () => {
  const r = run('docs-sync.js');
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
