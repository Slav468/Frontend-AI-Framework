// scripts/test/modules/build-coverage.test.js
// Guards build-coverage.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('build-coverage.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'build-coverage.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('build-coverage.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'build-coverage.js'));
    assert.ok(mod.default, 'must have default export');
});
