// scripts/shared/eval-provenance.js — the eval provenance contract.
//
// Extracted because `parseProvenance` was byte-identical in run-evals.js and
// evals-staleness.js. The two scripts answer different questions — one runs the
// catalog, the other judges whether results are stale — and a drift between their
// copies would mean a result accepted by one and rejected by the other.
//
// A valid result must name the commit it was produced at, the agent and model
// that produced it, and who validated it. The `<заполнить>` placeholder is
// rejected explicitly: an unfilled template that passes validation is a
// provenance record that proves nothing.
'use strict';

/**
 * @param {string} text  raw markdown of an eval result file
 * @returns {{valid: boolean, reason?: string}}
 */
function parseProvenance(text) {
  const t = text.replace(/\r\n/g, "\n");
  const fm = t.match(/^---\n([\s\S]*?)\n---/);
  if (!fm) return { valid: false, reason: "no provenance frontmatter" };
  const get = (k) => {
    const m = fm[1].match(new RegExp("^" + k + ":\\s*(.+)$", "m"));
    if (!m) return null;
    return m[1]
      .trim()
      .replace(/^"([\s\S]*)"$/, (_, inner) => inner.replace(/\\"/g, '"'));
  };
  const commit = get("commit");
  if (commit == null) return { valid: false, reason: "missing commit" };
  if (!/^[0-9a-f]{7,40}$/i.test(commit))
    return { valid: false, reason: `commit is not a sha: ${commit}` };
  for (const k of ["agent", "model", "validated_by"]) {
    const v = get(k);
    if (v == null || v === "") return { valid: false, reason: `missing ${k}` };
    if (v === "<заполнить>")
      return { valid: false, reason: `${k} not filled in` };
  }
  return { valid: true };
}

module.exports = { parseProvenance };
