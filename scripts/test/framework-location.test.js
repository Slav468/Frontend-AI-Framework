// scripts/test/framework-location.test.js — canonical FAIF location without
// hardcoded paths (step 0).
//
// Guarantees locked here:
//   - the host NEVER persists an absolute framework path (portability);
//   - resolution order is deterministic: FAIF_ROOT → FAIF_HOME →
//     framework-location.json (relative locator) → legacy feedback.json →
//     discovery next to the project → null;
//   - the agent bootstrap and the handoff contract carry identity + resolution
//     rules, not machine-specific paths;
//   - a secondary (host-command) agent receives FAIF_ROOT when resolvable.
//
// Run: node --test scripts/test/framework-location.test.js

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const ROOT = path.resolve(__dirname, "..", "..");
const SCRIPTS = path.join(ROOT, "scripts");
const paths = require(path.join(SCRIPTS, "agent-paths.js"));
const adapterRuntime = require(path.join(SCRIPTS, "adapter-runtime.js"));
const hostAdapter = require(path.join(SCRIPTS, "host-agent-adapter.js"));
const runtime = require(path.join(SCRIPTS, "runtime.js"));

const WINDOWS_ABSOLUTE = /[A-Za-z]:[\\/]/;

function tmpDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// A believable FAIF checkout: package name is the only thing discovery and
// the resolver verify.
function fakeFramework(dir, version = "9.9.9") {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "package.json"),
    JSON.stringify({ name: "frontend-ai-framework", version: version }, null, 2) + "\n",
    "utf8",
  );
  return dir;
}

function withEnv(overrides, fn) {
  const saved = {};
  for (const [k, v] of Object.entries(overrides)) {
    saved[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    return fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test("location file stores a relative locator and never an absolute path", () => {
  const tmp = tmpDir("faif-loc-");
  const project = path.join(tmp, "my-project");
  const faif = fakeFramework(path.join(tmp, "faif"));
  fs.mkdirSync(project, { recursive: true });
  const locator = paths.relativeFrameworkLocator(project, faif);
  assert.equal(path.isAbsolute(locator), false, "the stored locator must be relative");
  assert.equal(path.resolve(project, locator), faif, "the relative locator must resolve back to the framework");
  const file = paths.writeFrameworkLocation(project, {
    schemaVersion: 1,
    root: locator,
    resolution: "relative",
    packageName: "frontend-ai-framework",
    version: "9.9.9",
  });
  const text = fs.readFileSync(file, "utf8");
  assert.equal(WINDOWS_ABSOLUTE.test(text), false, "no Windows absolute path may be persisted");
  assert.equal(text.includes(tmp), false, "no machine-specific temp path may be persisted");
});

test("cross-volume installs record no locator instead of an absolute one", () => {
  const tmp = tmpDir("faif-loc-");
  const project = path.join(tmp, "p");
  const locator = paths.relativeFrameworkLocator(project, "Z:\\definitely-not-here");
  // Either "no locator" or a genuinely relative one — never a hardcoded path.
  assert.equal(locator === null || !path.isAbsolute(path.resolve(project, locator)), true);
  const file = paths.writeFrameworkLocation(project, { schemaVersion: 1, root: locator, resolution: locator ? "relative" : "discovery-or-env" });
  assert.equal(WINDOWS_ABSOLUTE.test(fs.readFileSync(file, "utf8")), false);
});

test("resolveFrameworkRoot: FAIF_ROOT wins over the locator file", () => {
  const tmp = tmpDir("faif-loc-");
  const project = path.join(tmp, "proj");
  const envFaif = fakeFramework(path.join(tmp, "env-faif"));
  const fileFaif = fakeFramework(path.join(tmp, "file-faif"));
  fs.mkdirSync(project, { recursive: true });
  paths.writeFrameworkLocation(project, { schemaVersion: 1, root: paths.relativeFrameworkLocator(project, fileFaif), packageName: "frontend-ai-framework" });
  withEnv({ FAIF_ROOT: envFaif, FAIF_HOME: undefined }, () => {
    const resolved = paths.resolveFrameworkRoot(project);
    assert.equal(resolved.root, envFaif);
    assert.equal(resolved.via, "env:FAIF_ROOT");
  });
});

test("resolveFrameworkRoot: relative locator file resolves and verifies", () => {
  const tmp = tmpDir("faif-loc-");
  const project = path.join(tmp, "proj");
  const faif = fakeFramework(path.join(tmp, "faif"), "1.2.3");
  fs.mkdirSync(project, { recursive: true });
  paths.writeFrameworkLocation(project, { schemaVersion: 1, root: paths.relativeFrameworkLocator(project, faif), resolution: "relative", packageName: "frontend-ai-framework", version: "1.2.3" });
  withEnv({ FAIF_ROOT: undefined, FAIF_HOME: undefined }, () => {
    const resolved = paths.resolveFrameworkRoot(project);
    assert.equal(resolved.root, faif);
    assert.equal(resolved.via, "file:framework-location.json");
    assert.equal(resolved.version, "1.2.3");
  });
});

test("resolveFrameworkRoot: legacy feedback.json still works as a fallback", () => {
  const tmp = tmpDir("faif-loc-");
  const project = path.join(tmp, "proj");
  const faif = fakeFramework(path.join(tmp, "faif"));
  fs.mkdirSync(path.join(project, ".faif", "config"), { recursive: true });
  fs.writeFileSync(path.join(project, ".faif", "config", "feedback.json"), JSON.stringify({ schemaVersion: 1, frameworkRoot: faif }) + "\n", "utf8");
  withEnv({ FAIF_ROOT: undefined, FAIF_HOME: undefined }, () => {
    const resolved = paths.resolveFrameworkRoot(project);
    assert.equal(resolved.root, faif);
    assert.equal(resolved.via, "file:feedback.json(legacy)");
  });
});

test("resolveFrameworkRoot: discovers a sibling FAIF checkout", () => {
  const tmp = tmpDir("faif-loc-");
  const project = path.join(tmp, "proj");
  const faif = fakeFramework(path.join(tmp, "faif"));
  fs.mkdirSync(project, { recursive: true });
  withEnv({ FAIF_ROOT: undefined, FAIF_HOME: undefined }, () => {
    const resolved = paths.resolveFrameworkRoot(project);
    assert.equal(resolved.root, faif);
    assert.equal(resolved.via, "discovery:sibling");
  });
});

test("resolveFrameworkRoot: returns null when nothing is configured", () => {
  const project = path.join(tmpDir("faif-loc-none-"), "proj");
  fs.mkdirSync(project, { recursive: true });
  withEnv({ FAIF_ROOT: undefined, FAIF_HOME: undefined }, () => {
    assert.equal(paths.resolveFrameworkRoot(project), null);
  });
});

test("bootstrap states the framework location without machine paths", () => {
  const tmp = tmpDir("faif-loc-");
  const project = path.join(tmp, "proj");
  fs.mkdirSync(project, { recursive: true });
  const result = adapterRuntime.install("cline", project, {
    frameworkInfo: { packageName: "frontend-ai-framework", version: "1.5.2", gitSha: "abcdef1234", locator: "../faif" },
  });
  assert.equal(result.created, true);
  const text = fs.readFileSync(result.file, "utf8");
  assert.match(text, /## Framework location/);
  assert.match(text, /frontend-ai-framework 1\.5\.2/);
  assert.match(text, /FAIF_ROOT/);
  assert.match(text, /Recorded locator: \.\.\/faif/);
  assert.equal(text.includes(tmp), false, "bootstrap must not embed the host path");
  assert.equal(WINDOWS_ABSOLUTE.test(text), false, "bootstrap must not embed an absolute framework path");
});

test("handoff contract names the framework without absolute paths", () => {
  const text = runtime.renderHandoff({
    task: "do something",
    route: {},
    context: {},
    framework: { package: "frontend-ai-framework", version: "1.5.2", resolvedVia: "not-configured", locator: null },
    risk: {},
    impact: {},
    constraints: {},
  });
  assert.match(text, /## Framework/);
  assert.match(text, /frontend-ai-framework 1\.5\.2/);
  assert.match(text, /not-configured/);
  assert.equal(WINDOWS_ABSOLUTE.test(text), false, "handoff must not carry an absolute framework path");
});

test("a secondary host-command agent receives FAIF_ROOT when resolvable", () => {
  const tmp = tmpDir("faif-loc-");
  const project = path.join(tmp, "proj");
  const faif = fakeFramework(path.join(tmp, "faif"));
  fs.mkdirSync(project, { recursive: true });
  paths.writeFrameworkLocation(project, { schemaVersion: 1, root: paths.relativeFrameworkLocator(project, faif), resolution: "relative", packageName: "frontend-ai-framework" });
  withEnv({ FAIF_ROOT: undefined, FAIF_HOME: undefined }, () => {
    const result = hostAdapter.runHostAgent({
      command: "node -p \"process.env.FAIF_ROOT || 'unset'\"",
      task: "noop",
      project: project,
      handoff: "",
      timeoutMs: 30000,
    });
    assert.equal(result.status, "PASS", result.stderr);
    assert.equal(result.stdout.trim(), faif);
    assert.equal(result.framework.resolvedVia, "file:framework-location.json");
  });
});

test("a secondary agent gets no FAIF_ROOT when nothing resolves (honest NOT CONFIGURED)", () => {
  const project = path.join(tmpDir("faif-loc-none-"), "proj");
  fs.mkdirSync(project, { recursive: true });
  withEnv({ FAIF_ROOT: undefined, FAIF_HOME: undefined }, () => {
    const result = hostAdapter.runHostAgent({
      command: "node -p \"process.env.FAIF_ROOT || 'unset'\"",
      task: "noop",
      project: project,
      handoff: "",
      timeoutMs: 30000,
    });
    assert.equal(result.status, "PASS", result.stderr);
    assert.equal(result.stdout.trim(), "unset");
    assert.equal(result.framework.resolvedVia, "not-configured");
  });
});
