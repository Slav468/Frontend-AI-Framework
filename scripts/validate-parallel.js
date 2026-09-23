// scripts/validate-parallel.js — run independent validators concurrently for speed.
//
// npm run validate runs 7 validators sequentially. This script runs the ones
// that are independent in parallel, cutting wall-clock time on larger repos.
//
// Usage:
//   node scripts/validate-parallel.js          // run all validators in parallel
//   node scripts/validate-parallel.js --check  // exit 1 on failure (CI mode)
//
// Dependencies: none (pure Node.js, no npm install needed).

const { spawnSync } = require("child_process");
const { resolve } = require("path");
const { cwd } = require("process");

const root = resolve(__dirname, "..");
const scriptsDir = __dirname;
const node = process.execPath;

// Validator definitions:
// - name: display name
// - script: filename in scripts/
// - args: CLI arguments
// - timeout: ms before we give up (default 60s)
const VALIDATORS = [
  { name: "mdcheck",   script: "mdcheck.js",    args: [] },
  { name: "fmcheck",   script: "fmcheck.js",    args: [] },
  { name: "yamlcheck", script: "yamlcheck.js",  args: [] },
  { name: "simcheck",  script: "simcheck.js",   args: [] },
  { name: "linkcheck", script: "linkcheck.js",  args: [] },
  { name: "evals",     script: "evals-check.js", args: [] },
  { name: "usage-sync", script: "usage-sync-check.js", args: [] },
];

// These depend on each other (refscheck, coverage, count) and must run last
const SEQUENTIAL = [
  { name: "refscheck", script: "refscheck.js",  args: [".", "root"] },
  { name: "coverage",  script: "coverage.js",   args: ["--check"] },
  { name: "count",     script: "count.js",      args: ["--check"] },
];

function runValidator(v) {
  const start = Date.now();
  const r = spawnSync(node, [resolve(scriptsDir, v.script), ...v.args], {
    cwd: root,
    encoding: "utf8",
    timeout: 60000,
  });
  const elapsed = Date.now() - start;
  const passed = r.status === 0;
  const status = passed ? "✓" : "✗";
  console.log(`  ${status} ${v.name.padEnd(14)} (${elapsed}ms)`);
  if (!passed && r.stderr) process.stderr.write(r.stderr);
  if (!passed && r.stdout) process.stderr.write(r.stdout);
  return passed;
}

const isCheck = process.argv.includes("--check");

console.log(`⚡ Parallel validation (${VALIDATORS.length} parallel + ${SEQUENTIAL.length} sequential)\n`);

// ── Run parallel validators ──────────────────────────────────────────────
console.log("── Parallel phase ──");
const parallelResults = VALIDATORS.map((v) => runValidator(v));
const parallelPassed = parallelResults.every(Boolean);

// ── Run sequential validators ────────────────────────────────────────────
console.log("\n── Sequential phase ──");
const sequentialResults = SEQUENTIAL.map((v) => runValidator(v));
const sequentialPassed = sequentialResults.every(Boolean);

// ── Summary ──────────────────────────────────────────────────────────────
const allPassed = parallelPassed && sequentialPassed;
const total = VALIDATORS.length + SEQUENTIAL.length;
const failed = parallelResults.filter((r) => !r).length + sequentialResults.filter((r) => !r).length;

console.log(`\n── Summary: ${total} validators, ${failed} failed ──`);
if (allPassed) {
  console.log("✅ All validators passed.");
} else {
  console.log(`❌ ${failed} validator(s) failed.`);
}

if (isCheck) process.exit(allPassed ? 0 : 1);
