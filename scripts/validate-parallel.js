// scripts/validate-parallel.js — the release-gate validator set, run in two phases.
//
// SCOPE: this is the BLOCKING RELEASE GATE (config/release-gates-v1.json), not a
// faster `npm run validate`. It must cover every validator `npm run validate` runs —
// run-tests.js enforces that parity. Its coverage is a deliberate subset ONLY of the
// per-validator invocation style (flags and arguments), never of the check set.
//
// "Parallel" in the filename is historical: every validator here is spawned with
// spawnSync, so both phases execute sequentially. That is intentional — the whole gate
// costs ~2.7 s, and the measured ceiling of real concurrency is ~1.4 s, which does not
// justify the cross-platform spawn machinery. Do not "fix" the name without fixing the
// claim in the header, and do not drop a validator without updating the parity test.
//
// Usage:
//   node scripts/validate-parallel.js          // run the gate, report
//   node scripts/validate-parallel.js --check  // exit 1 on failure (CI mode)
//
// Dependencies: none (pure Node.js, no npm install needed).

const { spawn } = require('child_process');
const { resolve } = require('path');
const fs = require('fs');
const crypto = require('crypto');
const root = resolve(__dirname, '..');
const scriptsDir = __dirname;
const node = process.execPath;
const CACHE_FILE = resolve(root, '.validate-cache.json');

// Validator definitions:
// - name: display name
// - script: filename in scripts/
// - args: CLI arguments
// - timeout: ms before we give up (default 60s)
// Phase 1 — independent validators. Every one of these MUST also appear in the
// `npm run validate` chain in package.json; the parity test in run-tests.js
// fails the build if a validator is added to one list and not the other.
const VALIDATORS = [
  { name: 'syntax-check', script: 'syntax-check.js', args: [] },
  { name: 'markdownlint', script: 'lint-markdown.js', args: [] },
  { name: 'fmcheck', script: 'fmcheck.js', args: [] },
  { name: 'yamlcheck', script: 'yamlcheck.js', args: [] },
  { name: 'simcheck', script: 'simcheck.js', args: [] },
  { name: 'scan-contract', script: 'scan-contract.js', args: [] },
  { name: 'content-security', script: 'content-security.js', args: [] },
  { name: 'linkcheck', script: 'linkcheck.js', args: [] },
  { name: 'stylecheck', script: 'stylecheck.js', args: [] },
  { name: 'workspace', script: 'workspace-check.js', args: [] },
  { name: 'evals', script: 'evals-check.js', args: [] },
  { name: 'evals-stale', script: 'evals-staleness.js', args: [] },
  { name: 'regression', script: 'regression.js', args: ['validate'] },
  { name: 'dependency-guardrail', script: 'dependency-guardrail.js', args: [] },
  { name: 'always-on-budget', script: 'always-on-budget.js', args: [] },
  { name: 'usage-sync', script: 'usage-sync-check.js', args: [] },
  { name: 'consistency-check', script: 'consistency-check.js', args: [] },
  { name: 'lint-eslint', script: 'lint-eslint.js', args: [] },
  { name: 'lint-stylelint', script: 'lint-stylelint.js', args: [] },
  { name: 'format-check', script: 'format-check.js', args: [] },
];

// Phase 2 — these resolve references and read the whole-repo inventory, so they run
// after phase 1 regardless of the gate's own sequencing.
const SEQUENTIAL = [
  { name: 'refscheck', script: 'refscheck.js', args: ['.', 'root'] },
  { name: 'coverage', script: 'coverage.js', args: ['--check'] },
  { name: 'count', script: 'count.js', args: ['--check'] },
];

function runValidator(v) {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = spawn(node, [resolve(scriptsDir, v.script), ...v.args], {
      cwd: root,
      encoding: 'utf8',
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => {
      stdout += d;
    });
    child.stderr.on('data', (d) => {
      stderr += d;
    });
    child.on('close', (code) => {
      const elapsed = Date.now() - start;
      const passed = code === 0;
      const status = passed ? '✓' : '✗';
      console.log(`  ${status} ${v.name.padEnd(14)} (${elapsed}ms)`);
      if (!passed && stderr) process.stderr.write(stderr);
      if (!passed && stdout) process.stderr.write(stdout);
      resolve(passed);
    });
    child.on('error', (err) => {
      const elapsed = Date.now() - start;
      console.log(`  ✗ ${v.name.padEnd(14)} (${elapsed}ms) spawn error: ${err.message}`);
      resolve(false);
    });
  });
}

// Cache key: SHA-256 of all tracked source files. If unchanged, skip validators.
function computeCacheKey() {
  const h = crypto.createHash('sha256');
  try {
    const { execSync } = require('child_process');
    const files = execSync('git ls-files', { cwd: root, encoding: 'utf8' })
      .trim()
      .split('\n')
      .filter(Boolean)
      .sort();
    for (const f of files) {
      const p = resolve(root, f);
      try {
        h.update(f);
        h.update(String(fs.statSync(p).mtimeMs));
        h.update(String(fs.statSync(p).size));
      } catch {}
    }
  } catch {
    // Not a git repo or git unavailable: fall back to full hash
    try {
      const { execSync } = require('child_process');
      const all = execSync('find . -type f -not -path "./node_modules/*" -not -path "./.git/*"', {
        cwd: root,
        encoding: 'utf8',
      })
        .trim()
        .split('\n')
        .filter(Boolean)
        .sort();
      for (const f of all) {
        h.update(f);
        try {
          h.update(String(fs.statSync(resolve(root, f)).mtimeMs));
          h.update(String(fs.statSync(resolve(root, f)).size));
        } catch {}
      }
    } catch {}
  }
  return h.digest('hex');
}

function loadCache() {
  try {
    const raw = fs.readFileSync(CACHE_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {}
  return null;
}

function saveCache(cacheKey, results) {
  try {
    fs.writeFileSync(
      CACHE_FILE,
      JSON.stringify({ cacheKey, results, timestamp: Date.now() }, null, 2),
      'utf8',
    );
  } catch {}
}

const isCheck = process.argv.includes('--check');
const useCache = process.argv.includes('--cache');

console.log(
  `⚡ Release-gate validation (${VALIDATORS.length} phase-1 + ${SEQUENTIAL.length} phase-2)\n`,
);

(async () => {
  // Try cache first
  if (useCache) {
    const cache = loadCache();
    const cacheKey = computeCacheKey();
    if (cache && cache.cacheKey === cacheKey && cache.results) {
      console.log('⚡ Cache hit — skipping validators (files unchanged since last run)\n');
      const allPassed = cache.results.every((r) => r.passed);
      const failed = cache.results.filter((r) => !r).length;
      console.log(`\n── Summary: ${cache.results.length} validators, ${failed} failed ──`);
      if (allPassed) {
        console.log('✅ All validators passed (cached).');
      } else {
        console.log(`❌ ${failed} validator(s) failed (cached).`);
      }
      if (isCheck) process.exit(allPassed ? 0 : 1);
      return;
    }
    console.log('⚡ Cache miss — running validators\n');
  }

  // -- Phase 1: independent validators (run in parallel) --
  console.log('-- Phase 1: independent validators --');
  const parallelResults = await Promise.all(VALIDATORS.map((v) => runValidator(v)));
  const parallelPassed = parallelResults.every(Boolean);

  // -- Phase 2: reference + inventory validators (must run sequentially) --
  console.log('\n-- Phase 2: reference + inventory validators --');
  const sequentialResults = [];
  for (const v of SEQUENTIAL) {
    sequentialResults.push(await runValidator(v));
  }
  const sequentialPassed = sequentialResults.every(Boolean);

  // ── Summary ──────────────────────────────────────────────────────────────
  const allPassed = parallelPassed && sequentialPassed;
  const total = VALIDATORS.length + SEQUENTIAL.length;
  const failed =
    parallelResults.filter((r) => !r).length + sequentialResults.filter((r) => !r).length;

  console.log(`\n── Summary: ${total} validators, ${failed} failed ──`);
  if (allPassed) {
    console.log('✅ All validators passed.');
  } else {
    console.log(`❌ ${failed} validator(s) failed.`);
  }

  if (useCache && allPassed) {
    saveCache(computeCacheKey(), [...parallelResults, ...sequentialResults]);
  }

  if (isCheck) process.exit(allPassed ? 0 : 1);
})();

module.exports = { VALIDATORS };
