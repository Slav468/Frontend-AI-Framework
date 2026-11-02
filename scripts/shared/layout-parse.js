// scripts/shared/layout-parse.js — parsing of the layout inventory.
//
// Extracted because `parseInclude` and `fileTokens` were byte-identical in
// build-coverage.js and coverage.js. Two copies of a parser is two places to fix
// a bug in, and the drift is silent: nothing fails when only one copy is edited.
//
// `parseInclude` takes the loaded layouts rather than reading them, so the
// caller keeps ownership of where the data comes from and of its caching.
'use strict';

const fs = require('fs');

/**
 * Read the `include:` section of a layout file.
 *
 * @param {string} yaml  raw layout text
 * @param {object} layouts  loaded layouts; `layouts.root` is the section map a
 *   reference must appear in, so an include pointing at an unknown section is
 *   dropped instead of silently becoming an empty one.
 * @returns {Record<string, string[]>} section -> references
 */
function parseInclude(yaml, layouts) {
    const include = {};
    const i = yaml.indexOf('include:');
    if (i === -1) return include;
    let section = null;
    for (const line of yaml.slice(i).split(/\r?\n/)) {
        const s = line.match(/^\s{2}(\w+):\s*$/);
        if (s) {
            section = s[1];
            continue;
        }
        const item = line.match(/^\s*-\s*(.+?)\s*$/);
        if (!item || !section || !layouts.root[section]) continue;
        const ref = item[1].trim().replace(/^["']|["']$/g, '');
        (include[section] = include[section] || []).push(ref);
    }
    return include;
}

/** Rough token estimate for a file, used by the coverage budget. */
function fileTokens(p) {
    if (!p || !fs.existsSync(p)) return 0;
    return Math.ceil(fs.readFileSync(p, 'utf8').length / 4);
}

module.exports = { parseInclude, fileTokens };
