// scripts/test/modules/evals-staleness.test.js
// Guards evals-staleness.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('evals-staleness.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'evals-staleness.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('evals-staleness.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'evals-staleness.js'));
    assert.ok(mod.check, 'must export check function');
});
