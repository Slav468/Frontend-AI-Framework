// scripts/test/modules/language-report.test.js
// Tests for scripts/language-report.js.
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, test, ROOT, SCRIPTS, node, spawnSync, fs, path } = require('./helpers.js');

const LANG_REPORT = path.join(SCRIPTS, 'language-report.js');

test('language-report: cyrillicShare returns 0 for text without letters', () => {
  const { cyrillicShare } = require(LANG_REPORT);
  assert.equal(cyrillicShare('12345 !@#$'), 0);
  assert.equal(cyrillicShare(''), 0);
});

test('language-report: cyrillicShare detects pure English', () => {
  const { cyrillicShare } = require(LANG_REPORT);
  assert.equal(cyrillicShare('Hello World'), 0);
});

test('language-report: cyrillicShare detects pure Russian', () => {
  const { cyrillicShare } = require(LANG_REPORT);
  assert.equal(cyrillicShare('Привет мир'), 1);
});

test('language-report: cyrillicShare detects mixed', () => {
  const { cyrillicShare } = require(LANG_REPORT);
  const share = cyrillicShare('Hello Привет');
  assert.ok(share > 0 && share < 1, `expected share between 0 and 1, got ${share}`);
});

test('language-report: languageOf thresholds', () => {
  const { languageOf } = require(LANG_REPORT);
  assert.equal(languageOf(0), 'EN');
  assert.equal(languageOf(0.04), 'EN');
  assert.equal(languageOf(0.05), 'MIXED');
  assert.equal(languageOf(0.49), 'MIXED');
  assert.equal(languageOf(0.5), 'MIXED');
  assert.equal(languageOf(0.51), 'RU');
  assert.equal(languageOf(1), 'RU');
});

test('language-report: finds Md files in root and docs', () => {
  const { findMdFiles } = require(LANG_REPORT);
  const files = findMdFiles(path.join(ROOT, 'docs'));
  assert.ok(files.length > 0, 'expected to find .md files in docs/');
  for (const f of files) {
    assert.ok(f.endsWith('.md'), `expected .md file, got ${f}`);
  }
});

test('language-report: CLI runs without error', () => {
  const r = spawnSync(node, [LANG_REPORT, '--json'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `language-report.js should exit 0: ${r.stderr}`);
  const parsed = JSON.parse(r.stdout);
  assert.ok(parsed.summary, 'expected summary in output');
  assert.ok(parsed.files, 'expected files in output');
  assert.equal(
    parsed.summary.RU + parsed.summary.EN + parsed.summary.MIXED,
    parsed.files.length,
    'summary counts must equal total files',
  );
});

test('language-report: USAGE.md is RU (>50% cyrillic)', () => {
  const { cyrillicShare, languageOf } = require(LANG_REPORT);
  const text = fs.readFileSync(path.join(ROOT, 'USAGE.md'), 'utf-8');
  const share = cyrillicShare(text);
  assert.equal(
    languageOf(share),
    'RU',
    `USAGE.md should be RU, got ${languageOf(share)} at ${share * 100}%`,
  );
});

test('language-report: USAGE.en.md is EN (<5% cyrillic)', () => {
  const { cyrillicShare, languageOf } = require(LANG_REPORT);
  const text = fs.readFileSync(path.join(ROOT, 'USAGE.en.md'), 'utf-8');
  const share = cyrillicShare(text);
  assert.equal(
    languageOf(share),
    'EN',
    `USAGE.en.md should be EN, got ${languageOf(share)} at ${share * 100}%`,
  );
});
