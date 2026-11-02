// scripts/test/modules/constraints.test.js
// Guards constraints.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('constraints.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'constraints.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('constraints.js has required exports', () => {
    const mod = require(path.join(SCRIPTS, 'constraints.js'));
    assert.ok(mod.applyConstraints, 'must export applyConstraints function');
});
