// scripts/test/modules/coverage.test.js
// Guards coverage.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('coverage.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'coverage.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('coverage.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'coverage.js'));
    assert.ok(mod.generate, 'must export generate function');
});
