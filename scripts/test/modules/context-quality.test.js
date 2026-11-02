// scripts/test/modules/context-quality.test.js
// Guards context-quality.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('context-quality.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'context-quality.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('context-quality.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'context-quality.js'));
    assert.ok(mod.qualityGates, 'must export qualityGates function');
});
