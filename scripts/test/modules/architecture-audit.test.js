// scripts/test/modules/architecture-audit.test.js
// Guards architecture-audit.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('architecture-audit.js parses without errors', () => {
    const r = spawnSync(
        process.execPath,
        ['--check', path.join(SCRIPTS, 'architecture-audit.js')],
        {
            encoding: 'utf8',
        },
    );
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('architecture-audit.js has required functions', () => {
    const mod = require(path.join(SCRIPTS, 'architecture-audit.js'));
    assert.ok(mod.audit, 'must export audit function');
});
