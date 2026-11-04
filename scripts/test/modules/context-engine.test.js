// scripts/test/modules/context-engine.test.js
// Guards context-engine.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, path, test, SCRIPTS, spawnSync } = require('./helpers.js');

test('context-engine.js parses without errors', () => {
  const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'context-engine.js')], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});
