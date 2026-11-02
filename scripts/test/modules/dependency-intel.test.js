// scripts/test/modules/dependency-intel.test.js
// Guards dependency-intel.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('dependency-intel.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'dependency-intel.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('dependency-intel.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'dependency-intel.js'));
    assert.ok(mod.getIntel, 'must export getIntel function');
});
