// doctor.js — verify an installed framework copy against its version stamp.
//
// Usage: node scripts/doctor.js [adapterDir]
//   adapterDir — the installed adapter root (.cline, .claude, .cursor, ...)
//                containing agent-version.json. Auto-detects when omitted
//                (looks for .cline/.claude/.cursor/.gemini/.agents in cwd).
//
// Checks:
//   1. a stamp exists (i.e. the copy was installed by install-agent.js);
//   2. per-layer file counts still match the stamp — files deleted, added or
//     half-updated since the install are reported;
//   3. for cline-layout copies with skills installed locally, every trigger
//     include still resolves (same check `npm run validate:cline` runs on the
//     repo side). For Cline per-project installs skills live in ~/.cline/skills/
//     and refscheck runs there instead.
//
// Exit 0 = healthy, exit 1 = stale/broken (reinstall: npm run install:agent).

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const SCRIPTS = __dirname;

const ADAPTER_ROOTS = [".cline", ".claude", ".cursor", ".gemini", ".agents"];

function findStampDir(base) {
  const direct = path.join(base, "agent-version.json");
  if (fs.existsSync(direct)) return base;
  for (const r of ADAPTER_ROOTS) {
    const candidate = path.join(base, r);
    if (fs.existsSync(path.join(candidate, "agent-version.json"))) return candidate;
  }
  // nested framework roots (codex/gemini keep layers under framework/)
  for (const r of ADAPTER_ROOTS) {
    const nested = path.join(base, r, "framework");
    if (fs.existsSync(path.join(nested, "agent-version.json"))) return nested;
  }
  return null;
}

function countFiles(dir) {
  let n = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === "agent-version.json" || e.name === "00-faif-runtime.md") continue;
      if (e.isDirectory()) walk(path.join(d, e.name));
      else n++;
    }
  })(dir);
  return n;
}

function main() {
  const base = path.resolve(process.argv[2] || process.cwd());
  const stampDir = findStampDir(base);
  if (!stampDir) {
    console.log(`no agent-version.json found under ${base}`);
    console.log("install first: npm run install:agent -- <cline|cursor|codex|claude|gemini>");
    process.exit(1);
  }

  const stamp = JSON.parse(fs.readFileSync(path.join(stampDir, "agent-version.json"), "utf8"));
  console.log(`stamp: framework ${stamp.framework} (adapter: ${stamp.adapter}, installed ${stamp.installedAt})`);

  // A stale install is not "broken", but the user should know it's behind the
  // current framework version — otherwise doctor says OK on an outdated copy.
  let staleNote = null;
  const pkgPath = path.join(__dirname, "..", "package.json");
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    if (pkg.version && stamp.framework && stamp.framework !== pkg.version) {
      staleNote = `installed framework ${stamp.framework}, repo is ${pkg.version} — reinstall to update (npm run install:agent -- ${stamp.adapter})`;
    }
  }

  const problems = [];
  for (const [rel, expected] of Object.entries(stamp.layers || {})) {
    const dir = path.join(stampDir, rel);
    if (!fs.existsSync(dir)) {
      problems.push(`${rel}/: MISSING (expected ${expected} files)`);
      continue;
    }
    const actual = countFiles(dir);
    if (actual !== expected) {
      problems.push(`${rel}/: ${actual} files on disk, ${expected} stamped`);
    }
  }

  // Cline's native bootstrap lives inside rules/ but is intentionally excluded from
  // layer counts because it is a host integration file rather than canonical content.
  if (stamp.adapter === "cline" && stamp.runtimeBootstrap === true) {
    const bootstrap = path.join(stampDir, "rules", "00-faif-runtime.md");
    if (!fs.existsSync(bootstrap)) problems.push("rules/00-faif-runtime.md: runtime bootstrap missing");
  }

  // refscheck: only when skills are installed locally in the checked directory.
  // For Cline per-project, skills live in ~/.cline/skills/ (checked separately),
  // not in the per-project .cline/ directory.
  if (stamp.adapter === "cline" && stamp.skillsInstalled !== false) {
    const r = spawnSync(process.execPath, [path.join(SCRIPTS, "refscheck.js"), stampDir, "cline"], { encoding: "utf8" });
    if (r.status !== 0) problems.push(...r.stdout.split("\n").filter((l) => l.startsWith(" - ")).map((l) => `unresolved ref ${l.trim()}`));
  }

  // Unified FAIF runtime diagnostics are project-scoped: only inspect runtime
  // evidence owned by the project containing this installation (the checked
  // directory or its parent, e.g. <project>/.cline). A temporary or external
  // installation must never be coupled to the source checkout's local .faif
  // state — that coupling made doctor non-hermetic for outside installs.
  const candidateProjectRoots = [path.resolve(base), path.resolve(path.dirname(stampDir))];
  const projectRoot = candidateProjectRoots.find(candidate =>
    fs.existsSync(path.join(candidate, ".faif", "runtime-state.json")),
  );
  if (projectRoot) {
    const diagnostics = require("./diagnostics");
    const diag = diagnostics.diagnose(projectRoot);
    console.log(`diagnostics: ${diag.status} (${diag.summary.total} findings; ${diag.summary.blocked} blocked, ${diag.summary.error} errors, ${diag.summary.warn} warnings)`);
    if (diag.status === "BLOCKED" || diag.status === "ERROR") problems.push(`unified diagnostics: ${diag.status}`);
  }

  if (problems.length === 0) {
    console.log("OK: install matches its stamp, all trigger includes resolve.");
    if (staleNote) console.log(`NOTE: ${staleNote}`);
    process.exit(0);
  }
  console.log(`DRIFT DETECTED (${problems.length}):`);
  problems.forEach((p) => console.log(" - " + p));
  if (staleNote) console.log(`NOTE: ${staleNote}`);
  console.log("reinstall: npm run install:agent -- " + stamp.adapter);
  process.exit(1);
}

main();
