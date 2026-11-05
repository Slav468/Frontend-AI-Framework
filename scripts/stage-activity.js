// scripts/stage-activity.js - Report stage activity from stage-activity.jsonl
//
// Usage:
//   node scripts/stage-activity.js                            // report for the current project
//   node scripts/stage-activity.js --from a.jsonl --from b.jsonl  // merge several exports
//   node scripts/stage-activity.js --include-fixtures         // also count fixture/test runs
//   node scripts/stage-activity.js --json                     // machine-readable output
//
// Without --from the file .faif/stage-activity.jsonl of the current project
// (FAIF_ROOT or cwd) is read. Records from all given files are merged; duplicates
// by runId are dropped. Malformed JSONL lines are skipped and counted.
//
// Exit 0 always (informational).
// Zero-dependency, plain Node.js.
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(process.env.FAIF_ROOT || process.cwd());
const defaultPath = path.join(root, '.faif', 'stage-activity.jsonl');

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

const REQUIRED_RUNS = 30;
const REQUIRED_PROJECTS = 3;

function printUsage() {
  console.log(
    'Usage: node scripts/stage-activity.js [--from <path>]... [--include-fixtures] [--json]',
  );
}

function parseArgs(argv) {
  const from = [];
  let includeFixtures = false;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--from') {
      const value = argv[++i];
      if (value !== undefined) from.push(value);
    } else if (a.startsWith('--from=')) {
      from.push(a.slice(7));
    } else if (a === '--include-fixtures') {
      includeFixtures = true;
    } else if (a === '--json') {
      json = true;
    } else if (a === '--check') {
      // compatibility flag: the report is always informational, exit 0
    } else if (a === '--help' || a === '-h') {
      printUsage();
      process.exit(0);
    }
  }
  return { from, includeFixtures, json };
}

function loadJsonl(file) {
  const records = [];
  let skipped = 0;
  try {
    const raw = fs.readFileSync(file, 'utf-8');
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue;
      try {
        records.push(JSON.parse(line));
      } catch {
        skipped++;
      }
    }
  } catch {
    // file absent — nothing to record
  }
  return { records, skipped };
}

// Old records (schemaVersion 1) have no project/kind: they sort as 'unknown'.
function kindOf(entry) {
  const k = entry && typeof entry === 'object' ? entry.kind : undefined;
  return k === 'real' || k === 'fixture' || k === 'test' ? k : 'unknown';
}

function projectId(entry) {
  return entry && entry.project && entry.project.id ? String(entry.project.id) : null;
}

function lastActiveTs(entries, stage) {
  let latest = null;
  for (const entry of entries) {
    if (!entry || !entry.stages || entry.stages[stage] !== true) continue;
    const ts = entry.ts;
    if (typeof ts === 'string' && (latest === null || ts > latest)) latest = ts;
  }
  return latest;
}

function periodBounds(records) {
  let minTs = null;
  let maxTs = null;
  for (const entry of records) {
    const ts = entry && entry.ts;
    if (typeof ts !== 'string') continue;
    if (minTs === null || ts < minTs) minTs = ts;
    if (maxTs === null || ts > maxTs) maxTs = ts;
  }
  return { from: minTs, to: maxTs };
}

function main() {
  const { from, includeFixtures, json } = parseArgs(process.argv.slice(2));
  const files = from.length > 0 ? from : [defaultPath];

  let allRecords = [];
  let skipped = 0;
  for (const file of files) {
    const loaded = loadJsonl(file);
    allRecords = allRecords.concat(loaded.records);
    skipped += loaded.skipped;
  }

  // Duplicates by runId are dropped (first occurrence wins).
  const records = [];
  const byRunId = new Map();
  for (const entry of allRecords) {
    const id = entry && entry.runId;
    if (typeof id === 'string' && byRunId.has(id)) continue;
    if (typeof id === 'string') byRunId.set(id, entry);
    records.push(entry);
  }

  const considered = includeFixtures
    ? records
    : records.filter((entry) => kindOf(entry) === 'real');

  const realProjects = new Map();
  for (const entry of records) {
    if (kindOf(entry) === 'real') {
      const id = projectId(entry);
      if (id && !realProjects.has(id)) realProjects.set(id, { name: entry.project.name, id });
    }
  }

  const stageStats = [];
  for (const stage of ALL_STAGES) {
    let active = 0;
    for (const entry of considered) {
      if (entry && entry.stages && entry.stages[stage] === true) active++;
    }
    const runs = considered.length;
    const pct = runs > 0 ? Math.round((active / runs) * 100) : 0;
    const bar = '#'.repeat(Math.round(pct / 2)).padEnd(50, ' ');
    let verdict = null;
    if (active === 0) {
      verdict =
        runs >= REQUIRED_RUNS && realProjects.size >= REQUIRED_PROJECTS
          ? 'candidate for removal review'
          : `insufficient data (runs ${runs}/${REQUIRED_RUNS}, projects ${realProjects.size}/${REQUIRED_PROJECTS})`;
    }
    stageStats.push({
      stage,
      active,
      total: runs,
      pct,
      bar,
      lastActive: lastActiveTs(considered, stage),
      verdict,
    });
  }

  const counts = { real: 0, fixture: 0, test: 0, unknown: 0 };
  for (const entry of records) counts[kindOf(entry)]++;
  const period = periodBounds(records);
  const totalRuns = records.length;

  if (json) {
    const out = {
      files,
      runs: totalRuns,
      skippedLines: skipped,
      records: counts,
      projects: { real: realProjects.size, list: Array.from(realProjects.values()) },
      period,
      includeFixtures,
      stages: stageStats.map((s) => ({
        name: s.stage,
        runs: s.total,
        active: s.active,
        activePct: s.pct,
        lastActive: s.lastActive,
        projects: realProjects.size,
        verdict: s.verdict,
      })),
      neverActive: stageStats.filter((s) => s.active === 0).map((s) => s.stage),
    };
    console.log(JSON.stringify(out, null, 2));
    process.exit(0);
  }

  if (totalRuns === 0) {
    console.log('stage-activity: no data yet (no runs recorded yet)');
    console.log(
      '  Run `node scripts/runtime.js --project <root> --task \\"<task>\\"` to record activity.',
    );
    process.exit(0);
  }

  console.log(`stage-activity: ${totalRuns} run(s) recorded from ${files.length} file(s)`);
  console.log(
    `records: ${counts.real} real, ${counts.fixture} fixture, ${counts.test} test, ${counts.unknown} unknown;` +
      ` real projects: ${realProjects.size}; skipped lines: ${skipped}`,
  );
  console.log(`period: ${period.from || '—'} → ${period.to || '—'}`);
  console.log('');

  for (const s of stageStats) {
    const line =
      `  ${s.stage.padEnd(20)} [${s.bar}] ${String(s.pct).padStart(3)}% (` +
      `${String(s.active).padStart(String(s.total).length)}/${s.total}) last: ${s.lastActive || '—'}`;
    console.log(s.verdict ? `${line}  ${s.verdict}` : line);
  }

  console.log('');
  const candidates = stageStats.filter((s) => s.verdict === 'candidate for removal review');
  if (candidates.length > 0) {
    console.log('Removal review candidates: ' + candidates.map((s) => s.stage).join(', '));
    console.log('The verdict means the stage has never been active across enough real runs;');
    console.log('whether some code still reads the stage must be checked manually before removal.');
  } else {
    console.log('All stages have been active at least once (or data is insufficient).');
  }
}

main();
