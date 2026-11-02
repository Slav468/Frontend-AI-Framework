// scripts/test/modules/count.test.js
// Guards count.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('count.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'count.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('count.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'count.js'));
    assert.ok(mod.check, 'must export check function');
});
