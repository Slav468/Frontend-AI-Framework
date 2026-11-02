// scripts/test/modules/benchmark-matrix.test.js
// Guards benchmark-matrix.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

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
