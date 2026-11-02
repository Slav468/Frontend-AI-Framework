// scripts/test/modules/diagnostics.test.js
// Guards diagnostics.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('diagnostics.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'diagnostics.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('diagnostics.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'diagnostics.js'));
    assert.ok(mod.detect, 'must export detect function');
});
