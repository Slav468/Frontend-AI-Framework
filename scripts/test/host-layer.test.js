// scripts/test/host-layer.test.js — host layer resolution + runtime payload
// closure.
//
// Guarantees locked here:
//   T1  repository layout resolves layers from the checkout root
//   T2  installed adapter layout resolves layers from the adapter root
//   T3  the resolver exposes layer and runtime roots independently
//   T4  a missing layer directory yields a diagnosable result, not a guess
//   T5  the INSTALLED context-engine loads triggers/rules/personas/policies
//   T6  the INSTALLED route-task routes with version awareness
//   T7  the INSTALLED version-resolver detects the host's versions
//   T8  the installed payload is closed over relative requires (no missing deps)
//   T9  clean host: install → layer resolution → context → resolver → routing
//   T10 the repository layout keeps working unchanged
//
// Run: node --test scripts/test/host-layer.test.js

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");

const ROOT = path.resolve(__dirname, "..", "..");
const SCRIPTS = path.join(ROOT, "scripts");
const node = process.execPath;
const agentPaths = require(path.join(SCRIPTS, "agent-paths.js"));
const payload = require(path.join(SCRIPTS, "runtime-payload.js"));
const INSTALL = path.join(SCRIPTS, "install-agent.js");

function tmpDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// A repository checkout puts scripts/ and the layers side by side.
function repositoryLike() {
  const root = tmpDir("faif-layout-repo-");
  for (const layer of ["triggers", "rules", "personas", "skills", "config"]) {
    fs.mkdirSync(path.join(root, layer), { recursive: true });
  }
  fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
  return root;
}

// An installed host keeps runtime/ (scripts + config) and the layers apart.
function adapterLike() {
  const adapter = tmpDir("faif-layout-adapter-");
  for (const layer of ["triggers", "rules", "personas", "skills", "context"]) {
    fs.mkdirSync(path.join(adapter, layer), { recursive: true });
  }
  fs.mkdirSync(path.join(adapter, "runtime", "scripts"), { recursive: true });
  fs.mkdirSync(path.join(adapter, "runtime", "config"), { recursive: true });
  return adapter;
}

function installHost(dependencies, resolved, name = "clean-host") {
  const tmp = tmpDir("faif-layer-");
  const host = path.join(tmp, "host");
  fs.mkdirSync(host, { recursive: true });
  fs.writeFileSync(
    path.join(host, "package.json"),
    JSON.stringify({ name: name, version: "0.1.0", private: true, dependencies: dependencies }, null, 2) + "\n",
    "utf8",
  );
  const packages = { "": { dependencies: dependencies } };
  for (const [pkg, version] of Object.entries(resolved || {})) packages[`node_modules/${pkg}`] = { version: version };
  fs.writeFileSync(path.join(host, "package-lock.json"), JSON.stringify({ name: name, lockfileVersion: 3, packages: packages }, null, 2) + "\n", "utf8");
  const env = { ...process.env, CLINE_HOME: path.join(tmp, "cline-home") };
  delete env.FAIF_ROOT;
  delete env.FAIF_HOME;
  delete env.FAIF_LAYER_ROOT;
  const install = spawnSync(node, [INSTALL, "cline", `--cwd=${host}`], { cwd: ROOT, encoding: "utf8", env: env });
  assert.equal(install.status, 0, install.stdout + install.stderr);
  return host;
}

function runInstalled(host, script, args) {
  return spawnSync(node, [path.join(host, ".cline", "runtime", "scripts", script), ...args], {
    cwd: host,
    encoding: "utf8",
  });
}

// ── T1–T4: the resolver itself ────────────────────────────────────────────

test("HL T1: repository layout resolves the layer root from the checkout", () => {
  const repo = repositoryLike();
  const layout = agentPaths.resolveLayout({ scriptDir: path.join(repo, "scripts"), noCache: true });
  assert.equal(layout.layout, "repository");
  assert.equal(layout.layerRoot, repo);
  assert.equal(layout.runtimeRoot, repo);
  assert.equal(layout.via, "repository-root");
  assert.ok(layout.layers.includes("triggers") && layout.layers.includes("rules"));
});

test("HL T2: installed adapter layout resolves the layer root from the adapter", () => {
  const adapter = adapterLike();
  const layout = agentPaths.resolveLayout({ scriptDir: path.join(adapter, "runtime", "scripts"), noCache: true });
  assert.equal(layout.layout, "adapter");
  assert.equal(layout.layerRoot, adapter, "layers live next to runtime/, not inside it");
  assert.equal(layout.runtimeRoot, path.join(adapter, "runtime"), "runtime content keeps its own root");
  assert.equal(layout.via, "adapter-parent-of-runtime");
});

test("HL T3: layer paths and runtime scripts resolve independently", () => {
  const adapter = adapterLike();
  const opts = { scriptDir: path.join(adapter, "runtime", "scripts"), noCache: true };
  assert.equal(agentPaths.resolveLayerPath("triggers", opts), path.join(adapter, "triggers"));
  assert.equal(agentPaths.resolveLayerPath("personas", opts), path.join(adapter, "personas"));
  assert.equal(
    agentPaths.resolveRuntimeScript("route-task.js", opts),
    path.join(adapter, "runtime", "scripts", "route-task.js"),
  );
  assert.equal(
    agentPaths.resolveRuntimePath(path.join("config", "routing-v2.json"), opts),
    path.join(adapter, "runtime", "config", "routing-v2.json"),
  );
});

test("HL T4: a missing layer directory is diagnosable, never guessed", () => {
  const empty = tmpDir("faif-layout-empty-");
  fs.mkdirSync(path.join(empty, "runtime", "scripts"), { recursive: true });
  const layout = agentPaths.resolveLayout({ scriptDir: path.join(empty, "runtime", "scripts"), noCache: true });
  assert.equal(layout.layout, "not-found");
  assert.equal(layout.layerRoot, null);
  assert.match(layout.diagnostic, /no framework layer directory found/);
  assert.equal(agentPaths.resolveLayerPath("triggers", { scriptDir: path.join(empty, "runtime", "scripts"), noCache: true }), null);
});

test("HL T10: the repository layout still resolves to itself", () => {
  const layout = agentPaths.resolveLayout({ scriptDir: SCRIPTS, noCache: true });
  assert.equal(layout.layout, "repository");
  assert.equal(layout.layerRoot, ROOT);
  assert.ok(fs.existsSync(path.join(layout.layerRoot, "triggers")));
  // and the repo's own router keeps working through the resolver
  const router = require(path.join(SCRIPTS, "route-task.js"));
  const routed = router.resolveVersionRulesFromBaseline(ROOT, ["frontend/react-18", "frontend/react-19"]);
  assert.deepEqual(routed, ["frontend/react"], "the framework repo has no react version → generic family only");
});

// ── T8: payload closure ───────────────────────────────────────────────────

test("HL T8: the runtime payload is closed over relative requires", () => {
  const plan = payload.plan(ROOT);
  assert.deepEqual(plan.missingScripts, [], "the closure must be complete in the repository");
  assert.ok(plan.scripts.length >= plan.entrypoints.length);
  const host = installHost({ react: "^18.3.1" }, { react: "18.3.1" });
  const installedScripts = path.join(host, ".cline", "runtime", "scripts");
  const present = new Set(fs.readdirSync(installedScripts));
  for (const name of present) {
    const source = fs.readFileSync(path.join(installedScripts, name), "utf8");
    for (const match of source.matchAll(/require\(['"]\.\/([^'"]+)['"]\)/g)) {
      const dep = match[1].endsWith(".js") ? match[1] : `${match[1]}.js`;
      assert.ok(present.has(dep), `${name} requires ${dep}, which the installed payload does not contain`);
    }
    // config is required directly in some modules (e.g. validation-intel.js);
    // a missing one breaks the host at require time, not at read time.
    for (const match of source.matchAll(/require\(['"][^'"]*config\/([^'"]+\.json)['"]\)/g)) {
      assert.ok(
        fs.existsSync(path.join(host, ".cline", "runtime", "config", match[1])),
        `${name} requires config/${match[1]}, which the installed payload does not contain`,
      );
    }
  }
  // entrypoints are actually present in the host
  for (const entry of plan.entrypoints) {
    assert.ok(present.has(entry), `entrypoint ${entry} missing from the installed payload`);
  }
});

// ── T5–T7, T9: the installed host, end to end ─────────────────────────────

test("HL T9/T5/T6/T7: clean host runs context, routing and version resolution", () => {
  const host = installHost({ react: "^18.3.1", next: "^15.0.0" }, { react: "18.3.1", next: "15.1.0" });

  // T5 — the previously failing step: the installed context engine must load
  // the host's own layers, not look for them under runtime/.
  const context = runInstalled(host, "context-engine.js", ["fix the react form state", "--project", ".", "--json"]);
  assert.equal(context.status, 0, context.stderr);
  assert.doesNotMatch(context.stderr, /ENOENT/);
  const contextJson = JSON.parse(context.stdout);
  const selected = contextJson.selected || [];
  // rules and policies are reported by the context engine itself; personas are
  // resolved by the router (same split as in a framework checkout)
  for (const kind of ["rules", "policies"]) {
    assert.ok(
      selected.some((entry) => String(entry).startsWith(`${kind}:`)),
      `context engine selected no ${kind} from the installed host`,
    );
  }

  // T6 — the installed router runs, stays version-aware, and loads host personas
  const route = runInstalled(host, "route-task.js", ["fix the react form state"]);
  assert.equal(route.status, 0, route.stderr);
  assert.doesNotMatch(route.stderr, /ENOENT/);
  assert.match(route.stdout, /Primary:/);
  assert.match(route.stdout, /Personas: \S/, "the router must load personas from the installed host");
  assert.match(route.stdout, /personas: [1-9]/, "the estimated slice must include personas");

  // T7 — the installed resolver detects the host's own versions
  const versions = runInstalled(host, "version-resolver.js", [".", "--json"]);
  assert.equal(versions.status, 0, versions.stderr);
  const report = JSON.parse(versions.stdout);
  assert.equal(report.technologies.react.major, 18);
  assert.equal(report.routing.react.ruleFamily, "frontend/react-18");
  assert.equal(report.packageManager, "npm");
});

test("HL T9: a React 19 host routes to the React 19 family on the installed copy", () => {
  const host = installHost({ react: "^19.0.0" }, { react: "19.2.8" }, "react-19-host");
  const versions = runInstalled(host, "version-resolver.js", [".", "--json"]);
  assert.equal(versions.status, 0, versions.stderr);
  const report = JSON.parse(versions.stdout);
  assert.equal(report.technologies.react.major, 19);
  assert.equal(report.routing.react.ruleFamily, "frontend/react-19");
  const route = runInstalled(host, "route-task.js", ["update the react list"]);
  assert.equal(route.status, 0, route.stderr);
});

test("HL T9: a host without react gets generic guidance and no guessed major", () => {
  const host = installHost({}, {}, "no-react-host");
  const versions = runInstalled(host, "version-resolver.js", [".", "--json"]);
  assert.equal(versions.status, 0, versions.stderr);
  const report = JSON.parse(versions.stdout);
  assert.equal(report.technologies.react.status, "absent");
  assert.equal(report.routing.react.status, "unresolved");
  assert.equal(report.routing.react.ruleFamily, "frontend/react");
  const context = runInstalled(host, "context-engine.js", ["tidy a component", "--project", ".", "--json"]);
  assert.equal(context.status, 0, context.stderr);
});
