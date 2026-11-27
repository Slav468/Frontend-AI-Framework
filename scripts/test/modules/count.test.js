// scripts/test/modules/count.test.js
// Guards count.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, SCRIPTS, spawnSync } = require('./helpers.js');

const COUNT = path.join(SCRIPTS, 'count.js');
const MANIFEST = path.join(SCRIPTS, '..', 'MANIFEST.json');

test('count.js parses without errors', () => {
  const r = spawnSync(process.execPath, ['--check', COUNT], { encoding: 'utf8' });
  assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('count.js has expected exports', () => {
  const mod = require(COUNT);
  assert.ok(mod.check, 'must export check function');
});

test('count.js is side-effect free when required as a module', () => {
  // Requiring the module must not execute the CLI body: count.test.js and any
  // other consumer run inside `npm test`, and the module body used to write
  // MANIFEST.json on load — silently "fixing" a stale manifest mid-test and
  // dirtying the worktree (drift that looked like foreign changes).
  const original = fs.readFileSync(MANIFEST, 'utf8');
  // Plant a manifest the planner disagrees with: if requiring still executes
  // the CLI body, this gets rewritten back to the planner's numbers.
  const planted = original.replace(/("docs": )\d+/, '$199999');
  assert.notEqual(planted, original, 'fixture: the planted manifest differs');
  try {
    fs.writeFileSync(MANIFEST, planted);
    delete require.cache[COUNT];
    require(COUNT);
    assert.equal(
      fs.readFileSync(MANIFEST, 'utf8'),
      planted,
      'require("count.js") must not rewrite MANIFEST.json',
    );
  } finally {
    fs.writeFileSync(MANIFEST, original);
  }
});
