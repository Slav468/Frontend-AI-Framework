// health.js — aggregate health check for the framework repo itself.
//
// Usage:
//   node scripts/health.js [--quick]
//
// Checks:
//   1. npm-scripts integrity — every "node scripts/X.js" referenced in
//      package.json exists on disk;
//   2. version drift — package.json vs MANIFEST.json vs CHANGELOG topmost
//      heading vs "vX.Y.Z" mentions in README.md / USAGE.md / USAGE.en.md;
//   3. manifest/readme sync — runs count.js --check (skipped with --quick
//      or when count.js is absent, e.g. in test fixtures);
//   4. tracked artifacts — no gitignore'd build artifacts (e.g.
//      docs/coverage-report.html) are tracked by git.
//
// Exit 0 when healthy (skipped checks don't fail), 1 otherwise.
// Honors FAIF_ROOT env override so tests can point it at a fixture.

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(
  process.env.FAIF_ROOT || path.join(__dirname, "..")
);
const quick = process.argv.includes("--quick");

const failures = [];
const notes = [];
const results = [];

function report(name, ok, detail) {
  results.push({ name, ok, detail });
  if (!ok) failures.push(`${name}: ${detail}`);
}

// --- 1. npm-scripts integrity -------------------------------------------
function checkScripts() {
  const pkgPath = path.join(root, "package.json");
  if (!fs.existsSync(pkgPath)) return notes.push("package.json missing — scripts check skipped");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const missing = [];
  for (const [name, cmd] of Object.entries(pkg.scripts || {})) {
    const m = String(cmd).match(/node\s+scripts\/([\w/.-]+\.js)/);
    if (m && !fs.existsSync(path.join(root, "scripts", m[1])))
      missing.push(`npm run ${name} -> scripts/${m[1]}`);
  }
  report(
    "npm-scripts",
    missing.length === 0,
    missing.length ? `missing script files: ${missing.join(", ")}` : "all referenced script files exist"
  );
}

// --- 2. version drift -----------------------------------------------------
function checkVersions() {
  const pkgPath = path.join(root, "package.json");
  if (!fs.existsSync(pkgPath)) return notes.push("no package.json — version check skipped");
  const pkgVersion = JSON.parse(fs.readFileSync(pkgPath, "utf8")).version;
  const problems = [];

  const manifestPath = path.join(root, "MANIFEST.json");
  if (fs.existsSync(manifestPath)) {
    const mv = JSON.parse(fs.readFileSync(manifestPath, "utf8")).version;
    if (mv !== pkgVersion) problems.push(`MANIFEST.json (${mv}) != package.json (${pkgVersion})`);
  }

  const clPath = path.join(root, "CHANGELOG.md");
  if (fs.existsSync(clPath)) {
    const top = fs.readFileSync(clPath, "utf8").match(/^## (\d+\.\d+\.\d+)[^\n]*/m);
    if (top) {
      const [a, b, c] = top[1].split(".").map(Number);
      const [x, y, z] = pkgVersion.split(".").map(Number);
      const cmp = a - x || b - y || c - z;
      const unreleased = /unreleased/i.test(top[0]);
      if (unreleased && cmp <= 0)
        problems.push(`CHANGELOG unreleased ${top[1]} is not ahead of package.json (${pkgVersion})`);
      if (!unreleased && cmp !== 0)
        problems.push(`CHANGELOG topmost released ${top[1]} != package.json (${pkgVersion})`);
    }
  }

  for (const doc of ["README.md", "USAGE.md", "USAGE.en.md"]) {
    const p = path.join(root, doc);
    if (!fs.existsSync(p)) continue;
    const mentions = [...fs.readFileSync(p, "utf8").matchAll(/v(\d+\.\d+\.\d+)/g)].map((m) => m[1]);
    const stale = [...new Set(mentions.filter((v) => v !== pkgVersion))];
    if (stale.length)
      problems.push(`${doc} mentions stale version(s): ${stale.join(", ")} (expected v${pkgVersion})`);
  }

  report("version-drift", problems.length === 0, problems.join("; ") || "all version sources in sync");
}

// --- 3. manifest/readme sync (delegates to count.js --check) --------------
function checkCounts() {
  const counter = path.join(root, "scripts", "count.js");
  if (!fs.existsSync(counter))
    return notes.push("count.js absent — manifest sync check skipped");
  const r = spawnSync(process.execPath, [counter, "--check"], {
    cwd: root,
    encoding: "utf8",
  });
  report(
    "manifest-sync",
    r.status === 0,
    r.status === 0 ? "README and MANIFEST in sync with disk" : (r.stdout + r.stderr).trim().split("\n").slice(-3).join(" | ")
  );
}

// --- 4. tracked build artifacts -------------------------------------------
function checkArtifacts() {
  const gitRoot = spawnSync("git", ["rev-parse", "--git-dir"], { cwd: root, encoding: "utf8" });
  if (gitRoot.status !== 0)
    return notes.push("not a git repository — artifact check skipped");
  const tracked = spawnSync("git", ["ls-files", "docs/coverage-report.html"], {
    cwd: root,
    encoding: "utf8",
  });
  const hit = tracked.stdout.trim();
  report(
    "tracked-artifacts",
    !hit,
    hit ? `gitignore'd artifact is tracked: ${hit}` : "no build artifacts tracked"
  );
}

checkScripts();
checkVersions();
if (!quick) checkCounts();
checkArtifacts();

for (const n of notes) console.log(`health: skipped — ${n}`);
for (const r of results)
  console.log(`health: ${r.ok ? "OK " : "FAIL"} [${r.name}] ${r.detail}`);

if (failures.length) {
  console.error(`health: ${failures.length} failure(s).`);
  process.exit(1);
}
console.log(`health: OK (${results.length} check(s)${notes.length ? `, ${notes.length} skipped` : ""}).`);
