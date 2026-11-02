// scripts/test/modules/evals-check.test.js
// Guards evals-check.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('evals-check.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'evals-check.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('evals-check.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'evals-check.js'));
    assert.ok(mod.check, 'must export check function');
});
