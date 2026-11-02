// scripts/test/modules/changelog-excerpt.test.js
// Guards changelog-excerpt.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('changelog-excerpt.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'changelog-excerpt.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('changelog-excerpt.js has required function', () => {
    const mod = require(path.join(SCRIPTS, 'changelog-excerpt.js'));
    assert.ok(mod.changes, 'must export changes function');
});
