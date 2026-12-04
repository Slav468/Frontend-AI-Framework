#!/usr/bin/env node
// keyword-match.js — shared keyword matcher for task routing.
//
// Pure functions, no side effects: route-task.js (trigger routing) and
// context-engine.js (on-demand skill activation) both match task text
// against keyword lists and must agree on what a hit is. Keeping the
// matcher in one place prevents the two routers from drifting — e.g. one
// firing on "perf" inside "perfect" while the other does not.

// Word-boundary match so that a generic keyword like "тест" does not fire
// inside "контекст", and a short Latin keyword like "perf" does not fire
// inside "perfect". The keyword is bounded by non-word characters on both
// sides; regex metacharacters in the keyword are escaped.
//
// Cyrillic keyword tokens of five or more letters ending in an open vowel /
// ь / й are stemmed by dropping that final letter before matching: Russian
// triggers store keywords in mixed word forms («утечку памяти» — accusative,
// «размонтир» — a hand-truncated stem), but a task text produces its own
// inflection («утечка памяти», «утечки памяти»). The Cyrillic prefix match
// below already tolerates trailing inflection when the keyword IS a stem;
// stemming the keyword makes that same tolerance cover keyword tokens that
// were written as full word forms. Deterministic, no NLP — only the keyword
// is stemmed, never the task text; tokens shorter than five letters («не»,
// «баг») and consonant-final stems («размонтир», «оптимизац») are kept as
// written. Latin tokens are never stemmed, so "api" still cannot fire
// inside "apiary".
function stemKeywordToken(token) {
  return /^[а-яё]{4,}[аеёиоуыэюяьй]$/i.test(token) ? token.slice(0, -1) : token;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function wordMatch(haystack, needle) {
  const tokens = needle.trim().split(/\s+/);
  const inPrefixBand = (token) => /[а-яё]/i.test(token) && token.length >= 3 && token.length <= 14;
  const parts = tokens.map((token) => {
    if (tokens.length === 1) {
      // Single Cyrillic token in the 3..14 band: exactly the prefix semantics
      // route-task has always had (needle + trailing word chars), plus the
      // stem so a keyword stored as a word form meets every other inflection.
      if (inPrefixBand(token)) return escapeRe(stemKeywordToken(token)) + '[a-zа-яё0-9]*';
      return escapeRe(token) + '(?![a-zа-яё0-9])';
    }
    // Multi-token phrase: a stemmed token (≥5 letters) allows trailing
    // inflection; short tokens stay whole words — "не" must not fire
    // inside "неважно работает".
    const stem = inPrefixBand(token) ? stemKeywordToken(token) : token;
    return /[а-яё]/i.test(stem) && stem.length >= 5
      ? escapeRe(stem) + '[a-zа-яё0-9]*'
      : escapeRe(token) + '(?![a-zа-яё0-9])';
  });
  const re = new RegExp(
    '(?:^|[^a-zа-я0-9])' + parts.join('(?:[^a-zа-яё0-9]+)') + '(?:[^a-zа-яё0-9]|$)',
    'i',
  );
  return re.test(haystack);
}

module.exports = { stemKeywordToken, wordMatch };
