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
const { install: installRuntimeBootstrap } = require("./adapter-runtime");

// Layers an agent consumes (docs/, templates/, examples/ and scripts/ stay out).
const LAYERS = [
  "policies", "rules", "skills", "standards", "personas", "workflows",
  "playbooks", "checklists", "commands", "triggers", "context", "runtime",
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
      // mirror doctor.js: framework-managed files are excluded from drift math
      if (e.name === "agent-version.json" || e.name === "00-faif-runtime.md") continue;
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
  const installedLayerDests = {};
  for (const layer of layers) {
    if (skipLayers.includes(layer)) continue;
    const src = path.join(ROOT, layer);
    if (!fs.existsSync(src)) continue;
    const dest = path.join(destRoot, overrides[layer] || layer);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    copyLayer(src, dest);
    installedLayerDests[overrides[layer] || layer] = dest;
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

  // Install the host-native bootstrap. It is created only when the host entrypoint
  // does not already exist, so user-authored instructions are never overwritten.
  const projectRoot = args.global ? process.cwd() : (args.cwd || targetArg || process.cwd());
  const runtimeScripts = ["agent-executor.js", "runtime.js", "context-engine.js", "repo-intel.js", "route-task.js", "verification.js", "verification-judge.js", "rework-loop.js", "memory.js", "conventions.js", "dependency-intel.js", "constraints.js", "self-review.js", "learning-loop.js", "regression-registry.js", "adaptive-validation.js", "evidence-quality.js", "validation-policy-learning.js", "regression-test-synthesis.js", "validation-outcome-attribution.js", "test-effectiveness.js", "causal-evidence-graph.js", "validation-portfolio.js", "evidence-provenance.js", "counterfactual-validation.js", "experiment-design.js", "provenance-reconciliation.js", "experiment-execution.js", "statistical-outcome-analysis.js", "experiment-reproducibility.js", "evidence-quality-gates.js", "experiment-lifecycle.js", "replication-queue.js", "evidence-retention.js", "replication-worker.js", "evidence-archive-index.js", "worker-result-reconciliation.js", "archive-integrity.js"];
  const runtimeScriptDest = path.join(destRoot, "runtime", "scripts");
  fs.mkdirSync(runtimeScriptDest, { recursive: true });
  for (const name of runtimeScripts) {
    const src = path.join(ROOT, "scripts", name);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(runtimeScriptDest, name));
  }
  const runtimeConfigDest = path.join(destRoot, "runtime", "config");
  fs.mkdirSync(runtimeConfigDest, { recursive: true });
  for (const name of ["runtime-v2.json", "verification-v2.json", "routing-v2.json", "memory-v2.json", "impact-v2.json", "risk-v2.json", "conventions-v2.json", "dependencies-v2.json", "constraints-v2.json", "self-review-v2.json", "learning-v2.json", "regression-registry-v2.json", "adaptive-validation-v2.json", "evidence-quality-v2.json", "validation-policy-learning-v2.json", "regression-test-synthesis-v2.json", "validation-outcome-attribution-v2.json", "test-effectiveness-v2.json", "causal-evidence-v2.json", "validation-portfolio-v2.json", "evidence-provenance-v2.json", "counterfactual-validation-v2.json", "experiment-design-v2.json", "provenance-reconciliation-v2.json", "experiment-execution-v2.json", "statistical-outcome-v2.json", "reproducibility-v2.json", "evidence-quality-gates-v2.json", "experiment-lifecycle-v2.json", "replication-queue-v2.json", "evidence-retention-v2.json", "replication-worker-v2.json", "evidence-archive-index-v2.json", "worker-result-reconciliation-v2.json", "archive-integrity-v2.json"]) {
    const src = path.join(ROOT, "config", name);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(runtimeConfigDest, name));
  }
  counts["runtime"] = countFiles(path.join(destRoot, "runtime"));
  // Bootstrap target: per-project installs write <project>/.cline/rules/...;
  // global cline installs must land in the agent home itself (~/.cline/rules/),
  // not in the cwd — otherwise doctor reports "runtime bootstrap missing".
  const isGlobalCline = adapter === "cline" && args.global;
  const bootstrapTarget = isGlobalCline ? destRoot : path.resolve(projectRoot);
  const bootstrap = installRuntimeBootstrap(adapter, bootstrapTarget, {
    frameworkRoot: args.global ? "runtime" : undefined,
    dirOverride: isGlobalCline ? "rules" : undefined,
  });

  // Stamp counts are computed AFTER the bootstrap lands (with doctor's
  // exclusions applied in countFiles), so reinstalls over an existing install
  // count identically to fresh installs — a pre-existing bootstrap no longer
  // inflates the stamped counts and doctor stays green.
  for (const [layerKey, destPath] of Object.entries(installedLayerDests)) {
    counts[layerKey] = countFiles(destPath);
  }

  const stamp = {
    framework: pkg.version,
    adapter,
    installedAt: new Date().toISOString(),
    gitSha: gitSha(),
    layers: counts,
    skillsInstalled: !skipLayers.includes("skills"),
    runtimeBootstrap: true,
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
  console.log(`${bootstrap.created ? "created" : bootstrap.skipped ? "kept existing" : "updated"} runtime bootstrap: ${bootstrap.file}`);
  if (bootstrap.skipped) console.log(`existing ${bootstrap.file} was not overwritten; merge the FAIF runtime instructions into the host entrypoint to enable automatic routing/verification.`);

  // For cline: always sync skills to ~/.cline/skills/ (both global and per-project).
  if (adapter === "cline") {
    runExportSkills(args);
  }
}

main();
