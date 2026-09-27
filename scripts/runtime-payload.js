#!/usr/bin/env node
// runtime-payload.js — reproducible runtime payload closure.
//
// An installed host must be able to *run* its runtime, which means shipping the
// transitive `require('./x')` closure of the runtime entrypoints — not a
// hand-maintained list that silently rots (the previous payload shipped 24 files
// while the scripts actually required 60).
//
// Pipeline:
//
//   entrypoints → direct requires → transitive requires → payload
//                + config files referenced by the closure
//
// Documented exceptions (dynamic references that a static scan cannot follow):
//   - `config/agents/*.config.json` — agent ids are resolved at runtime, so the
//     whole (small, fixed) directory is included;
//   - `config/*.json` is discovered from `path.join(ROOT, "config", "<file>")`
//     shapes; a config read through an aliased variable is reported as `unknown`
//     so a test can fail instead of the host breaking at runtime.

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

// The runtime entrypoints a host is expected to execute. This list is the
// capability contract, not the payload: the payload is derived from it.
const ENTRYPOINTS = [
  "agent-executor.js", "runtime.js", "context-engine.js", "repo-intel.js", "route-task.js",
  "verification.js", "verification-judge.js", "rework-loop.js", "memory.js", "conventions.js",
  "dependency-intel.js", "constraints.js", "self-review.js", "learning-loop.js", "regression.js",
  "experiment.js", "evidence.js", "replication.js", "validation-intel.js", "report-gap.js",
  "feedback-store.js", "feedback-command.js", "agent-paths.js", "version-resolver.js",
  "dependency-guardrail.js",
];

const REQUIRE_LOCAL = /require\(['"]\.\/([^'"]+)['"]\)/g;
// Any string literal ending in .json is treated as a potential config reference
// and kept only when that file actually exists under config/. A static scan
// cannot follow aliased variables (`path.join(ROOT, "config", name)`), so this
// over-approximation is deliberate: shipping one extra config file is harmless,
// missing one breaks the host at runtime.
const JSON_LITERAL = /['"]([\w.-]+\.json)['"]/g;

function readSource(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (err) {
    return null;
  }
}

// Transitive closure over relative requires, starting from the entrypoints.
function scriptClosure(root, entrypoints = ENTRYPOINTS) {
  const included = new Set();
  const missing = new Set();
  const queue = [...entrypoints];
  while (queue.length) {
    const name = queue.shift();
    if (included.has(name)) continue;
    if (!fs.existsSync(path.join(root, "scripts", name))) {
      missing.add(name);
      continue;
    }
    included.add(name);
    const source = readSource(path.join(root, "scripts", name)) || "";
    for (const match of source.matchAll(REQUIRE_LOCAL)) {
      const dep = match[1].endsWith(".js") ? match[1] : `${match[1]}.js`;
      if (!included.has(dep)) queue.push(dep);
    }
  }
  return { scripts: [...included].sort(), missing: [...missing].sort() };
}

// Config files referenced by the closure, plus the agent-config directory.
function configClosure(root, scripts) {
  const configs = new Set();
  const unknownConfigReads = [];
  for (const name of scripts) {
    const source = readSource(path.join(root, "scripts", name));
    if (source === null) continue;
    let matched = 0;
    for (const match of source.matchAll(JSON_LITERAL)) {
      const file = match[1];
      if (fs.existsSync(path.join(root, "config", file))) {
        configs.add(file);
        matched += 1;
      }
    }
    // a `config` read that yielded no config file is a gap a test can surface
    const configReads = (source.match(/['"]config['"]/g) || []).length;
    if (configReads > 0 && matched === 0) {
      unknownConfigReads.push({ script: name, configReferences: configReads });
    }
  }
  const agentsDir = path.join(root, "config", "agents");
  const agentConfigs = fs.existsSync(agentsDir)
    ? fs.readdirSync(agentsDir).filter((f) => f.endsWith(".json")).map((f) => path.join("agents", f))
    : [];
  return { configs: [...configs].sort(), agentConfigs: agentConfigs.sort(), unknownConfigReads: unknownConfigReads };
}

function plan(root = ROOT, entrypoints = ENTRYPOINTS) {
  const closure = scriptClosure(root, entrypoints);
  const configs = configClosure(root, closure.scripts);
  return {
    entrypoints: [...entrypoints].sort(),
    scripts: closure.scripts,
    missingScripts: closure.missing,
    configs: configs.configs,
    agentConfigs: configs.agentConfigs,
    unknownConfigReads: configs.unknownConfigReads,
  };
}

function main() {
  const result = plan();
  console.log(JSON.stringify(result, null, 2));
  if (result.missingScripts.length > 0) {
    console.error("missing scripts: " + result.missingScripts.join(", "));
    process.exit(1);
  }
}

if (require.main === module) main();

module.exports = { ENTRYPOINTS, plan, scriptClosure, configClosure, ROOT };
