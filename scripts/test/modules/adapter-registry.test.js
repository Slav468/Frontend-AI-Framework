// scripts/test/modules/adapter-registry.test.js
// Guards adapter-registry.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('adapter-registry.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'adapter-registry.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('adapter-registry.js exports expected adapters', () => {
    const mod = require(path.join(SCRIPTS, 'adapter-registry.js'));
    assert.ok(mod.adapterRegistry, 'must export adapterRegistry');
});
