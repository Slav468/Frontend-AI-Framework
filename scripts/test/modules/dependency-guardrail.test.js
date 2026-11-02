// scripts/test/modules/dependency-guardrail.test.js
// Guards dependency-guardrail.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('dependency-guardrail.js parses without errors', () => {
    const r = spawnSync(
        process.execPath,
        ['--check', path.join(SCRIPTS, 'dependency-guardrail.js')],
        { encoding: 'utf8' },
    );
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('dependency-guardrail.js has expected exports', () => {
    const mod = require(path.join(SCRIPTS, 'dependency-guardrail.js'));
    assert.ok(mod.guardrail, 'must export guardrail function');
});
