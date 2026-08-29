// release.js — turn "(unreleased)" CHANGELOG sections into a real release.
//
// Usage: node scripts/release.js [--dry-run]
//
// What it does:
//   1. parses `## X.Y.Z (unreleased) ...` headings in CHANGELOG.md (they must
//      lead the file, newest first, strictly descending, no duplicates);
//   2. stamps every unreleased section with today's date (batch release —
//      several pending iterations ship together, history stays granular);
//   3. bumps package.json to the topmost section's version;
//   4. commits both files and tags `vX.Y.Z` (skipped with a notice outside a
//      git repo; skipped entirely in --dry-run).
//
// Semver level is decided by the human when naming the section (see
// docs/foundation/VERSIONING.md) — the script refuses to invent version numbers.

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const HEADING = /^## (\d+\.\d+\.\d+)\s*(\(unreleased\))?.*$/;

function cmp(a, b) {
  const [a1, a2, a3] = a.split(".").map(Number);
  const [b1, b2, b3] = b.split(".").map(Number);
  return a1 - b1 || a2 - b2 || a3 - b3;
}

function fail(msg) {
  console.log(`release: ${msg}`);
  process.exit(1);
}

function git(args, opts = {}) {
  return spawnSync("git", args, { cwd: ROOT, encoding: "utf8", ...opts });
}

function main() {
  const dryRun = process.argv.includes("--dry-run");
  const today = new Date().toISOString().slice(0, 10);

  const pkgPath = path.join(ROOT, "package.json");
  const clPath = path.join(ROOT, "CHANGELOG.md");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const lines = fs.readFileSync(clPath, "utf8").split("\n");

  // Collect version headings; the release candidates are the contiguous run
  // of unreleased sections starting at the first version heading.
  const headings = [];
  for (const [i, line] of lines.entries()) {
    const m = line.match(HEADING);
    if (m) headings.push({ version: m[1], raw: line, unreleased: Boolean(m[2]) });
  }
  const unreleased = [];
  for (const h of headings) {
    if (!h.unreleased) break;
    unreleased.push(h);
  }
  if (unreleased.length === 0) {
    fail('no "## X.Y.Z (unreleased)" sections found — nothing to release.');
  }

  // Sanity: strictly descending, unique, and ahead of package.json.
  for (let i = 0; i < unreleased.length; i++) {
    if (i > 0) {
      if (unreleased[i].version === unreleased[i - 1].version) fail(`duplicate unreleased version ${unreleased[i].version}.`);
      if (cmp(unreleased[i].version, unreleased[i - 1].version) >= 0) fail(`unreleased versions must descend; got ${unreleased[i - 1].version} then ${unreleased[i].version}.`);
    }
  }
  const target = unreleased[0].version;
  if (cmp(target, pkg.version) <= 0) {
    fail(`topmost unreleased version ${target} is not ahead of package.json (${pkg.version}).`);
  }

  const stamped = unreleased.map((s) => ({ from: s.raw, to: s.raw.replace("(unreleased)", `(${today})`) }));
  console.log(`releasing ${target} (package.json: ${pkg.version} -> ${target}), stamping ${stamped.length} section(s) with ${today}:`);
  stamped.forEach((s) => console.log(`  ${s.to.trim()}`));

  if (dryRun) {
    console.log("dry run: no files written, no commit, no tag.");
    return;
  }

  let next = lines;
  for (const s of stamped) {
    next = next.map((l) => (l === s.from ? s.to : l));
  }
  fs.writeFileSync(clPath, next.join("\n"));
  pkg.version = target;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
  console.log("CHANGELOG.md stamped, package.json bumped.");

  if (git(["rev-parse", "--git-dir"]).status !== 0) {
    console.log("not a git repository — skipping commit and tag.");
    return;
  }
  git(["add", "CHANGELOG.md", "package.json"]);
  const commit = git(["commit", "-m", `release v${target}`]);
  if (commit.status !== 0) {
    console.log(`git commit failed (nothing to commit?): ${commit.stderr.trim().split("\n")[0]}`);
    return;
  }
  const tag = git(["tag", `v${target}`]);
  console.log(tag.status === 0 ? `committed and tagged v${target}.` : `committed; tag failed: ${tag.stderr.trim().split("\n")[0]}`);
}

main();
