// scripts/test/modules/config-adapter-registry.test.js
// Guards config-adapter-registry.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('config-adapter-registry.js parses without errors', () => {
    const r = spawnSync(
        process.execPath,
        ['--check', path.join(SCRIPTS, 'config-adapter-registry.js')],
        { encoding: 'utf8' },
    );
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('config-adapter-registry.js exports expected function', () => {
    const mod = require(path.join(SCRIPTS, 'config-adapter-registry.js'));
    assert.ok(mod.resolveAdapter, 'must export resolveAdapter function');
});
