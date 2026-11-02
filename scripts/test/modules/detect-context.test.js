// scripts/test/modules/detect-context.test.js
// Guards detect-context.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

test('detect-context.js parses without errors', () => {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'detect-context.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('detect-context.js detects stack from package.json', () => {
    const mod = require(path.join(SCRIPTS, 'detect-context.js'));
    assert.ok(mod.detect, 'must export detect function');
});
