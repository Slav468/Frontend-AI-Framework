#!/usr/bin/env node
// Deterministic P2 Context Intelligence: thresholds, degradation detection and bounded optimization advice.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DEFAULTS = {
  schemaVersion: 1,
  thresholds: {
    minTaskTermCoverage: 0.5,
    minSignalCoverage: 0.8,
    minRelevance: 0.15,
    maxRedundancy: 0.45,
    maxPreferredUtilization: 1,
    maxHardUtilization: 1,
    degradationDelta: 0.15,
  },
  optimization: {
    maxFeedbackHints: 4,
    preserveCore: true,
    maxExtendedSkills: 4,
  },
};

function loadConfig(root = ROOT) {
  const file = path.join(root, 'config', 'context-quality-v1.json');
  if (!fs.existsSync(file)) return DEFAULTS;
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return {
      ...DEFAULTS,
      ...parsed,
      thresholds: { ...DEFAULTS.thresholds, ...(parsed.thresholds || {}) },
      optimization: { ...DEFAULTS.optimization, ...(parsed.optimization || {}) },
    };
  } catch (_error) {
    return DEFAULTS;
  }
}

function evaluate(metrics, config = DEFAULTS) {
  const t = config.thresholds;
  // A budget that was never measured is not a budget that was respected. These
  // two used `|| 0`, so absent size metrics read as 0 utilization and both budget
  // checks reported PASS — evaluate() then returned HEALTHY for a run whose
  // budget it had no data for. Only redundancy keeps the 0 default, where a low
  // number really is the good direction and context-metrics.js always reports it.
  const rawUtilization = metrics?.size?.utilization;
  const utilization = Number(rawUtilization);
  const budgetMeasured =
    rawUtilization !== undefined && rawUtilization !== null && Number.isFinite(utilization);
  const budget = (id, limit) => ({
    id,
    value: budgetMeasured ? utilization : null,
    measured: budgetMeasured,
    threshold: limit,
    status: !budgetMeasured ? 'UNKNOWN' : utilization <= limit ? 'PASS' : 'FAIL',
  });
  const checks = [
    {
      id: 'task-term-coverage',
      value: Number(metrics?.coverage?.taskTermCoverage || 0),
      threshold: t.minTaskTermCoverage,
      pass: (v) => v >= t.minTaskTermCoverage,
    },
    {
      id: 'signal-coverage',
      value: Number(metrics?.coverage?.signalCoverage ?? 1),
      threshold: t.minSignalCoverage,
      pass: (v) => v >= t.minSignalCoverage,
    },
    {
      id: 'relevance',
      value: Number(metrics?.relevance?.score || 0),
      threshold: t.minRelevance,
      pass: (v) => v >= t.minRelevance,
    },
    {
      id: 'redundancy',
      value: Number(metrics?.redundancy?.score || 0),
      threshold: t.maxRedundancy,
      pass: (v) => v <= t.maxRedundancy,
    },
    budget('preferred-budget', t.maxPreferredUtilization),
    budget('hard-budget', t.maxHardUtilization),
  ].map((x) => (x.status ? x : { ...x, status: x.pass(x.value) ? 'PASS' : 'FAIL' }));
  const failed = checks.filter((x) => x.status === 'FAIL');
  const unmeasured = checks.filter((x) => x.status === 'UNKNOWN');
  return {
    schemaVersion: 1,
    status: failed.length || unmeasured.length ? 'DEGRADED' : 'HEALTHY',
    checks,
    failed: failed.map((x) => x.id),
    unmeasured: unmeasured.map((x) => x.id),
  };
}

function compare(current, previous, config = DEFAULTS) {
  const delta = Number(config.thresholds.degradationDelta || 0.15);
  if (!previous) return { schemaVersion: 1, comparable: false, degraded: false, changes: [] };
  const pairs = [
    [
      'taskTermCoverage',
      previous.coverage?.taskTermCoverage,
      current.coverage?.taskTermCoverage,
      'higher-is-better',
    ],
    [
      'signalCoverage',
      previous.coverage?.signalCoverage,
      current.coverage?.signalCoverage,
      'higher-is-better',
    ],
    ['relevance', previous.relevance?.score, current.relevance?.score, 'higher-is-better'],
    ['redundancy', previous.redundancy?.score, current.redundancy?.score, 'lower-is-better'],
    ['budgetUtilization', previous.size?.utilization, current.size?.utilization, 'lower-is-better'],
  ];
  const changes = pairs
    .map(([id, a, b, direction]) => ({
      id,
      previous: Number(a ?? 0),
      current: Number(b ?? 0),
      delta: Number((Number(b ?? 0) - Number(a ?? 0)).toFixed(4)),
      direction,
    }))
    .filter((x) => Number.isFinite(x.previous) && Number.isFinite(x.current));
  const degraded = changes.some((x) =>
    x.direction === 'higher-is-better' ? x.delta <= -delta : x.delta >= delta,
  );
  return { schemaVersion: 1, comparable: true, degraded, changes };
}

function optimize(include, metrics, config = DEFAULTS) {
  const out = {};
  for (const [type, refs] of Object.entries(include || {}))
    out[type] = Array.isArray(refs) ? [...refs] : refs;
  const actions = [];
  // Over the SOFT budget: deterministic trim before advice. EVAL-17
  // (GAP-20261127-001) measured 19228 > preferred 18000 retained untouched
  // with taskTermCoverage 0 — within-hard is not a licence to ship an
  // over-soft include. Layers are trimmed least-load-bearing first
  // (skills beyond the preserved core, then standards, then rules);
  // personas and policies are behavioral guarantees and are never trimmed.
  const size = metrics?.size || {};
  const soft = Number(size.preferredTokens || 0);
  const estimated = Number(size.estimatedTokens || 0);
  const selectedItems = Number(size.selectedItems || 0);
  if (soft > 0 && estimated > soft && selectedItems > 0) {
    const perItem = estimated / selectedItems;
    let toRemove = Math.ceil((estimated - soft) / perItem);
    const removedFrom = {};
    for (const type of ['skills', 'standards', 'rules']) {
      if (toRemove <= 0) break;
      const refs = out[type];
      if (!Array.isArray(refs)) continue;
      const keepCount = type === 'skills' ? Math.min(4, refs.length) : 0;
      const removable = refs.length - keepCount;
      if (removable <= 0) continue;
      const cut = Math.min(removable, toRemove);
      refs.length = refs.length - cut;
      toRemove -= cut;
      removedFrom[type] = cut;
    }
    const removed = Object.values(removedFrom).reduce((n, x) => n + x, 0);
    if (removed > 0) {
      actions.push({ id: 'trim-to-soft-budget', removed, removedFrom });
    }
  }
  const util = Number(metrics?.size?.utilization || 0);
  if (util > 1) {
    if (Array.isArray(out.skills)) {
      const original = out.skills.length;
      const keep = Math.max(0, Math.min(config.optimization.maxExtendedSkills, original));
      if (keep < original) {
        out.skills = out.skills.slice(0, keep);
        actions.push({ id: 'trim-skills-over-hard-budget', removed: original - keep });
      }
    }
  }
  if (Number(metrics?.redundancy?.score || 0) > config.thresholds.maxRedundancy) {
    actions.push({ id: 'reduce-redundancy', mode: 'prefer-single-source-of-truth' });
  }
  if (Number(metrics?.relevance?.score || 0) < config.thresholds.minRelevance) {
    actions.push({ id: 'increase-relevance', mode: 'retain-task-matched-context' });
  }
  if (Number(metrics?.coverage?.signalCoverage ?? 1) < config.thresholds.minSignalCoverage) {
    actions.push({
      id: 'increase-signal-coverage',
      mode: 'retain-domain-and-task-signal-context',
    });
  }
  return { schemaVersion: 1, changed: actions.some((x) => x.removed), actions, include: out };
}

module.exports = { DEFAULTS, loadConfig, evaluate, compare, optimize, qualityGates: evaluate };

if (require.main === module) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const metricsFile = args.find((x) => x.startsWith('--metrics='));
  if (!metricsFile) {
    console.error('Usage: node scripts/context-quality.js --metrics=<json-file> [--json]');
    process.exit(1);
  }
  const metrics = JSON.parse(fs.readFileSync(metricsFile.slice(10), 'utf8'));
  const result = evaluate(metrics, loadConfig(ROOT));
  if (json) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`Context quality: ${result.status}`);
    for (const check of result.checks) console.log(`- ${check.id}: ${check.status}`);
  }
}
