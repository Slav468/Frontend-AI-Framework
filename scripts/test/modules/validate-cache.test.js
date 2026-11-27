// scripts/test/modules/validate-cache.test.js
// Guards the validate:fast cache key: it must react to CONTENT changes, not
// only to validator-script edits. The script-only key reported "cached pass"
// while documents had drifted (EVAL runs trusted that false green).
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, test, ROOT, SCRIPTS } = require('./helpers.js');

const vp = require(require('node:path').join(SCRIPTS, 'validate-parallel.js'));

const MANIFEST = require('node:path').join(ROOT, 'MANIFEST.json');

test('computeCacheKey is exported and deterministic', () => {
  assert.equal(typeof vp.computeCacheKey, 'function');
  assert.equal(vp.computeCacheKey(), vp.computeCacheKey());
});

test('computeCacheKey reacts to a content-layer change', () => {
  // MANIFEST.json's layer hashes cover every counted content layer, so a
  // planted drift must invalidate the key (the old script-only key ignored it
  // and reported a false "cached pass").
  const before = vp.computeCacheKey();
  const original = fs.readFileSync(MANIFEST, 'utf8');
  const planted = original.replace(/("docs": )\d+/, '$199999');
  assert.notEqual(planted, original, 'fixture: the planted manifest differs');
  try {
    fs.writeFileSync(MANIFEST, planted);
    assert.notEqual(vp.computeCacheKey(), before, 'content drift must change the key');
  } finally {
    fs.writeFileSync(MANIFEST, original);
  }
  assert.equal(vp.computeCacheKey(), before, 'restored tree restores the key');
});
