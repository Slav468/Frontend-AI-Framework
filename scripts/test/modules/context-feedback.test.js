// scripts/test/modules/context-feedback.test.js
// Guards context-feedback.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('context-feedback.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'context-feedback.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('context-feedback.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'context-feedback.js'));
    assert.ok(mod.getLifecycle, 'must export getLifecycle function');
});
