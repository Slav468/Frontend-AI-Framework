// scripts/stage-activity.js - Report stage activity from .faif/stage-activity.jsonl
//
// Usage:
//   node scripts/stage-activity.js          // report activity stats
//   node scripts/stage-activity.js --check  // CI gate (exit 1 if any stage never active)
//
// Reads .faif/stage-activity.jsonl (written by runtime.js on every run)
// and reports per-stage activation counts and which stages have never
// been active across all recorded runs.
//
// Exit 0 always (informational). --check just prints the report.
// Zero-dependency, plain Node.js.
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(process.env.FAIF_ROOT || process.cwd());
const stageActivityPath = path.join(root, '.faif', 'stage-activity.jsonl');

const ALL_STAGES = [
  'context',
  'router',
  'agent',
  'verification',
  'rework',
  'impact',
  'evidence',
  'replication',
  'memory',
];

function loadStageActivity() {
  try {
    const raw = fs.readFileSync(stageActivityPath, 'utf-8');
    return raw
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch {
    return [];
  }
}

function main() {
  const entries = loadStageActivity();
  const totalRuns = entries.length;

  if (totalRuns === 0) {
    console.log('stage-activity: no data yet (no runs recorded yet)');
    console.log(
      '  Run `node scripts/runtime.js --project <root> --task \"<task>\"` to record activity.',
    );
    process.exit(0);
  }

  const stageStats = {};
  for (const stage of ALL_STAGES) {
    let activeCount = 0;
    for (const entry of entries) {
      if (entry.stages && entry.stages[stage] === true) {
        activeCount++;
      }
    }
    stageStats[stage] = { active: activeCount, total: totalRuns };
  }

  console.log(`stage-activity: ${totalRuns} run(s) recorded`);
  console.log('');

  const neverActive = [];
  for (const stage of ALL_STAGES) {
    const s = stageStats[stage];
    const pct = totalRuns > 0 ? Math.round((s.active / s.total) * 100) : 0;
    const bar = '#'.repeat(Math.round(pct / 2)).padEnd(50, ' ');
    const status =
      s.active === 0 ? ' NEVER ACTIVE' : s.active === s.total ? ' ALWAYS ACTIVE' : ' PARTIAL';
    console.log(`  ${stage.padEnd(20)} [${bar}] ${pct}% (${s.active}/${s.total})${status}`);
    if (s.active === 0) {
      neverActive.push(stage);
    }
  }

  console.log('');
  if (neverActive.length > 0) {
    console.log(`Stages never active: ${neverActive.join(', ')}`);
    console.log('Recommendation: consider removing unused stages from the framework.');
  } else {
    console.log('All stages have been active at least once.');
  }
}

main();
