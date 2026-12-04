// scripts/test/modules/risk-classify-boundary.test.js
// The sibling matchers (risk scoring, memory retrieval, task classification)
// share the keyword-match semantics: whole words, Cyrillic inflection
// tolerance. Pins the boundary behaviour that a bare substring hit used to
// get wrong. Zero-dependency, node:test.
const assert = require('node:assert/strict');
const test = require('node:test');
const { SCRIPTS, path } = require('./helpers.js');

const risk = require(path.join(SCRIPTS, 'risk.js'));
const route = require(path.join(SCRIPTS, 'route-task.js'));

const levels = (hits) => hits.map((h) => `${h.level}:${h.evidence}`);

test('risk: "api" inside "rapid" does not score a MEDIUM api hit', () => {
  const hits = risk.scoreTask('rapid prototyping of the onboarding flow');
  assert.deepEqual(
    levels(hits).filter((h) => h.startsWith('MEDIUM')),
    [],
    `unexpected MEDIUM hits: ${levels(hits)}`,
  );
});

test('risk: plural forms from risk-v2.json still score (cookies, sessions)', () => {
  const hits = risk.scoreTask('rotate cookies and sessions for the tenant');
  assert.ok(
    levels(hits).some((h) => h.startsWith('HIGH:task:cookies')),
    `missing HIGH cookies hit: ${levels(hits)}`,
  );
  assert.ok(
    levels(hits).some((h) => h.startsWith('HIGH:task:sessions')),
    `missing HIGH sessions hit: ${levels(hits)}`,
  );
});

test('risk: singular keyword in a plural text keeps the CRITICAL path covered', () => {
  const hits = risk.scoreTask('rotate the credentials before the audit');
  assert.ok(levels(hits).some((h) => h.startsWith('CRITICAL:task:credential')));
});

test('classifyTask: Russian word forms meet their stems ("исправить ошибку")', () => {
  // "исправь" stems to "исправ" and "ошибка" to "ошибк": both now match the
  // inflected task text they describe; the substring matcher missed both.
  assert.equal(route.classifyTask('нужно исправить ошибку авторизации'), 'debug');
  assert.equal(route.classifyTask('создай кнопку входа'), 'create');
  assert.equal(route.classifyTask('обнови документацию компонента'), 'edit');
});
