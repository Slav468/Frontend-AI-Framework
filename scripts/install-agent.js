// install-agent.js — install the framework into an agent adapter layout.
//
// Usage: node scripts/install-agent.js <cline|cursor|codex|claude|gemini> [targetDir]
//   targetDir defaults to the current directory (the user's project).
//
// What it does:
//   1. copies the agent-facing layers (policies, rules, skills, standards,
//      personas, workflows, playbooks, checklists, commands, triggers, context)
//      into the adapter's layout, overwriting framework-owned paths but NEVER
//      deleting files it does not own (user-authored rules survive an upgrade);
//   2. writes a version stamp (<adapter-root>/agent-version.json) with the
//      framework version, git sha and per-destination file counts — the input
//      for `doctor.js` to detect stale or broken installs.
//
// After installing, reference the stamp via `npm run doctor`.

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");

// Adapter layout: adapter root dir + per-layer destination (relative to it).
// Layers not listed for an adapter are copied 1:1 into the adapter root.
const ADAPTERS = {
  cline: { root: ".cline", overrides: { policies: "rules/policies", commands: "prompts/commands" } },
  claude: { root: ".claude", overrides: { policies: "rules/policies" } },
  cursor: { root: ".cursor", overrides: { policies: "rules/policies" } },
  codex: { root: ".agents/framework", overrides: { policies: "rules/policies" } },
  gemini: { root: ".gemini/framework", overrides: { policies: "rules/policies" } },
};

// Layers an agent consumes (docs/, templates/, examples/ and scripts/ stay out).
const LAYERS = [
  "policies", "rules", "skills", "standards", "personas", "workflows",
  "playbooks", "checklists", "commands", "triggers", "context",
];

function countFiles(dir) {
  let n = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) walk(path.join(d, e.name));
      else n++;
    }
  })(dir);
  return n;
}

function copyLayer(src, dest) {
  fs.cpSync(src, dest, { recursive: true, force: true });
  return countFiles(dest);
}

function gitSha() {
  const r = spawnSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : "unknown";
}

function main() {
  const [adapter, targetArg] = process.argv.slice(2);
  const conf = ADAPTERS[adapter];
  if (!conf) {
    console.log(`unknown adapter: ${adapter || "(none)"} (expected: ${Object.keys(ADAPTERS).join(", ")})`);
    process.exit(1);
  }
  const target = path.resolve(targetArg || process.cwd());
  const destRoot = path.join(target, conf.root);

  const counts = {};
  for (const layer of LAYERS) {
    const src = path.join(ROOT, layer);
    if (!fs.existsSync(src)) continue;
    const dest = path.join(destRoot, conf.overrides[layer] || layer);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    counts[conf.overrides[layer] || layer] = copyLayer(src, dest);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const stamp = {
    framework: pkg.version,
    adapter,
    installedAt: new Date().toISOString(),
    gitSha: gitSha(),
    layers: counts,
  };
  fs.writeFileSync(path.join(destRoot, "agent-version.json"), JSON.stringify(stamp, null, 2) + "\n");

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(`installed ${total} files -> ${path.relative(process.cwd(), destRoot) || destRoot}`);
  console.log(`framework ${stamp.framework} @ ${stamp.gitSha.slice(0, 7)}; stamped agent-version.json`);
  console.log(`run "node scripts/doctor.js ${destRoot}" to verify the install.`);
}

main();
