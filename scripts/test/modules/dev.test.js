// scripts/test/modules/dev.test.js
// Guards dev.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('dev.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'dev.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('dev.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'dev.js'));
    assert.ok(mod.dev, 'must export dev function');
});
