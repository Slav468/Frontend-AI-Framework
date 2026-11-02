// scripts/test/modules/config-adapter-contract.test.js
// Guards config-adapter-contract.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('config-adapter-contract.js parses without errors', () => {
    const r = spawnSync(
        process.execPath,
        ['--check', path.join(SCRIPTS, 'config-adapter-contract.js')],
        { encoding: 'utf8' },
    );
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('config-adapter-contract.js has required exports', () => {
    const mod = require(path.join(SCRIPTS, 'config-adapter-contract.js'));
    assert.ok(mod.resolve, 'must export resolve function');
});
