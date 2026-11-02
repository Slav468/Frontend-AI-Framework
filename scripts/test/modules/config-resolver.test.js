// scripts/test/modules/config-resolver.test.js
// Guards config-resolver.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('config-resolver.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'config-resolver.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('config-resolver.js has required exports', () => {
    const mod = require(path.join(SCRIPTS, 'config-resolver.js'));
    assert.ok(mod.resolve, 'must export resolve function');
});
