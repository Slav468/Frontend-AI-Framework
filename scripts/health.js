// health.js — aggregate health check for the framework repo itself.
//
// Usage:
//   node scripts/health.js [--quick]
//
// Checks:
//   1. npm-scripts integrity — every "node scripts/X.js" referenced in
//      package.json exists on disk;
//   2. version drift — package.json vs MANIFEST.json vs CHANGELOG topmost
//      heading vs every version mention in the documents listed in
//      scripts/shared/version-sources.js (README.md, USAGE.md, USAGE.en.md,
//      AGENTS.md, llms.txt, llms-full.txt, context/task-state.md);
//   3. tag drift — a "vX.Y.Z" release tag pointing at HEAD must match
//      package.json (catches a manual tag that skipped release.js; skipped
//      when HEAD carries no release tag or the root is not a git repo);
//   3b. release drift — package.json must not be older than the newest
//      "vX.Y.Z" tag. A package.json overwritten by an older copy (the
//      1.3.0-instead-of-1.7.2 regression) keeps every source in agreement
//      with the wrong number, so check 2 passes; this check compares against
//      the tags instead (skipped when there are no tags);
//   4. manifest/readme sync — runs count.js --check (skipped with --quick
//      or when count.js is absent, e.g. in test fixtures);
//   5. tracked artifacts — no gitignore'd build artifacts (e.g.
//      docs/coverage-report.html) are tracked by git;
//   6. docs sync — runs docs-sync.js (skipped when the script is absent);
//   9. AGENTS.md inventory drift — layer counts AGENTS.md prints inline
//      (e.g. "skills/ ... (334)") must match MANIFEST.json; a stale number
//      there misleads every agent that reads the file as its map of the repo;
//   10. eval trend sync — docs/evals/TREND.md must equal what
//       `evals-staleness.js --trend` renders now (skipped with --quick);
//   11. docs index — a document at the root of docs/ must be linked from
//       docs/README.md or named as a historical snapshot (skipped with --quick);
//   12. LLM index counts — layer sizes quoted in llms.txt / llms-full.txt must
//       match MANIFEST.json (skipped with --quick).
//
// Exit 0 when healthy (skipped checks don't fail), 1 otherwise.
// Honors FAIF_ROOT env override so tests can point it at a fixture.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { VERSION_SOURCES, staleMentions } = require('./shared/version-sources');

const root = path.resolve(process.env.FAIF_ROOT || path.join(__dirname, '..'));
const quick = process.argv.includes('--quick');

const failures = [];
const notes = [];
const results = [];

function report(name, ok, detail) {
  results.push({ name, ok, detail });
  if (!ok) failures.push(`${name}: ${detail}`);
}

// --- 1. npm-scripts integrity -------------------------------------------
function checkScripts() {
  const pkgPath = path.join(root, 'package.json');
  if (!fs.existsSync(pkgPath)) return notes.push('package.json missing — scripts check skipped');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const missing = [];
  for (const [name, cmd] of Object.entries(pkg.scripts || {})) {
    const m = String(cmd).match(/node\s+scripts\/([\w/.-]+\.js)/);
    if (m && !fs.existsSync(path.join(root, 'scripts', m[1])))
      missing.push(`npm run ${name} -> scripts/${m[1]}`);
  }
  report(
    'npm-scripts',
    missing.length === 0,
    missing.length
      ? `missing script files: ${missing.join(', ')}`
      : 'all referenced script files exist',
  );
}

// --- 2. version drift -----------------------------------------------------
function checkVersions() {
  const pkgPath = path.join(root, 'package.json');
  if (!fs.existsSync(pkgPath)) return notes.push('no package.json — version check skipped');
  const pkgVersion = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version;
  const problems = [];

  const manifestPath = path.join(root, 'MANIFEST.json');
  if (fs.existsSync(manifestPath)) {
    const mv = JSON.parse(fs.readFileSync(manifestPath, 'utf8')).version;
    if (mv !== pkgVersion) problems.push(`MANIFEST.json (${mv}) != package.json (${pkgVersion})`);
  }

  const clPath = path.join(root, 'CHANGELOG.md');
  if (fs.existsSync(clPath)) {
    const top = fs.readFileSync(clPath, 'utf8').match(/^## (\d+\.\d+\.\d+)[^\n]*/m);
    if (top) {
      const [a, b, c] = top[1].split('.').map(Number);
      const [x, y, z] = pkgVersion.split('.').map(Number);
      const cmp = a - x || b - y || c - z;
      const unreleased = /unreleased/i.test(top[0]);
      if (unreleased && cmp <= 0)
        problems.push(
          `CHANGELOG unreleased ${top[1]} is not ahead of package.json (${pkgVersion})`,
        );
      if (!unreleased && cmp !== 0)
        problems.push(`CHANGELOG topmost released ${top[1]} != package.json (${pkgVersion})`);
    } else {
      // The changelog exists but its heading was not recognised, so nothing above
      // compared it to package.json. This path used to fall through silently and
      // the check went on to report "all version sources in sync" — a health check
      // claiming to have verified a source it never read. A heading this regex
      // misses is a problem, not a skip: "## [1.6.1]" and "## v1.6.1" both do.
      problems.push(
        `CHANGELOG.md has no parseable "## X.Y.Z" heading — its version was not checked against package.json (${pkgVersion})`,
      );
    }
  }

  for (const doc of VERSION_SOURCES) {
    const p = path.join(root, doc);
    if (!fs.existsSync(p)) continue;
    const stale = staleMentions(fs.readFileSync(p, 'utf8'), pkgVersion);
    if (stale.length) {
      const versions = [...new Set(stale.map((s) => s.version))].join(', ');
      const lines = [...new Set(stale.map((s) => s.line))].join(', ');
      problems.push(
        `${doc} mentions stale version(s): ${versions} on line(s) ${lines} (expected v${pkgVersion})`,
      );
    }
  }

  report(
    'version-drift',
    problems.length === 0,
    problems.join('; ') || 'all version sources in sync',
  );
}

// --- 3. tag drift -----------------------------------------------------------
// A "vX.Y.Z" release tag pointing exactly at HEAD must match package.json's
// version. Catches a manual `git tag vX.Y.Z` that skipped release.js (files
// still carry the old version — exactly the v1.5.1-on-1.5.0 drift this check
// was born from). Skipped when HEAD carries no release tag (the normal state
// between releases) or when git metadata is unavailable (test fixtures).
function checkTagDrift() {
  const pkgPath = path.join(root, 'package.json');
  if (!fs.existsSync(pkgPath)) return notes.push('no package.json — tag check skipped');
  const pkgVersion = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version;
  const r = spawnSync('git', ['tag', '--points-at', 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
  });
  if (r.status !== 0) return notes.push('no git metadata at HEAD — tag check skipped');
  const releaseTags = r.stdout
    .split(/\r?\n/)
    .map((t) => t.trim())
    .filter((t) => /^v\d+\.\d+\.\d+$/.test(t));
  if (!releaseTags.length)
    return notes.push('HEAD carries no vX.Y.Z release tag — tag check skipped');
  const problems = releaseTags
    .filter((t) => t.slice(1) !== pkgVersion)
    .map((t) => `${t} at HEAD != package.json (v${pkgVersion})`);
  report(
    'tag-drift',
    problems.length === 0,
    problems.join('; ') || `release tag v${pkgVersion} matches package.json`,
  );
}

// --- 3b. release drift -----------------------------------------------------
// Check 3 only fires when HEAD itself carries a release tag, which leaves the
// window between releases uncovered: a package.json replaced by an older copy
// keeps every source *in agreement* with the wrong number, so check 2 passes
// while the repository claims a version it released past long ago (1.3.0 next
// to the v1.7.2 tag). The newest tag is the floor — package.json may equal it,
// or sit below an `## X.Y.Z (unreleased)` section, but never behind it.
// Skipped when git metadata or tags are unavailable.
function checkReleaseDrift() {
  const pkgPath = path.join(root, 'package.json');
  if (!fs.existsSync(pkgPath)) return notes.push('no package.json — release drift check skipped');
  const pkgVersion = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version;
  const r = spawnSync('git', ['tag', '--list', 'v*'], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) return notes.push('no git metadata — release drift check skipped');
  const tags = r.stdout
    .split(/\r?\n/)
    .map((t) => t.trim())
    .filter((t) => /^v\d+\.\d+\.\d+$/.test(t))
    .map((t) => t.slice(1));
  if (!tags.length) return notes.push('no vX.Y.Z tags — release drift check skipped');
  const cmp = (a, b) => {
    const pa = a.split('.').map(Number);
    const pb = b.split('.').map(Number);
    return pa[0] - pb[0] || pa[1] - pb[1] || pa[2] - pb[2];
  };
  const newest = tags.sort(cmp).pop();
  const ok = cmp(pkgVersion, newest) >= 0;
  report(
    'release-drift',
    ok,
    ok
      ? `package.json (${pkgVersion}) is at or ahead of the newest release tag (v${newest})`
      : `package.json (${pkgVersion}) is behind the newest release tag (v${newest}) — an older package.json replaced the current one`,
  );
}

// --- 4. manifest/readme sync (delegates to count.js --check) --------------
function checkCounts() {
  const counter = path.join(root, 'scripts', 'count.js');
  if (!fs.existsSync(counter)) return notes.push('count.js absent — manifest sync check skipped');
  const r = spawnSync(process.execPath, [counter, '--check'], {
    cwd: root,
    encoding: 'utf8',
  });
  report(
    'manifest-sync',
    r.status === 0,
    r.status === 0
      ? 'README and MANIFEST in sync with disk'
      : (r.stdout + r.stderr).trim().split('\n').slice(-3).join(' | '),
  );
}

// --- 9. AGENTS.md inventory drift ------------------------------------------
// AGENTS.md is the file coding agents read first as their map of the repo,
// but the layer counts it prints inline (e.g. "skills/ ... (334)") were
// covered by no validator and silently lagged MANIFEST.json across releases.
// Every count AGENTS.md chooses to enumerate must match MANIFEST.json; rows
// without a number (the grouped scaffolding row) carry no claim to check.
function checkAgentsMdCounts() {
  const agentsPath = path.join(root, 'AGENTS.md');
  const manifestPath = path.join(root, 'MANIFEST.json');
  if (!fs.existsSync(agentsPath) || !fs.existsSync(manifestPath))
    return notes.push('AGENTS.md or MANIFEST.json absent — AGENTS.md counts check skipped');
  let counts;
  try {
    counts = JSON.parse(fs.readFileSync(manifestPath, 'utf8')).content || {};
  } catch {
    return notes.push('MANIFEST.json unparseable — AGENTS.md counts check skipped');
  }
  const text = fs.readFileSync(agentsPath, 'utf8');
  const problems = [];
  let checked = 0;
  for (const [layer, n] of Object.entries(counts)) {
    if (layer === 'root_files') continue;
    // Match an inventory row whose first cell is exactly `<layer>/`; a layer
    // not enumerated in AGENTS.md (or grouped without a number) is not a claim.
    const m = new RegExp(`^\\|\\s*\`${layer}/\`\\s*\\|.*?(\\d+)`, 'm').exec(text);
    if (!m) continue;
    checked += 1;
    if (Number(m[1]) !== n) problems.push(`AGENTS.md ${layer}/ (${m[1]}) != MANIFEST.json (${n})`);
  }
  if (checked === 0) return notes.push('no layer counts found in AGENTS.md — counts check skipped');
  report(
    'agents-md-counts',
    problems.length === 0,
    problems.join('; ') || `AGENTS.md counts match MANIFEST.json (${checked} layer(s))`,
  );
}

// --- 5. tracked build artifacts -------------------------------------------
function checkArtifacts() {
  const gitRoot = spawnSync('git', ['rev-parse', '--git-dir'], { cwd: root, encoding: 'utf8' });
  if (gitRoot.status !== 0) return notes.push('not a git repository — artifact check skipped');
  const tracked = spawnSync('git', ['ls-files', 'docs/coverage-report.html'], {
    cwd: root,
    encoding: 'utf8',
  });
  const hit = tracked.stdout.trim();
  report(
    'tracked-artifacts',
    !hit,
    hit ? `gitignore'd artifact is tracked: ${hit}` : 'no build artifacts tracked',
  );
}

checkScripts();
checkVersions();
checkTagDrift();
checkReleaseDrift();
if (!quick) checkCounts();
if (!quick) checkAgentsMdCounts();
checkArtifacts();
checkAlwaysOnBudget();

// --- 8. module-inventory sync -------------------------------------------
// docs/MODULE-AUDIT.md must match the actual scripts/ inventory. Checked via
// module-inventory.js --check, which reports drift without writing: the old
// before/after --sync comparison REWROTE the doc on every health run, and a
// rewritten docs/ file invalidates the MANIFEST content hash — one stale line
// count came out as two failures (module-inventory-sync, then manifest-sync
// on the next run), each pointing at a fix that re-broke the other.
function checkModuleInventorySync() {
  const checker = path.join(root, 'scripts', 'module-inventory.js');
  if (!fs.existsSync(checker)) return notes.push('module-inventory.js absent — sync check skipped');
  const check = spawnSync(process.execPath, [checker, '--check'], {
    cwd: root,
    encoding: 'utf8',
  });
  if (check.status !== 0 && !/drifted/.test((check.stderr || '') + (check.stdout || ''))) {
    // An exit that is not the drift gate itself (missing docs/ dir, crash):
    // module-inventory reports on stdout and only exits non-zero to gate, so
    // tail stdout first, stderr second — stderr alone hid the reason.
    const detail = ((check.stdout || '') + '\n' + (check.stderr || '')).trim().slice(-200);
    return notes.push(`module-inventory.js --check exited ${check.status}: ${detail}`);
  }
  const drifted = check.status !== 0;
  report(
    'module-inventory-sync',
    !drifted,
    drifted
      ? 'docs/MODULE-AUDIT.md drifted — run node scripts/module-inventory.js --sync'
      : 'docs/MODULE-AUDIT.md in sync with scripts/',
  );
}
// --- 10. eval trend sync ---------------------------------------------
// docs/evals/TREND.md is rendered by `evals-staleness.js --trend` and then
// lives as a committed file. Nothing re-rendered it, so it stopped at
// 2026-10-19 with 21 of 47 evals while every gate stayed green. Compare the
// committed table with what the generator renders now — without writing.
function checkTrendSync() {
  const generator = path.join(root, 'scripts', 'evals-staleness.js');
  const trendPath = path.join(root, 'docs', 'evals', 'TREND.md');
  if (!fs.existsSync(generator) || !fs.existsSync(trendPath))
    return notes.push('evals-staleness.js or TREND.md absent — trend sync check skipped');
  let expected;
  try {
    const gen = require(generator);
    expected = gen.renderTrend(root, gen.analyze(root)).replace(/\r\n/g, '\n') + '\n';
  } catch (e) {
    return notes.push(`trend generator failed — trend sync check skipped: ${e.message}`);
  }
  const actual = fs.readFileSync(trendPath, 'utf8').replace(/\r\n/g, '\n');
  const ok = actual === expected;
  report(
    'trend-sync',
    ok,
    ok
      ? 'docs/evals/TREND.md matches the generator'
      : 'docs/evals/TREND.md is stale — run node scripts/evals-staleness.js --trend',
  );
}

// --- 11. docs index ---------------------------------------------------
// docs/README.md sorts the folder into current guidance and historical
// snapshots and says "the name tells you which is which". A document at the
// root of docs/ that is neither linked from the index nor named as a snapshot
// is unclassifiable: a reader — or an agent — has no path to it.
const SNAPSHOT_NAME =
  /(-P\d+(\.\d+)?\.md$)|(-V2(-\d+)?\.md$)|(AUDIT)|(-REPORT\.md$)|^(IMPROVEMENT-PLAN|AUDIT-PLAN-REMAINING|markdownlint-tech-debt-task)\.md$/;
function checkDocsIndex() {
  const docsDir = path.join(root, 'docs');
  const indexPath = path.join(docsDir, 'README.md');
  if (!fs.existsSync(indexPath))
    return notes.push('docs/README.md absent — docs index check skipped');
  const index = fs.readFileSync(indexPath, 'utf8');
  const orphans = fs
    .readdirSync(docsDir)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .filter((f) => !index.includes(`(${f})`) && !SNAPSHOT_NAME.test(f));
  report(
    'docs-index',
    orphans.length === 0,
    orphans.length === 0
      ? 'every current document at the root of docs/ is linked from docs/README.md'
      : `neither linked from docs/README.md nor named as a snapshot: ${orphans.join(', ')}`,
  );
}

// --- 12. LLM index counts ---------------------------------------------
// llms.txt and llms-full.txt repeat layer sizes in parentheses
// ("[skills/README.md](…) — skills index (274)") for readers who cannot run
// `npm run manifest`. Hand-copied, they drifted to 274/25/56 against 334/35/57.
function checkLlmsCounts() {
  const manifestPath = path.join(root, 'MANIFEST.json');
  if (!fs.existsSync(manifestPath))
    return notes.push('MANIFEST.json absent — LLM index counts check skipped');
  const counts = JSON.parse(fs.readFileSync(manifestPath, 'utf8')).content || {};
  const problems = [];
  let checked = 0;
  for (const doc of ['llms.txt', 'llms-full.txt']) {
    const p = path.join(root, doc);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      // "- [<layer>/…](…) — description (N…)" — the count closes the line.
      const m = line.match(/^-\s*\[([a-z-]+)\/[^\]]*\]\([^)]*\).*\((\d+)[^)]*\)\s*\.?\s*$/);
      if (!m) continue;
      const expected = counts[m[1]];
      if (expected == null) continue;
      checked += 1;
      if (Number(m[2]) !== expected)
        problems.push(`${doc}: ${m[1]}/ (${m[2]}) != MANIFEST.json (${expected})`);
    }
  }
  if (checked === 0)
    return notes.push('no layer counts found in llms*.txt — LLM index counts check skipped');
  report(
    'llms-counts',
    problems.length === 0,
    problems.join('; ') || `llms*.txt layer counts match MANIFEST.json (${checked} claim(s))`,
  );
}
// --- 7. faif-cli routes integrity -----------------------------------------
// Every route in scripts/faif-cli.js must point to an existing script file.
// Catches stale routes like the removed `init: 'init-agent.js'`.
function checkFaifRoutes() {
  const faifCli = path.join(root, 'scripts', 'faif-cli.js');
  if (!fs.existsSync(faifCli)) return notes.push('faif-cli.js absent — routes check skipped');
  const src = fs.readFileSync(faifCli, 'utf8');
  const routes = {};
  const re = /([a-z-]+):\s*'([^']+\.js)'/g;
  let m;
  while ((m = re.exec(src)) !== null) routes[m[1]] = m[2];
  const missing = [];
  for (const [name, file] of Object.entries(routes)) {
    if (!fs.existsSync(path.join(root, 'scripts', file)))
      missing.push(`faif ${name} -> scripts/${file}`);
  }
  report(
    'faif-routes',
    missing.length === 0,
    missing.length
      ? `missing route target files: ${missing.join(', ')}`
      : 'all faif-cli route targets exist',
  );
}
// --- 6b. always-on budget ---------------------------------------------------
function checkAlwaysOnBudget() {
  const routingPath = path.join(root, 'config', 'routing-v2.json');
  if (!fs.existsSync(routingPath))
    return notes.push('routing-v2.json absent — always-on budget check skipped');
  const routing = JSON.parse(fs.readFileSync(routingPath, 'utf8'));
  const alwaysOn = routing.alwaysOn || [];
  const budget = routing.alwaysOnBudgetTokens || 8000;
  if (!Array.isArray(alwaysOn) || alwaysOn.length === 0)
    return notes.push('alwaysOn empty — always-on budget check skipped');

  let totalTokens = 0;
  let fail = false;
  const problems = [];

  for (const ref of alwaysOn) {
    const file = path.join(root, ref + '.md');
    if (!fs.existsSync(file)) {
      problems.push(`MISSING always-on file: ${ref}.md`);
      fail = true;
      continue;
    }
    const tokens = Math.ceil(fs.readFileSync(file, 'utf8').length / 4);
    totalTokens += tokens;
  }

  const ratio = totalTokens / budget;
  const flag = ratio >= 0.8 ? '  WARN' : '';
  console.log(
    `  always-on layer: ${totalTokens} tokens / ${budget} budget${flag} (${alwaysOn.length} file(s))`,
  );

  if (fail) {
    report('always-on-budget', false, problems.join('; '));
  } else if (ratio >= 0.8) {
    report(
      'always-on-budget',
      true,
      `always-on layer uses ${totalTokens} tokens (${Math.round(ratio * 100)}% of budget) — approaching limit`,
    );
  } else {
    report('always-on-budget', true, `always-on layer uses ${totalTokens} / ${budget} tokens`);
  }
}
// --- 6. docs sync (delegates to scripts/docs-sync.js) -----------------
// Keeps the documented contracts (eval catalog, Node floor, improvement
// plan sections) in sync with the code. Skipped when the script is absent
// (e.g. in test fixtures), mirroring the count.js check above.
function checkDocsSync() {
  const checker = path.join(root, 'scripts', 'docs-sync.js');
  if (!fs.existsSync(checker)) return notes.push('docs-sync.js absent — docs sync check skipped');
  const r = spawnSync(process.execPath, [checker], {
    cwd: root,
    encoding: 'utf8',
  });
  report(
    'docs-sync',
    r.status === 0,
    r.status === 0
      ? 'docs, evals and configs in sync'
      : (r.stdout + r.stderr).trim().split('\n').slice(-3).join(' | '),
  );
}
checkDocsSync();
checkFaifRoutes();
checkModuleInventorySync();
if (!quick) checkTrendSync();
if (!quick) checkDocsIndex();
if (!quick) checkLlmsCounts();

for (const n of notes) console.log(`health: skipped — ${n}`);
for (const r of results) console.log(`health: ${r.ok ? 'OK ' : 'FAIL'} [${r.name}] ${r.detail}`);

if (failures.length) {
  console.error(`health: ${failures.length} failure(s).`);
  process.exit(1);
}
console.log(
  `health: OK (${results.length} check(s)${notes.length ? `, ${notes.length} skipped` : ''}).`,
);
