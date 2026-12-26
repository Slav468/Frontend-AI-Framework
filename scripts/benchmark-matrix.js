#!/usr/bin/env node
// benchmark-matrix.js — repeated baseline-vs-FAIF benchmark orchestration.
// It delegates actual coding to explicitly supplied agent commands; it never fabricates results.
//
// Agent-command profile resolution (--agents or, when omitted, first existing):
//   1. benchmarks/agents.json        host-specific real commands (gitignored)
//   2. benchmarks/agents.stub.json   committed dry-run plumbing profile
//   3. benchmarks/agents.example.json placeholder template — keeps failing the
//      preflight so a template is never mistaken for a configured benchmark
const fs = require('fs');
const { arg } = require('./cli');
const crypto = require('crypto');
const path = require('path');
const { spawnSync } = require('child_process');
const { tokenize, resolveSpawn } = require('./secure-command');
const ROOT = path.resolve(__dirname, '..');
// The agent-side auth/quota rejections that mean "no model call happened":
// a run rejected this way measures nothing and must not be counted as a pair.
const QUOTA_REJECT_RE =
  /Insufficient balance|no resource package|Please recharge|Daily free limit|Unauthorized|rate limit/i;
const RUNTIME_CONFIG = load(path.join(ROOT, 'config/runtime-v2.json'));
function flag(name) {
  return process.argv.includes(name);
}
function load(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function fingerprint(dir) {
  const hash = crypto.createHash('sha256');
  function walk(current) {
    for (const name of fs.readdirSync(current).sort()) {
      if (name === '.faif' || name === 'node_modules' || name === '.git') continue;
      const full = path.join(current, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) walk(full);
      else {
        hash.update(path.relative(dir, full));
        hash.update(fs.readFileSync(full));
      }
    }
  }
  walk(dir);
  return hash.digest('hex');
}
function runtimeEvidence(project) {
  const stateFile = path.join(project, RUNTIME_CONFIG.stateFile);
  const eventsFile = path.join(project, RUNTIME_CONFIG.eventsFile);
  let state = null;
  let events = [];
  // "There is no state file" and "the state file exists but cannot be parsed" are
  // different facts about a run. Swallowing both made a crash-truncated state
  // report exactly what a never-run baseline reports — runId null, zero events —
  // so a broken FAIF arm was indistinguishable from a baseline arm, which is the
  // one comparison the matrix exists to make.
  const unreadable = [];
  try {
    if (fs.existsSync(stateFile)) state = load(stateFile);
  } catch (err) {
    unreadable.push(`state: ${err.message}`);
  }
  try {
    if (fs.existsSync(eventsFile))
      events = fs
        .readFileSync(eventsFile, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((x) => JSON.parse(x));
  } catch (err) {
    unreadable.push(`events: ${err.message}`);
  }
  const runId = state?.runId || null;
  const correlated = runId ? events.filter((e) => e.runId === runId) : [];
  return {
    runId,
    stateSchemaVersion: state?.schemaVersion ?? null,
    eventCount: correlated.length,
    hasStart: correlated.some((e) => e.type === 'runtime.start'),
    hasRouted: correlated.some((e) => e.type === 'runtime.routed'),
    hasComplete: correlated.some((e) => e.type === 'runtime.complete'),
    hasFailed: correlated.some((e) => e.type === 'runtime.failed'),
    unreadable,
  };
}
function median(xs) {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : Number(((v[m - 1] + v[m]) / 2).toFixed(2));
}

// Wilson score interval for a pass rate. A rate without an interval invites
// exactly the misreading this benchmark refuses: "5 of 6" reads as a winner
// when its 95% interval still covers half the board.
function wilson(passed, total, z = 1.96) {
  if (!total) return null;
  const p = passed / total;
  const denom = 1 + (z * z) / total;
  const center = p + (z * z) / (2 * total);
  const half = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total);
  return {
    low: Number(Math.max(0, (center - half) / denom).toFixed(3)),
    high: Number(Math.min(1, (center + half) / denom).toFixed(3)),
  };
}

// Below this many comparable pairs the summary refuses to hint at a direction.
// Twelve tasks at the pilot's N=1 give 12 pairs — enough to prove plumbing,
// not enough to compare workflows.
const MIN_PAIRS_FOR_VERDICT = 30;

// ── Mode-neutral workspace metrics ────────────────────────────────────────
// A baseline run produces no FAIF state, so comparing the two variants requires
// measurements that come from the workspace itself rather than from the runtime.
// These are identical for both variants and are therefore the fair comparison
// surface; the FAIF-state metrics below stay as FAIF-only detail.
function git(dir, args) {
  const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  return r.status === 0 ? r.stdout || '' : '';
}
function workspaceMetrics(dir) {
  const changed = new Set();
  let added = 0;
  let removed = 0;
  const numstat = git(dir, ['diff', '--numstat', 'HEAD']);
  for (const line of numstat.split('\n').filter(Boolean)) {
    const [a, r, file] = line.split('\t');
    if (!file) continue;
    changed.add(file);
    added += Number(a) || 0;
    removed += Number(r) || 0;
  }
  // untracked files count as changed, with their whole content counted as added
  for (const line of git(dir, ['ls-files', '--others', '--exclude-standard'])
    .split('\n')
    .filter(Boolean)) {
    if (line.startsWith('.faif/') || line.startsWith('.cline/') || line.startsWith('node_modules/'))
      continue;
    changed.add(line);
    try {
      added += fs.readFileSync(path.join(dir, line), 'utf8').split('\n').length;
    } catch {}
  }
  return {
    changedFiles: changed.size,
    linesAdded: added,
    linesRemoved: removed,
    changedFileList: [...changed].sort(),
  };
}
function ensureRepo(dir) {
  if (fs.existsSync(path.join(dir, '.git'))) return;
  const opts = ['-c', 'user.email=benchmark@faif.invalid', '-c', 'user.name=FAIF Benchmark'];
  spawnSync('git', ['init', '-q'], { cwd: dir, encoding: 'utf8' });
  spawnSync('git', ['add', '-A'], { cwd: dir, encoding: 'utf8' });
  spawnSync('git', [...opts, 'commit', '-qm', 'benchmark fixture: initial state'], {
    cwd: dir,
    encoding: 'utf8',
  });
}
// The gate is the fixture's own verification, run byte-identically for both
// variants after the agent finishes. Its exit code is the completion signal.
function runGate(dir, verifyCommand) {
  if (!verifyCommand) return { status: 'NO_GATE', reason: 'task declares no verify command' };
  const r = run(verifyCommand, dir);
  return {
    command: verifyCommand,
    exitCode: r.exitCode,
    passed: r.exitCode === 0,
    stdoutTail: (r.stdout || '').trim().split('\n').slice(-6),
  };
}
// Placeholders available to an agent profile: the task text, the task id, the run
// directory, the runtime state path, and {root} — this repository. A profile must
// use {root} for any repo-relative script, because the command is executed with the
// *run directory* as its working directory, so a bare relative path would not resolve.
// {taskId} exists because the task text is natural language and deliberately carries
// no id: a stub agent has no other way to know which task it was handed.
//
// {root} and {project} are emitted with forward slashes. On Windows an absolute
// path contains backslashes, which are invalid escape characters inside a JSON
// string — an agent profile that embeds either one in a JSON argv array would
// fail to parse. Node and git both accept forward slashes, so the substitution
// stays portable. The recorded run directory is untouched: only the rendered
// command is normalised.
function render(cmd, task, project, result, taskId) {
  const posix = (p) => String(p).replace(/\\/g, '/');
  return cmd
    .replaceAll('{task}', task)
    .replaceAll('{project}', posix(project))
    .replaceAll('{result}', result)
    .replaceAll('{root}', posix(ROOT))
    .replaceAll('{taskId}', taskId || '');
}
function run(cmd, cwd) {
  const s = Date.now();
  const [file, ...args] = tokenize(cmd);
  // resolveSpawn owns executable resolution: on Windows it turns a bare program
  // name into the shim the OS can actually start. The harness used to carry its own
  // PATH lookup for this, which is exactly the duplication that let the runtime and
  // the benchmark disagree about the same command.
  const target = resolveSpawn(file, args);
  const r = spawnSync(target.file, target.args, {
    cwd,
    encoding: 'utf8',
    timeout: 30 * 60 * 1000,
    maxBuffer: 16 * 1024 * 1024,
  });
  return {
    exitCode: r.status,
    durationMs: Date.now() - s,
    stdout: (r.stdout || '').slice(-6000),
    stderr: (r.stderr || '').slice(-6000),
  };
}
function metrics(resultPath) {
  if (!fs.existsSync(resultPath)) return null;
  try {
    const s = load(resultPath);
    const a = s.attempts?.at(-1) || {};
    const contextMetrics = s.context?.metrics || s.contextMetrics || null;
    return {
      status: s.status || 'UNKNOWN',
      implementation: s.implementation?.status || 'UNKNOWN',
      verification: a.verification?.status || 'UNKNOWN',
      selfReview: a.selfReview?.status || 'UNKNOWN',
      attempts: s.attempts?.length || 0,
      changedFiles: s.impact?.changedFiles?.length || 0,
      contextTokens: s.route?.budget?.estimatedTokens ?? s.context?.budget?.estimatedTokens ?? null,
      contextEfficiency: contextMetrics?.quality?.contextEfficiency ?? null,
      contextCoverage: contextMetrics?.coverage?.signalCoverage ?? null,
      decisionTraceSchema:
        s.decisionTrace?.schemaVersion ?? s.route?.decisionTrace?.schemaVersion ?? null,
      verificationMetrics: s.verificationMetrics || a.verificationMetrics || null,
    };
  } catch {
    return null;
  }
}
// Agent-command profile resolution. benchmarks/agents.json carries real,
// host-specific commands and is gitignored on purpose; agents.stub.json is the
// committed dry-run plumbing profile (never reportable) and agents.example.json
// is only a placeholder template. Reading the example unconditionally made a
// bare `benchmark:matrix:check` fail in every fresh checkout — an explicit
// --agents wins, then the host profile if one exists, then the stub.
function resolveAgentsProfile(explicit) {
  const candidates = explicit
    ? [explicit]
    : ['benchmarks/agents.json', 'benchmarks/agents.stub.json', 'benchmarks/agents.example.json'];
  for (const rel of candidates) {
    if (!fs.existsSync(path.resolve(ROOT, rel))) continue;
    const source = explicit
      ? 'explicit'
      : rel.endsWith('agents.stub.json')
        ? 'stub'
        : rel.endsWith('agents.example.json')
          ? 'example'
          : 'host';
    return { rel, path: path.resolve(ROOT, rel), source };
  }
  throw new Error(
    `No agents profile found (looked for: ${candidates.join(', ')}). ` +
      'Copy benchmarks/agents.example.json to benchmarks/agents.json and fill in real agent commands.',
  );
}
function main() {
  const manifest = load(
    path.resolve(ROOT, arg(process.argv, '--manifest', 'benchmarks/tasks.json')),
  );
  const profile = resolveAgentsProfile(arg(process.argv, '--agents', null));
  const profiles = load(profile.path);
  const reps = Number(arg(process.argv, '--repetitions', profiles.repetitions || 3));
  if (!Number.isInteger(reps) || reps < 1)
    throw new Error('--repetitions must be a positive integer');
  const checkOnly = flag('--check');
  const missing = [];
  for (const variant of ['baseline', 'faif']) {
    const command = profiles.agents?.[variant]?.command;
    if (!command || command.startsWith('YOUR_'))
      missing.push(`${variant}: command is not configured`);
    else
      for (const placeholder of ['{task}', '{project}'])
        if (!command.includes(placeholder))
          missing.push(`${variant}: command must include ${placeholder}`);
  }
  // {task} is substituted into a shell command textually and tokenised by
  // secure-command.js. A quote character inside the task text ends the quoted
  // argument early — the run dies with UNSAFE_COMMAND_SYNTAX or, worse, the
  // text crosses into the next flag. Task texts stay quote-free; the preflight
  // makes that contract explicit instead of leaving it as folklore.
  for (const task of manifest.tasks || []) {
    if (/["']/.test(task.task || ''))
      missing.push(
        `${task.id}: task text contains a quote character — rephrase it, the text is substituted into a shell command`,
      );
  }
  if (checkOnly) {
    if (missing.length) {
      console.error(
        `Benchmark matrix preflight failed (${profile.rel})\n- ${missing.join('\n- ')}`,
      );
      process.exit(2);
    }
    console.log(
      `Benchmark matrix preflight OK (${profile.rel}): ${reps} repetitions, ${
        manifest.tasks?.length || 0
      } tasks, baseline + FAIF commands configured.`,
    );
    if (profile.source === 'stub')
      console.log(
        'Note: stub dry-run profile — benchmarks/agents.json is not configured. Copy benchmarks/agents.example.json and fill in real agent commands for a reportable benchmark.',
      );
    return;
  }
  const execute = flag('--execute');
  const out = path.resolve(
    ROOT,
    arg(
      process.argv,
      '--output',
      `.faif/benchmarks/matrix-${new Date().toISOString().replace(/[:.]/g, '-')}`,
    ),
  );
  fs.mkdirSync(out, { recursive: true });
  const report = {
    schemaVersion: 2,
    mode: execute ? 'execute' : 'plan',
    repetitions: reps,
    startedAt: new Date().toISOString(),
    runtimeStateFile: RUNTIME_CONFIG.stateFile,
    agentsProfile: { path: profile.rel, source: profile.source },
    runs: [],
  };
  if (execute && profile.source === 'stub')
    console.warn(
      'WARNING: executing with the stub dry-run profile — results are plumbing evidence, not reportable benchmark numbers.',
    );
  for (const task of manifest.tasks || [])
    for (let rep = 1; rep <= reps; rep++)
      for (const variant of ['baseline', 'faif']) {
        const command = profiles.agents?.[variant]?.command;
        const dir = path.join(out, `${task.id}-${variant}-r${rep}`);
        fs.rmSync(dir, { recursive: true, force: true });
        fs.mkdirSync(dir, { recursive: true });
        const source = path.resolve(ROOT, task.project);
        if (!fs.existsSync(source)) throw new Error(`Benchmark project not found: ${task.project}`);
        fs.cpSync(source, dir, { recursive: true });
        ensureRepo(dir);
        const result = path.join(dir, RUNTIME_CONFIG.stateFile);
        const row = {
          taskId: task.id,
          variant,
          rep,
          project: dir,
          sourceProject: task.project,
          sourceFingerprint: fingerprint(source),
        };
        if (!execute || !command || command.startsWith('YOUR_')) {
          row.status = 'NOT_RUN';
          row.reason = !execute ? 'plan-only' : 'agent-command-not-configured';
          report.runs.push(row);
          continue;
        }
        const r = run(render(command, task.task, dir, result, task.id), dir);
        row.status = r.exitCode === 0 ? 'COMMAND_PASS' : 'COMMAND_FAIL';
        row.commandResult = r;
        row.metrics = metrics(result);
        row.runtimeEvidence = runtimeEvidence(dir);
        // Mode-neutral measurements, taken after the agent finished and identical for both variants.
        row.workspace = workspaceMetrics(dir);
        row.gate = runGate(dir, task.verify);
        row.agentDurationMs = r.durationMs;
        // A run whose agent never actually executed is not a measurement of either
        // workflow. Found the hard way in the 2026-12-26 run: the team-plan quota ran
        // out mid-matrix, every later agent call was rejected ("Insufficient balance
        // or no resource package"), gates still produced verdicts, and 30 rejected
        // runs silently counted as 0/5 passes — poisoning the aggregate in both arms.
        // Baseline: the quota/auth rejection shows in the captured stderr. FAIF: the
        // lifecycle record shows implementation FAIL with zero attempts — the runtime
        // marked the step failed without a single agent attempt behind it.
        row.agentNeverRan =
          QUOTA_REJECT_RE.test(r.stderr || '') ||
          (row.metrics &&
            row.metrics.status === 'FAIL' &&
            row.metrics.implementation === 'FAIL' &&
            row.metrics.attempts === 0);
        report.runs.push(row);
      }
  // Comparable = both variants produced an actual gate verdict. A baseline run has
  // no FAIF state, so the gate and the workspace diff — not the runtime metrics —
  // are the only surface on which the two workflows can honestly be compared.
  // `passed !== undefined` is the test for a verdict that really ran: a task with no
  // `verify` command yields a NO_GATE placeholder, and counting that as a comparison
  // would report a pass rate for a task nobody measured. A run whose agent never
  // ran (quota/auth rejection) also produces a gate verdict — an equally dishonest
  // comparison, so it is excluded the same way.
  const measured = (row) => row && row.gate && row.gate.passed !== undefined && !row.agentNeverRan;
  const comparable = [];
  for (const task of manifest.tasks || [])
    for (let rep = 1; rep <= reps; rep++) {
      const b = report.runs.find(
        (x) => x.taskId === task.id && x.rep === rep && x.variant === 'baseline',
      );
      const f = report.runs.find(
        (x) => x.taskId === task.id && x.rep === rep && x.variant === 'faif',
      );
      if (measured(b) && measured(f)) comparable.push({ taskId: task.id, rep, b, f });
    }
  const summarize = (v) => {
    const rows = comparable.map((x) => x[v]);
    const ws = rows.map((x) => x.workspace || {});
    const fm = rows.map((x) => x.metrics).filter(Boolean);
    return {
      runs: rows.length,
      gatePassRate: rows.length
        ? Number((rows.filter((x) => x.gate.passed).length / rows.length).toFixed(3))
        : null,
      agentExitPassRate: rows.length
        ? Number((rows.filter((x) => x.status === 'COMMAND_PASS').length / rows.length).toFixed(3))
        : null,
      medianChangedFiles: median(ws.map((x) => x.changedFiles)),
      medianLinesAdded: median(ws.map((x) => x.linesAdded)),
      medianLinesRemoved: median(ws.map((x) => x.linesRemoved)),
      medianAgentDurationMs: median(rows.map((x) => x.agentDurationMs)),
      // FAIF-only detail: available for the FAIF variant, structurally absent for baseline.
      faifVerificationPassRate: fm.length
        ? Number((fm.filter((x) => x.verification === 'PASS').length / fm.length).toFixed(3))
        : null,
      faifReworkRate: fm.length
        ? Number((fm.filter((x) => x.attempts > 1).length / fm.length).toFixed(3))
        : null,
      faifMedianAttempts: median(fm.map((x) => x.attempts)),
    };
  };
  report.summary = {
    totalRuns: report.runs.length,
    comparablePairs: comparable.length,
    agentNeverRan: report.runs.filter((x) => x.agentNeverRan).length,
    baseline: summarize('b'),
    faif: summarize('f'),
  };
  // Per-task counts over all repetitions, so a reviewer sees which tasks drive
  // the aggregate instead of a single blended rate.
  report.summary.perTask = {};
  for (const task of manifest.tasks || []) {
    const pairs = comparable.filter((x) => x.taskId === task.id);
    report.summary.perTask[task.id] = {
      pairs: pairs.length,
      baselinePassed: pairs.filter((x) => x.b.gate.passed).length,
      faifPassed: pairs.filter((x) => x.f.gate.passed).length,
    };
  }
  // A verdict is a claim about a direction; below MIN_PAIRS_FOR_VERDICT the data
  // cannot carry one, so the report says so instead of letting a 0.83 vs 0.75
  // pair of rates read as a winner.
  const bPass = comparable.filter((x) => x.b.gate.passed).length;
  const fPass = comparable.filter((x) => x.f.gate.passed).length;
  report.summary.verdict = {
    status: comparable.length < MIN_PAIRS_FOR_VERDICT ? 'INSUFFICIENT_DATA' : 'MEASURED',
    minPairsRecommended: MIN_PAIRS_FOR_VERDICT,
    baselineGateRate95: wilson(bPass, comparable.length),
    faifGateRate95: wilson(fPass, comparable.length),
    note:
      comparable.length < MIN_PAIRS_FOR_VERDICT
        ? `${comparable.length} comparable pair(s) — below the recommended ${MIN_PAIRS_FOR_VERDICT}. No direction is claimed; run more repetitions before comparing the variants.`
        : `${comparable.length} comparable pair(s).`,
  };
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(out, 'matrix-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(
    `FAIF benchmark matrix ${report.mode}: ${report.runs.length} runs, ${comparable.length} comparable pairs`,
  );
  console.log(`Report: ${path.relative(ROOT, path.join(out, 'matrix-report.json'))}`);
}
if (require.main === module) main();
module.exports = { matrix: main };
