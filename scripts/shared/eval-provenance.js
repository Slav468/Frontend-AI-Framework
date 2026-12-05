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
 * The score of an eval result, in either accepted form:
 *
 *   1. `- **Счёт**: 7/7` — a list item that starts with the score marker;
 *      trailing text after the ratio is allowed (an annotation must not hide
 *      the score).
 *   2. `**7/7 (100%)** — …` — a bold ratio opening the `## Итог` section.
 *
 * Form 2 is anchored to its heading on purpose: a result can quote another
 * ratio in bold before the summary (EVAL-30 has "аудит **29/40 = strong**").
 * Twenty results were written in form 2 while only form 1 was read, so the
 * CI threshold — computed from this number — silently skipped them.
 *
 * A text that matches neither form has no score, never a guessed one.
 *
 * @param {string} text  raw markdown of an eval result file
 * @returns {{have: number, total: number}|null}
 */
function parseScore(text) {
  const t = text.replace(/\r\n/g, '\n');
  const line = t.match(/^-\s*\*\*Счёт\*\*:\s*(\d+)\/(\d+)/m);
  if (line) return { have: Number(line[1]), total: Number(line[2]) };
  const summary = t.match(/^## Итог[^\n]*$/m);
  if (!summary) return null;
  const rest = t.slice(summary.index + summary[0].length);
  const end = rest.search(/^## /m);
  const body = end === -1 ? rest : rest.slice(0, end);
  const bold = body.match(/\*\*\s*(\d+)\s*\/\s*(\d+)(?![\d.])/);
  return bold ? { have: Number(bold[1]), total: Number(bold[2]) } : null;
}

module.exports = { parseProvenance, parseScore };
