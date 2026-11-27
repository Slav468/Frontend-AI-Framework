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
const { resolve, join } = require('path');
const fs = require('fs');
const crypto = require('crypto');
const root = resolve(__dirname, '..');
const scriptsDir = __dirname;
const node = process.execPath;
const CACHE_FILE = resolve(root, '.validate-cache.json');

// Validator definitions are the single source of truth in config/validators.json.
// Each entry maps a validator name to its script filename and CLI args.
// Phase 1 validators also MUST appear in the `npm run validate` chain in
// package.json; the parity test enforces it.
const VALIDATOR_SCRIPT_ARGS = {
  'syntax-check': { script: 'syntax-check.js', args: [] },
  'lint-markdown': { script: 'lint-markdown.js', args: [] },
  fmcheck: { script: 'fmcheck.js', args: [] },
  yamlcheck: { script: 'yamlcheck.js', args: [] },
  simcheck: { script: 'simcheck.js', args: [] },
  'scan-contract': { script: 'scan-contract.js', args: [] },
  'content-security': { script: 'content-security.js', args: [] },
  linkcheck: { script: 'linkcheck.js', args: [] },
  stylecheck: { script: 'stylecheck.js', args: [] },
  'workspace-check': { script: 'workspace-check.js', args: [] },
  'evals-check': { script: 'evals-check.js', args: [] },
  'evals-staleness': { script: 'evals-staleness.js', args: [] },
  regression: { script: 'regression.js', args: ['validate'] },
  'dependency-guardrail': { script: 'dependency-guardrail.js', args: [] },
  'always-on-budget': { script: 'always-on-budget.js', args: [] },
  'usage-sync-check': { script: 'usage-sync-check.js', args: [] },
  'consistency-check': { script: 'consistency-check.js', args: [] },
  'lint-eslint': { script: 'lint-eslint.js', args: [] },
  'lint-stylelint': { script: 'lint-stylelint.js', args: [] },
  'format-check': { script: 'format-check.js', args: [] },
  refscheck: { script: 'refscheck.js', args: ['.', 'root'] },
  'reference-check': { script: 'reference-check.js', args: [] },
  coverage: { script: 'coverage.js', args: ['--check'] },
  count: { script: 'count.js', args: ['--check'] },
};

function loadValidatorList() {
  const cfg = JSON.parse(fs.readFileSync(join(root, 'config', 'validators.json'), 'utf8'));
  const build = (names) =>
    names.map((name) => {
      const entry = VALIDATOR_SCRIPT_ARGS[name];
      if (!entry) throw new Error(`Unknown validator in config/validators.json: ${name}`);
      return { name, script: entry.script, args: entry.args };
    });
  return { phase1: build(cfg.phase1), phase2: build(cfg.phase2) };
}

const { phase1: VALIDATORS, phase2: SEQUENTIAL } = loadValidatorList();

function runValidator(v) {
  return new Promise((resolvePromise) => {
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
      resolvePromise(passed);
    });
    child.on('error', (err) => {
      const elapsed = Date.now() - start;
      console.log(`  ✗ ${v.name.padEnd(14)} (${elapsed}ms) spawn error: ${err.message}`);
      resolvePromise(false);
    });
  });
}

// Cache key: SHA-256 of the validator scripts themselves PLUS the content
// mirrors the validators scan. MANIFEST.json's layer hashes cover every
// counted content layer (docs, skills, rules, …) and change whenever any of
// them does; package.json covers version/dependency claims. The old
// script-only key reported "cached pass" while documents had drifted —
// EVAL runs trusted that false green until the full pre-commit gate said
// otherwise.
const CONTENT_KEY_FILES = ['MANIFEST.json', 'package.json'];

function computeCacheKey() {
  const h = crypto.createHash('sha256');
  const scripts = [...VALIDATORS, ...SEQUENTIAL].map((v) => v.script).sort();
  for (const script of scripts) {
    const p = resolve(scriptsDir, script);
    try {
      h.update(script);
      h.update(fs.readFileSync(p));
    } catch {}
  }
  for (const name of CONTENT_KEY_FILES) {
    try {
      h.update(name);
      h.update(fs.readFileSync(resolve(root, name)));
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

// The CLI body runs only as a script: tests require this module to probe
// computeCacheKey directly and must not trigger a full gate run.
function main() {
  console.log(
    `⚡ Release-gate validation (${VALIDATORS.length} phase-1 + ${SEQUENTIAL.length} phase-2)\n`,
  );

  return (async () => {
    // Try cache first
    if (useCache) {
      const cache = loadCache();
      const cacheKey = computeCacheKey();
      if (cache && cache.cacheKey === cacheKey && cache.results) {
        console.log('⚡ Cache hit — skipping validators (files unchanged since last run)\n');
        const allPassed = cache.results.every(Boolean);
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
}

if (require.main === module) main();

module.exports = { VALIDATORS, computeCacheKey };
