// scripts/test/modules/routing-keyword-stem.test.js
// Keyword stemming in the trigger matcher: a keyword stored in one Russian
// word form («утечку памяти») must meet the task text in any inflection
// («утечка памяти», «утечки памяти»), while Latin keywords and short
// Cyrillic tokens stay whole words. Zero-dependency, node:test.
const assert = require('node:assert/strict');
const test = require('node:test');
const { wordMatch, stemKeywordToken } = require('../../route-task');

test('stemKeywordToken drops a final open vowel from 5+ letter tokens', () => {
  assert.equal(stemKeywordToken('утечку'), 'утечк');
  assert.equal(stemKeywordToken('памяти'), 'памят');
  // consonant-final stems are kept as written, as are short and Latin tokens
  assert.equal(stemKeywordToken('размонтир'), 'размонтир');
  assert.equal(stemKeywordToken('баг'), 'баг');
  assert.equal(stemKeywordToken('fix'), 'fix');
});

test('a keyword stored in one word form matches other inflections', () => {
  assert.equal(wordMatch('исправь утечку памяти в компоненте', 'утечку памяти'), true);
  assert.equal(wordMatch('утечка памяти при размонтировании', 'утечку памяти'), true);
  assert.equal(wordMatch('утечки памяти в хуке', 'утечку памяти'), true);
  // a hand-truncated stem in the trigger keeps its old behaviour
  assert.equal(wordMatch('компонент размонтируется дважды', 'размонтир'), true);
});

test('single-word Cyrillic keywords keep the prefix semantics', () => {
  // the whole 3..14 band matches with trailing inflection, as before
  assert.equal(wordMatch('покрой тесты сломанного хука', 'тест'), true);
  assert.equal(wordMatch('исправь баг в форме', 'баг'), true);
  assert.equal(wordMatch('оптимизируй производительность', 'производительн'), true);
});

test('short Cyrillic tokens stay whole words', () => {
  // "не" must not fire inside "неважно", "тест" not inside "контекст"
  assert.equal(wordMatch('неважно работает ли флаг', 'не работает'), false);
  assert.equal(wordMatch('контекст', 'тест'), false);
});

test('Latin keywords stay whole words', () => {
  assert.equal(wordMatch('an apiary of ideas', 'api'), false);
  assert.equal(wordMatch('fix the api client', 'api'), true);
  assert.equal(wordMatch('fix this memory leak now', 'memory leak'), true);
  // Latin has no stemming by design — the plural form does not match
  assert.equal(wordMatch('memory leaks in effect cleanup', 'memory leak'), false);
});
