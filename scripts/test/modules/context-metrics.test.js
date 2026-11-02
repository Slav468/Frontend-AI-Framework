// scripts/test/modules/context-metrics.test.js
// Guards context-metrics.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('context-metrics.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'context-metrics.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('context-metrics.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'context-metrics.js'));
    assert.ok(mod.calculateMetrics, 'must export calculateMetrics function');
});
