// scripts/shared/version-sources.js — the documents that restate the version.
//
// package.json is the single source of the version; these documents repeat it
// for readers and for LLM index files. Every repeat is a place the number goes
// stale: AGENTS.md carried "(1.9.1)" and llms*.txt "1.8.0" next to
// package.json 1.11.0, and nothing looked — health.js matched "vX.Y.Z" only
// and skipped llms*.txt, release.js bumped four hand-listed files.
//
// One list, one matcher, two readers: health.js fails on a stale mention,
// release.js rewrites the previous version into the new one.
//
// A version in these documents is always written for the release of this
// repository. A dependency or runtime version ("Node 22.13") is not a release
// mention and must not be spelled as a bare X.Y.Z here — the matcher would
// rightly report it as a stale release.

'use strict';

/** Documents that restate the version, relative to the repository root. */
const VERSION_SOURCES = [
  'README.md',
  'USAGE.md',
  'USAGE.en.md',
  'AGENTS.md',
  'llms.txt',
  'llms-full.txt',
  'context/task-state.md',
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A release mention is `X.Y.Z` with an optional leading "v". The leading group
// keeps a longer number from hiding one ("21.11.0" does not contain a mention
// of 1.11.0); the lookahead rejects a fourth part ("1.11.0.1").
const ANY_MENTION = /(^|[^v\d.])v?(\d+\.\d+\.\d+)(?![\d.])/g;

/**
 * Every release mention in `text` that differs from `currentVersion`.
 *
 * @param {string} text
 * @param {string} currentVersion  the package.json version, e.g. "1.11.0"
 * @returns {{version: string, line: number}[]}  line is 1-based
 */
function staleMentions(text, currentVersion) {
  const stale = [];
  text.split(/\r?\n/).forEach((line, i) => {
    for (const m of line.matchAll(ANY_MENTION)) {
      if (m[2] !== currentVersion) stale.push({ version: m[2], line: i + 1 });
    }
  });
  return stale;
}

/**
 * Rewrite every mention of `from` as `v<to>` — the canonical spelling both
 * readers write and match. Returns the input itself when nothing matched.
 *
 * @param {string} text
 * @param {string} from  the previous version, e.g. "1.11.0"
 * @param {string} to    the released version, e.g. "1.12.0"
 * @returns {string}
 */
function replaceVersion(text, from, to) {
  if (!text.includes(from)) return text;
  return text.replace(new RegExp(`(^|[^v\\d.])v?${escapeRe(from)}(?![\\d.])`, 'g'), `$1v${to}`);
}

module.exports = { VERSION_SOURCES, staleMentions, replaceVersion };
