// scripts/test/modules/benchmark.test.js
// Guards benchmark.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('benchmark.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'benchmark.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('benchmark.js exports expected function', () => {
    const mod = require(path.join(SCRIPTS, 'benchmark.js'));
    assert.ok(mod.benchmark, 'must export benchmark function');
});
