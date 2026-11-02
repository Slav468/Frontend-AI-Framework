// scripts/test/modules/context-engine.test.js
// Guards context-engine.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('context-engine.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'context-engine.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('context-engine.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'context-engine.js'));
    assert.ok(mod.buildDecisionTrace, 'must export buildDecisionTrace');
});
