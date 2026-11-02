// scripts/test/modules/docs-sync.test.js
// Guards docs-sync.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('docs-sync.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'docs-sync.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('docs-sync.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'docs-sync.js'));
    assert.ok(mod.sync, 'must export sync function');
});
