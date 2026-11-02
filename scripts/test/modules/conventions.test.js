// scripts/test/modules/conventions.test.js
// Guards conventions.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('conventions.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'conventions.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('conventions.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'conventions.js'));
    assert.ok(mod.conventions, 'must export conventions');
});
