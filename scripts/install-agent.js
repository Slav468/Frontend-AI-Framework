// install-agent.js — install the framework into an agent adapter layout.
//
// Usage: node scripts/install-agent.js <cline|cursor|codex|claude|gemini> [targetDir] [flags]
//   targetDir defaults to the current directory (the user's project).
//   --global, -g    install to agent HOME instead of per-project
//
// What it does:
//   1. copies the agent-facing layers (policies, rules, skills, standards,
//      personas, workflows, playbooks, checklists, commands, triggers, context)
//      into the adapter's layout, overwriting framework-owned paths but NEVER
//      deleting files it does not own (user-authored rules survive an upgrade);
//   2. for "cline": also runs export-to-cline.js to sync skills to ~/.cline/skills/
//      (always, both --global and per-project).
//   3. writes a version stamp (<adapter-root>/agent-version.json) with the
//      framework version, git sha and per-destination file counts — the input
//      for `doctor.js` to detect stale or broken installs.
//
// Environment:
//   CLINE_HOME, CLAUDE_HOME, CURSOR_HOME, GEMINI_HOME, CODEX_HOME
//     override default agent home (used with --global)
//
// Examples:
//   npm run install:cline                  # per-project: ./cline/ (skills → ~/.cline/skills/)
//   npm run install:cline -- --global      # global: ~/.cline/ (skills → ~/.cline/skills/)
//   npm run install:codex /project        # per-project codex

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const { AGENTS, resolveAgentHome, parseArgs } = require("./agent-paths");

// Layers an agent consumes (docs/, templates/, examples/ and scripts/ stay out).
const LAYERS = [
  "policies", "rules", "skills", "standards", "personas", "workflows",
  "playbooks", "checklists", "commands", "triggers", "context",
];

// Adapter layer overrides: where to put each layer relative to adapter root.
const ADAPTER_OVERRIDES = {
  cline:   { policies: "rules/policies", commands: "prompts/commands" },
  claude:  { policies: "rules/policies" },
  cursor:  { policies: "rules/policies" },
  codex:   { policies: "rules/policies" },
  gemini:  { policies: "rules/policies" },
};

// For Cline: never copy skills per-project (Cline reads only ~/.cline/skills/).
// Skills always go to global ~/.cline/skills/ via runExportSkills().
const SKIP_LAYERS_PER_PROJECT = { cline: ["skills"] };

// Global Cline install: Cline manages ~/.cline and only consumes rules/,
// workflows/ and skills/ (in its own UI format) there. Other layers are not
// recognized by Cline — keep global installs to what it actually reads;
// the full layer set is available per-project or from the repo.
const CLINE_GLOBAL_LAYERS = ["policies", "rules", "workflows"];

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

function runExportSkills(args) {
  // Cline reads skills only from the global home (~/.cline/skills/), never
  // per-project — so the export targets the global home on every install
  // (matching this file's header promise). Default tier for a global export
  // is "core"; pass FAIF_EXPORT_TIER=all to override.
  const skillsHome = resolveAgentHome("cline", { global: true });
  const skillsDir = path.join(skillsHome, "skills");
  console.log(`exporting skills to ${skillsDir}`);

  const exportArgs = [path.join(__dirname, "export-to-cline.js"), "--global", "--prune"];
  const tier = process.env.FAIF_EXPORT_TIER;
  if (tier && ["core", "extended", "all"].includes(tier)) {
    exportArgs.push("--tier", tier);
  }

  const r = spawnSync("node", exportArgs, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: "inherit",
  });

  if (r.status !== 0) {
    console.error("warning: skill export failed, continuing anyway");
  }
}

function main() {
  const args = parseArgs(process.argv);
  const [adapter, targetArg] = args.positional;

  const conf = AGENTS[adapter];
  if (!conf) {
    console.log(
      `unknown agent: ${adapter || "(none)"}\n` +
      `known agents: ${Object.keys(AGENTS).join(", ")}\n` +
      `\nUsage: node install-agent.js <agent> [targetDir] [--global]\n` +
      `  --global, -g    install to agent HOME (~/.cline, ~/.claude, etc.)`
    );
    process.exit(1);
  }

  // Resolve destination:
  //   --global → agent home (~/.cline)
  //   no arg   → targetDir/.cline (or --cwd if set)
  let destRoot;
  if (args.global) {
    destRoot = resolveAgentHome(adapter, { global: true });
  } else {
    const cwd = args.cwd || targetArg || process.cwd();
    destRoot = resolveAgentHome(adapter, { global: false, cwd });
  }

  const overrides = ADAPTER_OVERRIDES[adapter] || {};
  const counts = {};

  const skipLayers = SKIP_LAYERS_PER_PROJECT[adapter] || [];
  const layers =
    adapter === "cline" && args.global ? CLINE_GLOBAL_LAYERS : LAYERS;
  for (const layer of layers) {
    if (skipLayers.includes(layer)) continue;
    const src = path.join(ROOT, layer);
    if (!fs.existsSync(src)) continue;
    const dest = path.join(destRoot, overrides[layer] || layer);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    counts[overrides[layer] || layer] = copyLayer(src, dest);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const stamp = {
    framework: pkg.version,
    adapter,
    installedAt: new Date().toISOString(),
    gitSha: gitSha(),
    layers: counts,
    skillsInstalled: !skipLayers.includes("skills"),
  };
  fs.writeFileSync(
    path.join(destRoot, "agent-version.json"),
    JSON.stringify(stamp, null, 2) + "\n"
  );

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(
    `installed ${total} files -> ${path.relative(process.cwd(), destRoot) || destRoot}`
  );
  console.log(
    `framework ${stamp.framework} @ ${stamp.gitSha.slice(0, 7)}; stamped agent-version.json`
  );
  console.log(`run "node scripts/doctor.js ${destRoot}" to verify the install.`);

  // For cline: always sync skills to ~/.cline/skills/ (both global and per-project).
  if (adapter === "cline") {
    runExportSkills(args);
  }
}

main();
