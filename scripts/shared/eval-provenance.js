// scripts/shared/eval-provenance.js — the eval result contract.
//
// Two things define an eval result: its provenance block and its score. Both
// were parsed in three scripts (run-evals.js, evals-staleness.js, evals-ci.js)
// with three slightly different regexes. A drift between those copies means
// a result accepted by one gate and rejected by another — the score is what
// the CI threshold is computed from, so the copies must not diverge.
//
// This module is the single place both contracts live.

'use strict';

/**
 * @param {string} text  raw markdown of an eval result file
 * @returns {{valid: boolean, reason?: string}}
 */
function parseProvenance(text) {
    const t = text.replace(/\r\n/g, '\n');
    const fm = t.match(/^---\n([\s\S]*?)\n---/);
    if (!fm) return { valid: false, reason: 'no provenance frontmatter' };
    const get = (k) => {
        const m = fm[1].match(new RegExp('^' + k + ':\\s*(.+)$', 'm'));
        if (!m) return null;
        return m[1].trim().replace(/^"([\s\S]*)"$/, (_, inner) => inner.replace(/\\"/g, '"'));
    };
    const commit = get('commit');
    if (commit == null) return { valid: false, reason: 'missing commit' };
    if (!/^[0-9a-f]{7,40}$/i.test(commit))
        return { valid: false, reason: `commit is not a sha: ${commit}` };
    for (const k of ['agent', 'model', 'validated_by']) {
        const v = get(k);
        if (v == null || v === '') return { valid: false, reason: `missing ${k}` };
        if (v === '<заполнить>') return { valid: false, reason: `${k} not filled in` };
    }
    return { valid: true };
}

/**
 * The score line of an eval result: `- **Счёт**: 7/7`.
 *
 * The line must start with the score marker; trailing text after the ratio is
 * allowed (an annotation must not hide the score). A line that does not match
 * is a missing score, never a guessed one.
 *
 * @param {string} text  raw markdown of an eval result file
 * @returns {{have: number, total: number}|null}
 */
function parseScore(text) {
    const t = text.replace(/\r\n/g, '\n');
    const m = t.match(/^-\s*\*\*Счёт\*\*:\s*(\d+)\/(\d+)/m);
    if (!m) return null;
    return { have: Number(m[1]), total: Number(m[2]) };
}

module.exports = { parseProvenance, parseScore };
