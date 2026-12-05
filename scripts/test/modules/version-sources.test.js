// scripts/test/modules/version-sources.test.js
// Guards scripts/shared/version-sources.js — the one list of documents that
// restate the version, read by both health.js and release.js.
//
// The list went stale in two directions at once: health.js matched "vX.Y.Z"
// only (so "(1.9.1)" in AGENTS.md passed) and skipped llms*.txt entirely,
// while release.js bumped a separate four-file list. A misspelled path in
// VERSION_SOURCES would be the same failure again — health.js skips a file it
// cannot find — so the paths are checked against the tree.
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS } = require('./helpers.js');
const { VERSION_SOURCES, staleMentions, replaceVersion } = require(
  path.join(SCRIPTS, 'shared', 'version-sources.js'),
);

test('every version source exists — a missing path would be skipped silently', () => {
  const missing = VERSION_SOURCES.filter((f) => !fs.existsSync(path.join(ROOT, f)));
  assert.deepEqual(
    missing,
    [],
    `VERSION_SOURCES name files that do not exist: ${missing.join(', ')}`,
  );
});

test('health.js and release.js read the shared list instead of their own', () => {
  for (const script of ['health.js', 'release.js']) {
    const src = fs.readFileSync(path.join(SCRIPTS, script), 'utf8');
    assert.match(
      src,
      /require\(['"]\.\/shared\/version-sources['"]\)/,
      `${script} must require the shared list`,
    );
  }
  // The hand-written list that let llms*.txt stay on 1.8.0 must not come back.
  const health = fs.readFileSync(path.join(SCRIPTS, 'health.js'), 'utf8');
  assert.doesNotMatch(health, /\['README\.md', 'USAGE\.md'/);
  const release = fs.readFileSync(path.join(SCRIPTS, 'release.js'), 'utf8');
  assert.doesNotMatch(release, /\['README\.md', 'USAGE\.md'/);
});

test('staleMentions finds both spellings and reports the line', () => {
  const text = [
    'version (1.9.1) and v1.11.0',
    'Version: 1.8.0',
    'see v1.11.0; node >=22.13; nothing else',
  ].join('\n');
  assert.deepEqual(staleMentions(text, '1.11.0'), [
    { version: '1.9.1', line: 1 },
    { version: '1.8.0', line: 2 },
  ]);
});

test('staleMentions does not read a dependency version as a release', () => {
  // Two parts, a "v" glued to a longer number, a fourth part: none is X.Y.Z.
  assert.deepEqual(staleMentions('Node 22.13\nv21.11.0\n1.11.0.1', '1.11.0'), [
    { version: '21.11.0', line: 2 },
  ]);
});

test('staleMentions handles CRLF and returns nothing for a clean document', () => {
  assert.deepEqual(staleMentions('v1.11.0\r\n(v1.11.0)\r\n', '1.11.0'), []);
  assert.deepEqual(staleMentions('', '1.11.0'), []);
});

test('replaceVersion rewrites both spellings into the canonical "vX.Y.Z"', () => {
  assert.equal(
    replaceVersion('a (1.9.1) b v1.9.1 c 21.9.1 d v1.9.1.1', '1.9.1', '1.12.0'),
    'a (v1.12.0) b v1.12.0 c 21.9.1 d v1.9.1.1',
  );
});

test('replaceVersion escapes regex characters and returns the input when nothing matches', () => {
  const text = 'nothing to bump here';
  assert.ok(replaceVersion(text, '1.9.1', '1.12.0') === text);
  assert.equal(replaceVersion('v1.1.1', '1.1.1', '1.1.2'), 'v1.1.2');
});
