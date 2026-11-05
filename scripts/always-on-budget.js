// scripts/always-on-budget.js — always-on layer token budget check.
//
// The always-on layer (alwaysOn in config/routing-v2.json) is loaded for
// *every* task, before any trigger is considered. If it grows unchecked, it
// silently consumes a large share of the per-task token budget (soft: 18k,
// hard: 35k). This script enforces a separate budget for the always-on layer
// so it cannot grow unnoticed.
//
// Usage:
//   node scripts/always-on-budget.js            // report (exit 0 if OK)
//   node scripts/always-on-budget.js --check    // CI gate (exit 1 on fail)
//
// Exit 1 if:
//   - any always-on file is missing
//   - total always-on tokens exceed alwaysOnBudgetTokens
// Exit 0 otherwise (with a WARN at >= 80% of budget).

'use strict';

const fs = require('fs');
const path = require('path');
const { fileTokens } = require('./shared/layout-parse');

const root = path.resolve(__dirname, '..');
const ROUTING = path.join(root, 'config', 'routing-v2.json');

const routing = JSON.parse(fs.readFileSync(ROUTING, 'utf8'));
const alwaysOn = routing.alwaysOn || [];
const budget = routing.alwaysOnBudgetTokens || 8000;
const WARN_RATIO = 0.8;

function main() {
  let totalTokens = 0;
  let fail = false;
  const problems = [];

  if (!Array.isArray(alwaysOn) || alwaysOn.length === 0) {
    console.log('always-on layer: empty (nothing to check)');
    return 0;
  }

  console.log(`always-on layer: ${alwaysOn.length} file(s), budget ${budget} tokens`);

  for (const ref of alwaysOn) {
    const file = path.join(root, ref + '.md');
    if (!fs.existsSync(file)) {
      problems.push(`MISSING: ${ref}.md (declared in alwaysOn but file does not exist)`);
      fail = true;
      continue;
    }
    const tokens = fileTokens(file);
    totalTokens += tokens;
    const ratio = tokens / budget;
    const flag = ratio >= WARN_RATIO ? '  WARN' : '';
    console.log(`  ${ref.padEnd(50)} ${String(tokens).padStart(5)} tokens${flag}`);
    if (ratio >= WARN_RATIO && tokens < budget) {
      problems.push(
        `WARN: ${ref}.md uses ${tokens} tokens (${Math.round(ratio * 100)}% of always-on budget)`,
      );
    }
  }

  const totalRatio = totalTokens / budget;
  const totalFlag = totalRatio >= WARN_RATIO ? '  WARN' : '';
  console.log(`\n  total: ${totalTokens} tokens / ${budget} budget${totalFlag}`);

  if (totalTokens > budget) {
    problems.push(`FAIL: always-on layer uses ${totalTokens} tokens, exceeds budget of ${budget}`);
    fail = true;
  } else if (totalRatio >= WARN_RATIO) {
    problems.push(
      `WARN: always-on layer uses ${totalTokens} tokens (${Math.round(totalRatio * 100)}% of budget)`,
    );
  }

  if (problems.length) {
    console.log('\n' + problems.join('\n'));
  }

  if (fail) {
    console.error(`\nFAIL: always-on budget check failed.`);
    process.exit(1);
  }
  console.log('\nalways-on budget OK.');
  process.exit(0);
}

main();
