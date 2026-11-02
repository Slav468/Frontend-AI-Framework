// scripts/test/modules/evals-ci.test.js
// Guards evals-ci.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('evals-ci.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'evals-ci.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('evals-ci.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'evals-ci.js'));
    assert.ok(mod.run, 'must export run function');
});
