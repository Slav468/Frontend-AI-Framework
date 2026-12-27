#!/usr/bin/env node
// scripts/report-contract.js — deterministic final-report contract v1.
//
// GAP-20261226-001: on an independent host (Cline CLI / glm-5.3) the report
// gate's non-mechanical items — assumption labeling and next steps — did not
// land via bootstrap prose across four measured runs (3/6, 3/6, 4/6, 3/6 on
// EVAL-15). A prose instruction the model can skip is not a gate; a check the
// runtime enforces is. This module is that check: given the agent's final
// report text, it verifies the two contract rules and returns issues worded
// as remediation, so the rework loop can hand them straight back to the agent.
//
// The check is deliberately cheap and dumb: case-insensitive marker matching
// over the report text, markers and remediation texts live in
// config/report-contract-v1.json (add a language there, never here). It does
// not attempt to judge whether the assumptions are TRUE - that is the judge's
// job - only that the report acknowledges the category. An agent that writes
// "Assumptions: none" has considered the question; one that writes nothing has
// not, and the four measured runs showed "nothing" is the default.
const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '..', 'config', 'report-contract-v1.json');
let cached = null;

function config() {
  if (cached) return cached;
  cached = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  return cached;
}

// Visible for tests: drop the cache so a test can load a modified config.
function resetCache() {
  cached = null;
}

function check(_task, reportText) {
  const cfg = config();
  const text = String(reportText || '');
  if (text.trim().length < Number(cfg.minReportChars || 1)) {
    return {
      schemaVersion: 1,
      engine: 'report-contract-v1',
      status: 'SKIP',
      issues: [],
      reason: 'no report text to hold to the contract',
      matched: {},
      reportChars: text.trim().length,
    };
  }
  const lower = text.toLowerCase();
  const issues = [];
  const matched = {};
  for (const [name, rule] of Object.entries(cfg.rules || {})) {
    const hit = (rule.markers || []).find((m) => lower.includes(String(m).toLowerCase()));
    matched[name] = Boolean(hit);
    if (!hit) issues.push(rule.issue);
  }
  return {
    schemaVersion: 1,
    engine: 'report-contract-v1',
    status: issues.length ? 'FAIL' : 'PASS',
    issues,
    matched,
    reportChars: text.trim().length,
  };
}

module.exports = { check, resetCache };

if (require.main === module) {
  const report = check(null, process.argv[2] || '');
  console.log(`FAIF Report Contract v1: ${report.status}`);
  for (const issue of report.issues) console.log(`- ISSUE: ${issue}`);
  process.exit(report.status === 'FAIL' ? 1 : 0);
}
