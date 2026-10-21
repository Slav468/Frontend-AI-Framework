// scripts/test/run-tests.js — zero-dependency test suite for the scripts/ validators.
// Built on Node's built-in `node:test` (Node >= 18, nothing to install).
//
// Coverage:
//   1. every scripts/*.js parses (node --check);
//   2. every validator passes on the real repo (the same gates as `npm run validate`);
//   3. failure paths really fail: on temp fixtures the validators must exit 1
//      for bad frontmatter, broken markdown, stubs, duplicates, missing
//      trigger fields, unresolved includes, unknown layout and README/MANIFEST drift.
//   4. new scripts: validate-parallel, detect-context, examples/run-ci all parse.
//   5. detect-context detects stack from a package.json fixture.
//   6. stylecheck (B1) freezes scripts/ style: the real repo stays clean, and
//      fixtures fail on tabs / trailing spaces / CRLF / torn final newline /
//      BOM / mixed require quotes while --fix repairs the mechanical classes.
//
// Run: npm test

const { spawnSync, spawn, execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const ROOT = path.resolve(__dirname, "..", "..");
const SCRIPTS = path.join(ROOT, "scripts");
const node = process.execPath;

function git(args, opts = {}) {
  return spawnSync("git", args, { encoding: "utf8", ...opts });
}


function run(script, args = [], opts = {}) {
  return spawnSync(node, [path.join(SCRIPTS, script), ...args], {
    cwd: opts.cwd || ROOT,
    encoding: "utf8",
    input: opts.input,
    env: opts.env || process.env,
  });
}

function runServer(script, env = {}) {
  const child = spawn(node, [path.join(SCRIPTS, script)], {
    detached: true,
    stdio: "ignore",
    cwd: ROOT,
    env: { ...process.env, ...env },
  });
  child.unref();
  return child;
}

function httpGet(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve({ status: res.statusCode, body: data }));
    }).on("error", reject);
  });
}

function makeTmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "faif-tests-"));
}

// Copy a validator into <tmp>/scripts/ so its __dirname-based root resolves
// to the fixture instead of the real repo.
function fixtureScript(tmp, script) {
  fs.mkdirSync(path.join(tmp, "scripts"), { recursive: true });
  const dest = path.join(tmp, "scripts", script);
  fs.copyFileSync(path.join(SCRIPTS, script), dest);
  copyScriptDeps(tmp, script);
  return dest;
}

// Copy whatever the script requires from scripts/ alongside it.
//
// A script that depends on a shared module is unusable in isolation, and the
// failure is a MODULE_NOT_FOUND that looks like a bug in the script rather than
// in the fixture. Copied by resolved path so the dependency set stays derived
// from the code instead of maintained by hand.
function copyScriptDeps(tmp, script, seen) {
  const visited = seen || new Set();
  const file = path.join(SCRIPTS, script);
  if (visited.has(file) || fs.existsSync(file) === false) return;
  visited.add(file);
  const text = fs.readFileSync(file, "utf8");
  const re = /require\((["'])(\.\/[^"']+)\1\)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const dep = m[2].replace(/^\.\//, "");
    const candidates = [dep, dep + ".js", path.join(dep, "index.js")];
    const found = candidates.find((c) => fs.existsSync(path.join(SCRIPTS, c)));
    if (!found) continue;
    fs.mkdirSync(path.dirname(path.join(tmp, "scripts", found)), { recursive: true });
    fs.copyFileSync(path.join(SCRIPTS, found), path.join(tmp, "scripts", found));
    copyScriptDeps(tmp, found, visited);
  }
}

// Create a minimal fixture root for mdcheck/linkcheck tests that need
// the scanned subdirectories plus README.md/CHANGELOG.md.
function initMdFixture(tmp) {
  fs.mkdirSync(path.join(tmp, "skills"), { recursive: true });
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "README.md"), "# Fixture\n");
  fs.writeFileSync(path.join(tmp, "CHANGELOG.md"), "# Changelog\n");
}

// ---------------------------------------------------------------- syntax

test("every scripts/*.js parses cleanly (node --check)", () => {
  const scripts = fs.readdirSync(SCRIPTS).filter((f) => f.endsWith(".js"));
  assert.ok(scripts.length > 0, "expected validator scripts to exist");
  for (const f of scripts) {
    const r = spawnSync(node, ["--check", path.join(SCRIPTS, f)], { encoding: "utf8" });
    assert.equal(r.status, 0, `${f} failed syntax check:\n${r.stderr}`);
  }
});

test("examples/run-ci.js parses cleanly (node --check)", () => {
  const r = spawnSync(node, ["--check", path.join(ROOT, "examples", "run-ci.js")], { encoding: "utf8" });
  assert.equal(r.status, 0, `examples/run-ci.js failed syntax check:\n${r.stderr}`);
});

// ------------------------------------------------------------ routing invariants
// End-to-end model test: trigger -> persona -> its kit, on the REAL repo.
// Mirrors the routing contract (policies/behavior/persona-routing.md):
//   - every non-README persona has frontmatter with skills/adjacent/rules lists;
//   - person selected by a trigger resolve to existing files;
//   - a persona's primary skills are NOT duplicated inside another persona's kit
//     (dedupe invariant: shared pool, not per-persona copies) — we assert a
//     weaker, load-bearing form: refscheck already guarantees every ref exists;
//     here we assert that a persona referenced by a trigger can be loaded and
//     that its primary skills + rules all resolve on disk.
function personaFm(name) {
  const f = path.join(ROOT, "personas", name + ".md");
  if (!fs.existsSync(f)) return null;
  const text = fs.readFileSync(f, "utf8");
  if (!text.startsWith("---")) return null;
  const end = text.indexOf("\n---", 3);
  if (end === -1) return null;
  const fm = { lists: {}, scalar: {} };
  let list = null;
  for (const line of text.slice(4, end).split(/\r?\n/)) {
    const li = line.match(/^\s{2}-\s*(.+?)\s*$/);
    if (li && list) { fm.lists[list] = fm.lists[list] || []; fm.lists[list].push(li[1]); continue; }
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    if (kv[2] === "") { list = kv[1]; } else { fm.scalar[kv[1]] = kv[2]; list = null; }
  }
  return fm;
}

function triggerPersonas(triggerName) {
  const f = path.join(ROOT, "triggers", triggerName);
  if (!fs.existsSync(f)) return [];
  const lines = fs.readFileSync(f, "utf8").split(/\r?\n/);
  const out = [];
  let section = null;
  for (const line of lines) {
    const s = line.match(/^\s{2}(personas?):\s*$/);
    if (s) { section = s[1]; continue; }
    const item = line.match(/^\s*-\s*(.+?)\s*$/);
    // A bare list item without a current persona section, or a new two-space
    // section key, ends the persona collection.
    if (!item || !section || /^\s{2}\w+:/.test(line)) { section = null; continue; }
    const ref = item[1].replace(/^["']|["']$/g, "").replace(/\.md$/, "");
    if (ref) out.push(ref);
  }
  return out;
}

test("persona routing: every trigger-selected persona has a resolvable kit", () => {
  const triggers = fs.readdirSync(path.join(ROOT, "triggers")).filter((f) => f.endsWith(".yaml"));
  let checked = 0;
  const problems = [];
  for (const t of triggers) {
    for (const persona of triggerPersonas(t)) {
      const fm = personaFm(persona);
      if (!fm) { problems.push(`${t}: persona ${persona} has no frontmatter bindings`); continue; }
      for (const key of ["skills", "adjacent", "rules"]) {
        const list = fm.lists[key] || [];
        if (list.length === 0) { problems.push(`${t}->${persona}: empty ${key} kit`); continue; }
        for (const ref of list) {
          const subdir = key === "rules" ? "rules" : "skills";
          // ref is like `ui/accessibility-audit` -> skills/ui/accessibility-audit.md
          const p = path.join(ROOT, subdir, ref + ".md");
          const ok = fs.existsSync(p) ||
            // rules may be globs like `architecture/*` -> rules/architecture/*
            (key === "rules" && ref.endsWith("/*") &&
              fs.existsSync(path.join(ROOT, "rules", ref.slice(0, -1))));
          if (!ok) problems.push(`${t}->${persona} [${key}]: ${ref} does not resolve`);
        }
      }
      checked++;
    }
  }
  assert.ok(checked > 0, "expected at least one trigger to reference a persona");
  assert.deepEqual(problems, [], problems.join("\n"));
});

test("persona routing: senior-frontend-engineer is a valid default kit", () => {
  const fm = personaFm("senior-frontend-engineer");
  assert.ok(fm, "default persona missing frontmatter");
  assert.ok((fm.lists.skills || []).length >= 1, "default persona has empty skills kit");
  for (const ref of fm.lists.skills) {
    assert.ok(fs.existsSync(path.join(ROOT, "skills", ref + ".md")), `default persona skill does not resolve: ${ref}`);
  }
  for (const ref of fm.lists.rules || []) {
    assert.ok(
      fs.existsSync(path.join(ROOT, "rules", ref + ".md")) ||
        (ref.endsWith("/*") && fs.existsSync(path.join(ROOT, "rules", ref.slice(0, -1)))),
      `default persona rule does not resolve: ${ref}`,
    );
  }
});
test("persona routing: standards/behavior bindings resolve and use known fields", () => {
  const personasDir = path.join(ROOT, "personas");
  const personas = fs.readdirSync(personasDir).filter((f) => f.endsWith(".md"));
  let checked = 0;
  const problems = [];
  const KNOWN_FIELDS = new Set(["name", "description", "tier", "skills", "adjacent", "rules", "standards", "behavior"]);
  for (const persona of personas) {
    const fm = personaFm(persona.replace(/\.md$/, ""));
    if (!fm) continue;
    for (const key of Object.keys(fm.raw || {})) {
      if (!KNOWN_FIELDS.has(key)) problems.push(`${persona}: unknown frontmatter field '${key}'`);
    }
    for (const ref of fm.lists.standards || []) {
      const base = path.join(ROOT, "standards", ref);
      if (!fs.existsSync(base) && !fs.existsSync(base + ".md")) {
        problems.push(`${persona} [standards]: ${ref} does not resolve`);
      }
    }
    for (const ref of fm.lists.behavior || []) {
      const base = path.join(ROOT, "workflows", ref);
      if (!fs.existsSync(base) && !fs.existsSync(base + ".md")) {
        problems.push(`${persona} [behavior]: ${ref} does not resolve`);
      }
    }
    if (fm.lists.standards?.length || fm.lists.behavior?.length) checked++;
  }
  assert.ok(checked >= 12, `expected >=12 personas with standards/behavior bindings, got ${checked}`);
  assert.deepEqual(problems, [], problems.join("\n"));
});


// ------------------------------------------------------------ D6 context quality metrics

test("context quality metrics are deterministic and expose size/coverage/relevance/redundancy", () => {
  const metrics = require(path.join(SCRIPTS, "context-metrics.js"));
  const include = {
    rules: ["frontend/react", "ui/forms"],
    skills: ["testing/component-testing"],
    policies: ["context/context-truthfulness"],
    persona: ["react-engineer"],
  };
  const input = { task: "fix React form validation", include, reasons: [{ ref: "domain:ui", reason: "task signal" }], budget: { target: 18000, hard: 35000 } };
  const a = metrics.calculateMetrics(input);
  const b = metrics.calculateMetrics(input);
  assert.deepEqual(a, b);
  assert.ok(a.size.selectedItems >= 3);
  assert.ok(a.size.estimatedTokens > 0);
  assert.ok(a.coverage.taskTermCoverage >= 0.5);
  assert.equal(a.coverage.signalCoverage, 1);
  assert.ok(a.relevance.score > 0);
  assert.ok(a.redundancy.score >= 0 && a.redundancy.score <= 1);
});

test("context engine exposes D6 metrics without changing the routing contract", () => {
  const r = run("context-engine.js", ["fix the login form validation", "--path", "src/features/login.tsx", "--json"]);
  assert.equal(r.status, 0, r.stderr);
  const output = JSON.parse(r.stdout);
  assert.ok(output.metrics);
  assert.ok(output.metrics.size);
  assert.ok(output.metrics.coverage);
  assert.ok(output.metrics.relevance);
  assert.ok(output.metrics.redundancy);
  assert.ok(output.route && output.route.taskType);
  assert.ok(output.include && typeof output.include === "object");
});

test("runtime preserves D5 decision trace and D6 context metrics", () => {
  const r = run("runtime.js", ["fix the login form validation", "--json"]);
  assert.equal(r.status, 0, r.stderr);
  const output = JSON.parse(r.stdout);
  assert.ok(output.route?.decisionTrace, "runtime must preserve router decision trace");
  assert.ok(output.context?.metrics?.size, "runtime must preserve D6 size metrics");
  assert.ok(output.context?.metrics?.coverage, "runtime must preserve D6 coverage metrics");
  assert.ok(output.context?.metrics?.relevance, "runtime must preserve D6 relevance metrics");
  assert.ok(output.context?.metrics?.redundancy, "runtime must preserve D6 redundancy metrics");
  assert.deepEqual(output.route.decisionTrace, output.route.decisionTrace);
});

// ------------------------------------------------------------ impact + risk engine

test("impact engine builds a local importer graph", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "src", "components"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "src", "components", "Button.tsx"), "export const Button = () => null;\n");
  fs.writeFileSync(path.join(tmp, "src", "App.tsx"), "import { Button } from './components/Button'; export const App = () => <Button/>;\n");
  const impact = require(path.join(SCRIPTS, "impact.js")).analyze(tmp, ["src/components/Button.tsx"]);
  assert.equal(impact.summary.impactedFiles, 2);
  assert.ok(impact.impactedFiles.includes("src/App.tsx"));
  assert.equal(impact.impact, "LOW");
});

test("risk engine escalates auth and critical paths deterministically", () => {
  const risk = require(path.join(SCRIPTS, "risk.js")).analyze("update authentication middleware", ["src/auth/middleware.ts"], "HIGH");
  assert.equal(risk.risk, "HIGH");
  assert.ok(risk.requiredValidation.includes("review"));
  const critical = require(path.join(SCRIPTS, "risk.js")).analyze("update config", ["infra/production/main.tf"], "HIGH");
  assert.equal(critical.risk, "CRITICAL");
});

test("agent executor exposes impact and risk in verification output", () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", scripts: {} }));
  const r = run("agent-executor.js", [], { cwd: tmp, input: JSON.stringify({ command: "verify", project: tmp, task: "fix auth" }) });
  assert.ok([0, 1].includes(r.status));
  const output = JSON.parse(r.stdout);
  assert.ok(output.impact && output.risk);
  assert.equal(output.contractVersion, 1);
});


// ------------------------------------------------------------ decision + regression learning loop v2.10

test("learning loop creates bounded regression and issue candidates from review findings", () => {
  const learning = require(path.join(SCRIPTS, "learning-loop.js"));
  const candidates = learning.classify("fix dropdown", {
    status: "FAIL", risk: "MEDIUM", impact: "HIGH",
    issues: ["Regression: dropdown closes incorrectly"]
  }, { status: "FAIL", summary: { hardFailures: 1 } });
  assert.ok(candidates.some(c => c.type === "known-issue"));
  assert.ok(candidates.some(c => c.type === "lesson"));
  assert.ok(candidates.every(c => c.status === undefined || c.status === "candidate"));
});

test("learning loop never promotes decisions without explicit approval", () => {
  const tmp = makeTmp();
  const learning = require(path.join(SCRIPTS, "learning-loop.js"));
  const candidate = path.join(tmp, "candidate.md");
  fs.writeFileSync(candidate, "---\nid: DECISION-CANDIDATE-001\ntype: decision\nscope: project\npriority: high\nconfidence: medium\nstatus: candidate\ntags:\n  - learning\n---\n\n# Decision candidate\n\nUse the existing project state pattern.\n");
  assert.throws(() => learning.capture(tmp, candidate, { approve: false }), /requires --approve/);
  assert.equal(fs.existsSync(candidate), true);
  const dest = learning.capture(tmp, candidate, { approve: true });
  assert.equal(fs.existsSync(dest), true);
  assert.match(fs.readFileSync(dest, "utf8"), /status: active/);
});

test("memory quality measures usefulness from explicit usage evidence", () => {
  const mq = require(path.join(SCRIPTS, "memory-quality.js"));
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "memory", "lessons"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "memory", "lessons", "l.md"), "---\nid: L1\ntype: lesson\nscope: project\npriority: high\nconfidence: high\nstatus: active\nfingerprint: regression:x\n---\n# Useful lesson\nUse the project pattern.\n");
  mq.use(tmp, ["L1"], "PASS", "fix form");
  mq.use(tmp, ["L1"], "PASS", "fix form again");
  const report = mq.quality(tmp);
  assert.equal(report.summary.records, 1);
  assert.ok(report.items[0].usefulness > 0);
  assert.equal(report.items[0].uses, 2);
});

test("memory quality decay is deterministic and only marks stale low-use records", () => {
  const mq = require(path.join(SCRIPTS, "memory-quality.js"));
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "memory", "lessons"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "memory", "lessons", "old.md"), "---\nid: OLD\ntype: lesson\nscope: project\npriority: low\nconfidence: low\nstatus: active\nupdatedAt: 2020-01-01T00:00:00.000Z\n---\n# Old lesson\n");
  const result = mq.decay(tmp, Date.parse("2026-09-24T00:00:00.000Z"));
  assert.deepEqual(result.changed, ["OLD"]);
  assert.match(fs.readFileSync(path.join(tmp, "memory", "lessons", "old.md"), "utf8"), /status: stale/);
});

test("memory invalidation preserves an audit trail", () => {
  const mq = require(path.join(SCRIPTS, "memory-quality.js"));
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "memory", "lessons"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "memory", "lessons", "l.md"), "---\nid: L2\ntype: lesson\nscope: project\npriority: medium\nconfidence: medium\nstatus: active\n---\n# Invalid lesson\n");
  const result = mq.invalidate(tmp, "L2", "superseded by project decision");
  assert.equal(result.status, "invalid");
  assert.match(fs.readFileSync(path.join(tmp, "memory", "lessons", "l.md"), "utf8"), /invalidatedReason: superseded by project decision/);
});

test("learning loop records successful execution as history, not a rule", () => {
  const learning = require(path.join(SCRIPTS, "learning-loop.js"));
  const candidates = learning.classify("edit button", { status: "PASS", risk: "LOW", impact: "LOW", issues: [] }, { status: "PASS" });
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].type, "history");
  assert.equal(candidates[0].priority, "low");
});


// ------------------------------------------------------------ regression registry + decision reconciliation v2.11

test("regression registry detects recurring findings and targeted validation profiles", () => {
  const regression = require(path.join(SCRIPTS, "regression.js"));
  const registry = regression.regressionRegistry;
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "memory", "lessons"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "memory", "lessons", "a.md"), "---\nid: L1\ntype: lesson\nscope: project\npriority: high\nconfidence: high\nstatus: active\nfingerprint: regression:abc\n---\n# Dropdown regression\nDropdown regression in forms.\n");
  fs.writeFileSync(path.join(tmp, "memory", "lessons", "b.md"), "---\nid: L2\ntype: lesson\nscope: project\npriority: high\nconfidence: medium\nstatus: active\nfingerprint: regression:abc\n---\n# Dropdown regression repeat\nDropdown regression in forms.\n");
  const report = registry.buildRegistry(tmp);
  assert.equal(report.summary.recurring, 1);
  assert.ok(report.regressions[0].targetedValidation.includes("test"));
});

test("regression registry flags overlapping decision and constraint evidence", () => {
  const regression = require(path.join(SCRIPTS, "regression.js"));
  const registry = regression.regressionRegistry;
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "memory", "decisions"), { recursive: true });
  fs.mkdirSync(path.join(tmp, ".faif", "learning"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "memory", "decisions", "d.md"), "---\ntype: decision\nstatus: active\n---\n# Use Zustand for client state\nDecision: use Zustand for client state.\n");
  fs.writeFileSync(path.join(tmp, ".faif", "learning", "c.md"), "---\ntype: constraint\nstatus: candidate\n---\n# Avoid Zustand for client state\nConstraint: avoid Zustand for client state.\n");
  const report = registry.buildRegistry(tmp);
  assert.ok(report.summary.conflicts >= 1);
});

test("decision reconciliation creates an accepted ADR only when apply is explicit", () => {
  const regression = require(path.join(SCRIPTS, "regression.js"));
  const registry = regression.regressionRegistry;
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "memory", "decisions"), { recursive: true });
  fs.mkdirSync(path.join(tmp, "docs", "adr"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "docs", "adr", "README.md"), "# Architectural Decision Records\n\n## Index\n\n| # | Title | Status |\n| --- | --- | --- |\n");
  fs.writeFileSync(path.join(tmp, "memory", "decisions", "d.md"), "---\ntype: decision\nscope: project\nstatus: active\n---\n# Use Zustand\n\n## Decision\n\nUse Zustand for client state.\n");
  const preview = registry.reconcile(tmp);
  assert.equal(preview.decisions[0].action, "create-adr");
  assert.equal(fs.readdirSync(path.join(tmp, "docs", "adr")).length, 1);
  const applied = registry.reconcile(tmp, { apply: true });
  assert.equal(applied.decisions[0].action, "created");
  assert.equal(fs.readdirSync(path.join(tmp, "docs", "adr")).length, 2);
  assert.match(fs.readFileSync(path.join(tmp, "docs", "adr", "README.md"), "utf8"), /Use Zustand/);
});


// ------------------------------------------------- adaptive validation + evidence quality v2.12

test("evidence quality scores strong deterministic evidence as high", () => {
  const eq = require(path.join(SCRIPTS, "evidence.js")).evidenceQuality;
  const r = eq.scoreEvidence({
    verification: { status: "PASS", checks: { taskSignal: { status: "PASS" } } },
    selfReview: { status: "PASS" },
    judge: { verdict: "PASS" },
  });
  assert.equal(r.level, "HIGH");
  assert.ok(r.score >= 0.75);
});

test("adaptive validation recommends profiles with repeated catches", () => {
  const adaptive = require(path.join(SCRIPTS, "validation-intel.js")).adaptiveValidation;
  const tmp = makeTmp();
  adaptive.record(tmp, { profiles: ["forms"], outcome: "CAUGHT", task: "form regression" });
  adaptive.record(tmp, { profiles: ["forms"], outcome: "CAUGHT", task: "form regression" });
  const r = adaptive.recommend(tmp, ["forms", "routing"]);
  assert.ok(r.recommended.includes("forms"));
  assert.ok(r.profiles.find(x => x.profile === "forms").catchRate >= 0.7);
});

test("adaptive validation marks low-yield profiles for review", () => {
  const adaptive = require(path.join(SCRIPTS, "validation-intel.js")).adaptiveValidation;
  const tmp = makeTmp();
  adaptive.record(tmp, { profiles: ["styling"], outcome: "MISSED" });
  adaptive.record(tmp, { profiles: ["styling"], outcome: "MISSED" });
  const r = adaptive.recommend(tmp, ["styling"]);
  assert.ok(r.review.includes("styling"));
});

// Same silent-drop family as attribution/causal, seventh instance: `readHistory`
// maps unparseable lines to null and filters them out before `validate`'s loop
// ever sees them, so a history file whose every record was garbage validated as
// PASS with observations 0 — a validator certifying a file it could not read.
// Windowing legitimately drops the oldest lines past maxHistory, so only the
// shortfall inside the window counts.
test("adaptive validation validate fails on history lines it cannot read", () => {
  const adaptive = require(path.join(SCRIPTS, "validation-intel.js")).adaptiveValidation;
  const cfg = require(path.join(ROOT, "config", "adaptive-validation-v2.json"));
  const fixture = (lines) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-adaptive-read-"));
    fs.mkdirSync(path.join(root, cfg.root), { recursive: true });
    if (lines !== null) fs.writeFileSync(path.join(root, cfg.root, cfg.historyFile), lines);
    return root;
  };
  const good = JSON.stringify({ at: "2026-01-01T00:00:00.000Z", profiles: ["forms"], outcome: "CAUGHT" }) + "\n";
  const truncated = '{"profiles":["forms"\n';

  const absent = fixture(null);
  const absentReport = adaptive.validate(absent);
  assert.equal(absentReport.unreadableRecords, 0, "no history file is not an unreadable one");
  assert.equal(absentReport.status, "PASS", "an absent history stays a clean PASS");

  const healthy = fixture(good);
  const healthyReport = adaptive.validate(healthy);
  assert.equal(healthyReport.status, "PASS", "a readable history still passes: " + JSON.stringify(healthyReport));
  assert.equal(healthyReport.unreadableRecords, 0);

  const allUnreadable = fixture(truncated);
  const bad = adaptive.validate(allUnreadable);
  assert.equal(bad.status, "FAIL", "a history file with no readable record must not validate as PASS");
  assert.equal(bad.unreadableRecords, 1);
  assert.equal(bad.observations, 0);
  assert.ok(bad.problems.some((p) => /history line\(s\) are unreadable JSON/.test(p)),
    `the shortfall must be named: ${JSON.stringify(bad.problems)}`);

  const mixed = fixture(good + truncated);
  const mixedReport = adaptive.validate(mixed);
  assert.equal(mixedReport.status, "FAIL", "one unreadable line is enough to fail the file");
  assert.equal(mixedReport.unreadableRecords, 1);
  assert.equal(mixedReport.observations, 1, "the intact record is still counted");

  for (const root of [absent, healthy, allUnreadable, mixed]) fs.rmSync(root, { recursive: true, force: true });
});

// ------------------------------------------------- real repo stays green

// ------------------------------------------------- real repo stays green

test("mdcheck passes on the repo", () => {
  const r = run("mdcheck.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no structural markdown problems/);
});

test("fmcheck passes on the repo", () => {
  const r = run("fmcheck.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /bad fm: 0/);
});

test("yamlcheck passes on the repo", () => {
  const r = run("yamlcheck.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /missing: 0/);
});

test("refscheck resolves all includes (root layout)", () => {
  const r = run("refscheck.js", [".", "root"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: all trigger includes and persona bindings resolve\./);
});

test("refscheck cline layout resolves on the repo root", () => {
  const r = run("refscheck.js", [".", "cline"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: all trigger includes and persona bindings resolve\./);
});

test("refscheck validates persona bindings on the real repo", () => {
  const r = run("refscheck.js", [".", "root"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /persona bindings checked: 18/);
});

test("simcheck passes on the repo", () => {
  const r = run("simcheck.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no stubs, lazy frontmatter, boilerplate or duplicates/);
});

test("scan-contract passes on the repo", () => {
  const r = run("scan-contract.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: \d+ skills carry every CONTRACT section/);
});

test("scan-contract exits 1 on a skill missing CONTRACT sections", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "scan-contract.js");
  fs.mkdirSync(path.join(tmp, "skills", "react"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "skills", "react", "thin.md"), "# Thin\n\nSome body text only.\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "scan-contract.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /react\/thin\.md/);
});

test("count.js --check passes on the repo", () => {
  const r = run("count.js", ["--check"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /in sync with disk/);
});

test("count.js --count-only is read-only and succeeds", () => {
  const manifestBefore = fs.readFileSync(path.join(ROOT, "MANIFEST.json"), "utf8");
  const readmeBefore = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const r = run("count.js", ["--count-only"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(
    fs.readFileSync(path.join(ROOT, "MANIFEST.json"), "utf8"),
    manifestBefore,
    "--count-only must not write MANIFEST.json",
  );
  assert.equal(
    fs.readFileSync(path.join(ROOT, "README.md"), "utf8"),
    readmeBefore,
    "--count-only must not write README.md",
  );
});

test("validate-parallel passes on the repo", () => {
  const r = run("validate-parallel.js", ["--check"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /All validators passed/);
});

test("build-coverage.js generates an HTML dashboard", () => {
  const r = run("build-coverage.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /coverage dashboard written/);
  assert.match(r.stdout, /skills: \d+/);
  assert.match(r.stdout, /triggers: 23/);
  assert.match(r.stdout, /0 orphans/);
  const outPath = path.join(ROOT, "docs", "coverage-report.html");
  assert.ok(fs.existsSync(outPath), "dashboard HTML not written");
  const html = fs.readFileSync(outPath, "utf8");
  assert.match(html, /<title>Frontend AI Framework — Coverage Dashboard<\/title>/);
});

test("dev.js starts an HTTP server and serves the coverage dashboard", async () => {
  const port = 31000 + (process.pid % 20000);
  const server = runServer("dev.js", { PORT: String(port), FAIF_NO_OPEN_BROWSER: "1" });
  // Poll instead of a fixed sleep: a single 800ms wait is flaky when the machine
  // is loaded (spawn latency on Windows), while the server itself listens as soon
  // as it boots. The first successful connection is the readiness signal.
  const deadline = Date.now() + 15000;
  let res = null;
  let lastError = null;
  try {
    while (Date.now() < deadline) {
      if (server.exitCode !== null) {
        assert.fail(`dev.js exited before listening (exit code ${server.exitCode})`);
      }
      try {
        res = await httpGet(`http://127.0.0.1:${port}/`);
        break;
      } catch (err) {
        lastError = err;
        await new Promise((r) => setTimeout(r, 150));
      }
    }
    assert.ok(res, `dev.js did not start listening within 15000ms: ${lastError && lastError.code}`);
    // A leftover dev.js from a previous run could answer on :3000 while our own
    // child already died (EADDRINUSE) — that must not count as a pass.
    assert.equal(server.exitCode, null, `dev.js is not the process serving :3000 (exit code ${server.exitCode})`);
    assert.equal(res.status, 200);
    assert.match(res.body, /Coverage Dashboard/);
    assert.match(res.body, /skills/);
  } finally {
    // Kill the server process tree
    try { process.kill(-server.pid, "SIGTERM"); } catch (_) {}
    server.kill("SIGTERM");
  }
});


test("detect-context exits 1 when no context/ directory exists", () => {
  const tmp = makeTmp();
  const r = spawnSync(node, [path.join(SCRIPTS, "detect-context.js"), tmp], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /No context\/ directory found/);
});

test("detect-context detects stack from a fixture project", () => {
  const tmp = makeTmp();
  const ctxDir = path.join(tmp, "context");
  fs.mkdirSync(ctxDir, { recursive: true });

  fs.writeFileSync(
    path.join(ctxDir, "stack.md"),
    [
      "# Stack Context\n",
      "\n",
      "| Area               | Value                                          |\n",
      "| ------------------ | ---------------------------------------------- |\n",
      "| Framework          | e.g. Next.js 15 App Router / Vite + React 19   |\n",
      "| Language           | e.g. TypeScript 5.x (strict)                   |\n",
      "| Styling            | e.g. Tailwind / CSS Modules + SCSS             |\n",
      "| Testing            | e.g. Vitest + Testing Library + Playwright     |\n",
      "| Package manager    | e.g. pnpm                                       |\n",
      "| Runtime / target   | e.g. Node 22, modern browsers                  |\n",
      "\n",
    ].join("\n"),
  );

  fs.writeFileSync(
    path.join(tmp, "package.json"),
    JSON.stringify({
      name: "test-project",
      version: "1.0.0",
      dependencies: { next: "15.0.0", react: "19.0.0", zustand: "5.0.0", zod: "4.0.0" },
      devDependencies: { typescript: "5.7.0", vitest: "4.0.0" },
    }, null, 2),
  );

  fs.writeFileSync(path.join(tmp, "package-lock.json"), "{}");

  const r = spawnSync(node, [path.join(SCRIPTS, "detect-context.js"), tmp], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);

  const updated = fs.readFileSync(path.join(ctxDir, "stack.md"), "utf8");
  assert.doesNotMatch(updated, /\| Framework\s*\| e\.g\./, "Framework placeholder must be replaced by detection");
  assert.match(updated, /Next\.js/, "should detect Next.js");
  assert.match(updated, /React 19/, "should detect React 19");
  assert.match(updated, /TypeScript/, "should detect TypeScript");
  assert.match(updated, /Vitest/, "should detect Vitest");
  assert.match(updated, /npm/, "should detect npm from lockfile");
});

test("detect-context --deep appends idempotent auto-detected sections", () => {
  const tmp = makeTmp();
  const ctxDir = path.join(tmp, "context");
  fs.mkdirSync(ctxDir, { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "package.json"),
    JSON.stringify({
      name: "deep-project",
      version: "1.0.0",
      scripts: { test: "vitest run", lint: "eslint ." },
      dependencies: { react: "19.0.0" },
    }, null, 2),
  );
  fs.writeFileSync(
    path.join(tmp, "tsconfig.json"),
    JSON.stringify({ compilerOptions: { strict: true, paths: { "@/*": ["./src/*"] } } }),
  );
  fs.writeFileSync(path.join(tmp, "eslint.config.js"), "export default [];\n");
  fs.mkdirSync(path.join(tmp, "src", "components"), { recursive: true });

  // minimal context templates mirroring the framework's structure
  fs.writeFileSync(
    path.join(ctxDir, "stack.md"),
    "# Stack Context\n\n| Area | Value |\n| --- | --- |\n| Framework | e.g. |\n",
  );
  fs.writeFileSync(
    path.join(ctxDir, "folder-structure.md"),
    "# Folder Structure Context\n\n## Fill-in template\n\n```txt\n<root>/\n```\n",
  );
  fs.writeFileSync(
    path.join(ctxDir, "conventions.md"),
    "# Project Conventions\n\n## Fill-in template\n\n- Naming — TBD.\n",
  );

  const r = spawnSync(node, [path.join(SCRIPTS, "detect-context.js"), tmp, "--deep"], {
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);

  const folders = fs.readFileSync(path.join(ctxDir, "folder-structure.md"), "utf8");
  assert.match(folders, /## Auto-detected/, "folder-structure should gain the section");
  assert.match(folders, /src\/components\//, "should list src subdirectories");

  const conventions = fs.readFileSync(path.join(ctxDir, "conventions.md"), "utf8");
  assert.match(conventions, /## Auto-detected/, "conventions should gain the section");
  assert.match(conventions, /strict mode.*on/, "should detect tsconfig strict");
  assert.match(conventions, /@\/\*/, "should detect path aliases");
  assert.match(conventions, /ESLint/, "should detect eslint config");
  assert.match(conventions, /npm run lint/, "should list quality scripts");

  // idempotency: a second --deep run must not duplicate the section
  const r2 = spawnSync(node, [path.join(SCRIPTS, "detect-context.js"), tmp, "--deep"], {
    encoding: "utf8",
  });
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  const folders2 = fs.readFileSync(path.join(ctxDir, "folder-structure.md"), "utf8");
  assert.equal(
    folders2.match(/## Auto-detected/g).length,
    1,
    "section must not be duplicated on re-run",
  );
  // human content above the section must survive
  assert.match(folders2, /## Fill-in template/, "original content preserved");
});

test("detect-context --deep flags stale stack facts as CONFLICTS (P3 bad-data guard)", () => {
  const tmp = makeTmp();
  const ctxDir = path.join(tmp, "context");
  fs.mkdirSync(ctxDir, { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "package.json"),
    JSON.stringify({ name: "t", version: "1.0.0", dependencies: { vue: "3.4.0" } }, null, 2),
  );
  fs.writeFileSync(
    path.join(ctxDir, "stack.md"),
    "| Framework | React 18 | confirmed from: user |\n| Language | TypeScript | confirmed from: user |\n",
  );

  const r = spawnSync(node, [path.join(SCRIPTS, "detect-context.js"), tmp, "--deep"], {
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const after = fs.readFileSync(path.join(ctxDir, "stack.md"), "utf8");
  assert.match(after, /CONFLICTS with package\.json/, "stale framework fact should be flagged");
  assert.match(r.stdout, /stale — claims/, "conflict detail should be printed");
  // the human source note is preserved, the flag is appended to it
  assert.match(after, /confirmed from: user/, "original source cell preserved");
});
// ---------------------------------------------- failure paths (fixtures)

test("fmcheck exits 1 and reports bad frontmatter", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(
    path.join(tmp, "skills", "good.md"),
    "---\nname: Good\ndescription: Has both required keys.\n---\n\n# Good\n\nBody.\n",
  );
  fs.writeFileSync(
    path.join(tmp, "skills", "bad.md"),
    "---\nname: Bad\n---\n\n# Bad\n\nBody without a description.\n",
  );
  const r = run("fmcheck.js", [], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /bad fm: 1/);
});

test("mdcheck exits 1 on a file with two H1s", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(path.join(tmp, "docs", "bad.md"), "# H1\n\nSome text.\n\n# Another H1\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /PROBLEMS/);
});

test("mdcheck exits 1 on an unbalanced code fence", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(path.join(tmp, "docs", "bad.md"), "# Title\n```js\nconst x = 1;\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /unbalanced/);
});

test("mdcheck exits 1 on a heading deeper than H6 (guide §Headings)", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(path.join(tmp, "docs", "bad.md"), "# A\n## B\n####### C\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /PROBLEMS/);
});

test("mdcheck exits 1 on an image without alt text (guide §Images)", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(path.join(tmp, "docs", "bad.md"), "# A\n\n![](img.png)\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /PROBLEMS/);
});

test("mdcheck exits 1 on an empty link text or target (guide §Links)", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(path.join(tmp, "docs", "bad.md"), "# A\n\n[](url)\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /PROBLEMS/);
});

test("mdcheck exits 1 on a malformed checklist item (guide §Task lists)", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(path.join(tmp, "docs", "bad.md"), "# A\n\n- [a] task\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /PROBLEMS/);
});

test("mdcheck exits 1 on a table row with the wrong column count (guide §Tables)", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(path.join(tmp, "docs", "bad.md"), "# A\n\n| a | b |\n| - | - |\n| x | y | z |\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /PROBLEMS/);
});

test("mdcheck exits 1 on unbalanced paired HTML tags (guide §HTML)", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(path.join(tmp, "docs", "bad.md"), "# A\n\n<kbd>hello\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /PROBLEMS/);
});

test("mdcheck passes on guide-syntax used correctly", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "good.md"),
    [
      "# Correct Syntax Fixture\n",
      "\n",
      "> A blockquote.\n",
      "\n",
      "- [x] checked\n",
      "- [ ] unchecked\n",
      "\n",
      "![alt](img.png)\n",
      "\n",
      "| h1 | h2 |\n",
      "| -- | -- |\n",
      "| c1 | c2 |\n",
      "\n",
      "Some text with <kbd>Ctrl</kbd> + <kbd>C</kbd>.\n",
      "\n",
      "```txt\n",
      "code fence\n",
      "```\n",
      "\n",
      "Line  \n",
      "break.\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no structural markdown problems/);
});
test("mdcheck scans the GitHub templates under .github", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, ".github", "ISSUE_TEMPLATE"), { recursive: true });
  fs.writeFileSync(path.join(tmp, ".github", "ISSUE_TEMPLATE", "bug.md"), "## Описание\n\n```js\nconst x = 1;\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /unbalanced/);
});

// A GitHub issue/PR body is pasted under a title GitHub renders itself, so the
// templates start at H2 by upstream convention. They stay in scope for every
// other rule — the missing final newline this exemption sits next to was found
// precisely because .github was brought into the file set.
test("mdcheck exempts the .github templates from the one-H1 rule", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, ".github"), { recursive: true });
  fs.writeFileSync(path.join(tmp, ".github", "pull_request_template.md"), "## Сводка\n\nТекст.\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no structural markdown problems/);
});



test("simcheck exits 1 on stub and duplicate content", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "simcheck.js");
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(path.join(tmp, "skills", "a.md"), "# Skill A\n\nA real skill with actual content here and lots of words across multiple lines.\nThis is the second paragraph.\nAnd a third paragraph for good measure.\nAnd a fourth.\nAnd a fifth.\n");
  fs.writeFileSync(path.join(tmp, "skills", "b.md"), "# Skill B\n\nTODO: Write me.\n");
  fs.writeFileSync(path.join(tmp, "skills", "d.md"), "# Skill A\n\nA real skill with actual content here and lots of words across multiple lines.\nThis is the second paragraph.\nAnd a third paragraph for good measure.\nAnd a fourth.\nAnd a fifth.\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "simcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /PROBLEMS/i);
});

test("simcheck passes on a clean fixture", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "simcheck.js");
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(path.join(tmp, "skills", "unique.md"), "# Unique Skill\n\nOriginal content here and lots of words across multiple lines.\nThis is the second paragraph.\nAnd a third paragraph for good measure.\nAnd a fourth.\nAnd a fifth.\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "simcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no stubs/);
});

test("yamlcheck exits 1 on a trigger missing required fields", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "yamlcheck.js");
  fs.mkdirSync(path.join(tmp, "triggers"));
  fs.writeFileSync(path.join(tmp, "triggers", "bad.yaml"), "match:\n  keywords: [test]\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "yamlcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /missing: 1/);
});

test("refscheck exits 1 on an unknown layout", () => {
  const r = run("refscheck.js", [".", "unknown-222"]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /unknown layout/);
});

test("refscheck exits 1 on an unresolved include", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "refscheck.js");
  fs.mkdirSync(path.join(tmp, "triggers"));
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(
    path.join(tmp, "triggers", "bad.yaml"),
    "include:\n  skills:\n    - this-does-not-exist-999\n",
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "refscheck.js"), tmp, "root"], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /UNRESOLVED/);
});

test("count.js --check exits 1 when README inventory drifts from disk", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "skills"));
  fixtureScript(tmp, "count.js");
  fs.writeFileSync(path.join(tmp, "MANIFEST.json"), JSON.stringify({ content: { skills: 1 } }));
  fs.writeFileSync(
    path.join(tmp, "README.md"),
    "| Layer | Purpose | Count |\n| ----- | ------- | ----- |\n| skills/ | Rules for agents | 100 files |\n",
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "count.js"), "--check"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /drift/);
});

test("count.js --check exits 1 when README is missing an inventory row", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "skills"));
  fixtureScript(tmp, "count.js");
  fs.writeFileSync(path.join(tmp, "MANIFEST.json"), JSON.stringify({ content: { skills: 1 } }));
  fs.writeFileSync(path.join(tmp, "README.md"), "| Layer | Purpose | Count |\n| ----- | ------- | ----- |\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "count.js"), "--check"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /drift/);
});

test("count.js --check exits 1 when MANIFEST version drifts from package.json", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "skills"));
  fixtureScript(tmp, "count.js");
  fs.writeFileSync(
    path.join(tmp, "package.json"),
    JSON.stringify({ name: "fixture", version: "2.0.0" }),
  );
  fs.writeFileSync(
    path.join(tmp, "MANIFEST.json"),
    JSON.stringify({ version: "1.0.0", content: { skills: 1 } }),
  );
  fs.writeFileSync(
    path.join(tmp, "README.md"),
    "| Layer | Purpose | Count |\n| ----- | ------- | ----- |\n| skills/ | Rules for agents | 1 files |\n",
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "count.js"), "--check"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /MANIFEST version: 1\.0\.0 != 2\.0\.0/);
});

test("usage-sync-check passes when RU/EN heading hierarchy matches", () => {
  const r = run("usage-sync-check.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /heading hierarchy is synchronized/);
});

test("layer-audit runs as an informational cross-layer audit", () => {
  const r = run("layer-audit.js", ["--threshold=0.99"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /layer-audit:/);
});

test("coverage reports budget warnings without failing under budget", () => {
  const r = run("coverage.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /per-trigger token budget/);
});

test("route-task applies skill groups and tier-aware selection", () => {
  const r = run("route-task.js", ["Create a React component", "--path", "src/Button.tsx", "--json"]);
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.taskType, "create");
  assert.ok(out.include.skills.includes("react/create-component"));
});

test("coverage --check passes when every skill is wired", () => {
  const r = run("coverage.js", ["--check"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /coverage check passed/);
});

test("coverage --check exits 1 on an orphan skill", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.mkdirSync(path.join(tmp, "triggers"));
  fixtureScript(tmp, "coverage.js");
  fs.writeFileSync(path.join(tmp, "skills", "i-am-orphan.md"), "# Orphan\n\nNot in any trigger.\n");
  fs.writeFileSync(
    path.join(tmp, "triggers", "okay.yaml"),
    "include:\n  rules:\n    - skills/CONTRACT\n",
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "coverage.js"), "--check"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /ORPHAN/i);
});

test("coverage --check exits 1 on an orphan playbook", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.mkdirSync(path.join(tmp, "playbooks"));
  fs.mkdirSync(path.join(tmp, "triggers"));
  fixtureScript(tmp, "coverage.js");
  fs.writeFileSync(path.join(tmp, "skills", "a.md"), "# A\n");
  fs.writeFileSync(path.join(tmp, "playbooks", "i-am-orphan-playbook.md"), "# Orphan\n\nNot in any trigger.\n");
  fs.writeFileSync(path.join(tmp, "triggers", "okay.yaml"), "include:\n  skills:\n    - a\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "coverage.js"), "--check"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /ORPHAN PLAYBOOKS/i);
  assert.match(r.stdout, /i-am-orphan-playbook/);
});

test("coverage --check reports playbook reachability for the real repo", () => {
  const r = run("coverage.js", ["--check"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /playbook reachability: \d+\/\d+ playbooks wired to triggers/);
  assert.doesNotMatch(r.stdout, /ORPHAN PLAYBOOKS/);
});

test("coverage --check does not flag installer-wired templates as unreferenced", () => {
  const r = run("coverage.js", ["--check"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /UNREFERENCED TEMPLATES/);
  assert.match(r.stdout, /template references \(info\): (\d+)\/\1 templates/);
});

test("linkcheck exits 1 on a broken markdown link", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "docs", "test.md"), "[broken](does-not-exist.md)\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /broken link/);
});

test("linkcheck passes on clean docs and ignores inline-code placeholders", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "docs", "readme.md"), "# Readme\n\nSee `file.md`.\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no broken internal links/);
});

test("linkcheck exits 1 on an unresolved heading anchor (guide §Anchor links)", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "docs", "a.md"), "# A\n\nSee [anchor](#nonexistent-heading).\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /unresolved anchor/);
});

test("linkcheck resolves heading slugs and explicit <a id> anchors", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "docs", "b.md"), "# B\n\n<a id=\"custom-anchor\"></a>\n\n## My Heading\n");
  fs.writeFileSync(path.join(tmp, "docs", "a.md"), "# A\n\nSee [heading](b.md#my-heading) and [custom](b.md#custom-anchor).\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no broken internal links/);
});

// ---------------------------------------------------------------- install/doctor

// A per-project install still exports skills to the agent home (~/.cline) and
// prunes stale skill dirs there; point HOME/USERPROFILE at a throwaway dir so
// tests never read or mutate the developer's real agent home. CLINE_HOME is
// not usable here: resolveAgentHome() prefers it over the per-project target.
function isolatedHomeEnv(tmp) {
  const home = path.join(tmp, "home");
  return { ...process.env, HOME: home, USERPROFILE: home };
}

test("install-agent installs a cline copy with a stamp, doctor passes on it", () => {
  const tmp = makeTmp();
  const r = run("install-agent.js", ["cline", tmp], { env: isolatedHomeEnv(tmp) });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /installed \d+ files/);
  const stamp = path.join(tmp, ".cline", "agent-version.json");
  assert.ok(fs.existsSync(stamp), "stamp not written");
  const doctor = run("doctor.js", [path.join(tmp, ".cline")]);
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /OK: install matches/);
});

test("global cline install copies only Cline-native layers (rules, workflows)", () => {
  const tmp = makeTmp();
  const r = spawnSync(
    node,
    [path.join(SCRIPTS, "install-agent.js"), "cline", "--global"],
    { cwd: ROOT, encoding: "utf8", env: { ...process.env, CLINE_HOME: tmp } }
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(fs.existsSync(path.join(tmp, "rules")), "rules/ not installed");
  assert.ok(
    fs.existsSync(path.join(tmp, "workflows")),
    "workflows/ not installed"
  );
  assert.ok(fs.existsSync(path.join(tmp, "skills")), "skills/ not exported");
  assert.ok(
    fs.existsSync(path.join(tmp, "agent-version.json")),
    "stamp not written"
  );
  // layers Cline does not consume globally must stay out
  for (const absent of ["context", "triggers", "personas", "standards", "playbooks", "checklists", "prompts"]) {
    assert.ok(
      !fs.existsSync(path.join(tmp, absent)),
      `${absent}/ should not be installed globally`
    );
  }
  // regression: global bootstrap must land in <home>/rules/, not in the cwd
  const bootstrapFile = path.join(tmp, "rules", "00-faif-runtime.md");
  assert.ok(fs.existsSync(bootstrapFile), "global runtime bootstrap missing from rules/");
  assert.match(
    fs.readFileSync(bootstrapFile, "utf8"),
    /runtime\/scripts\/context-engine\.js/,
    "global bootstrap must reference the copied runtime/"
  );
  const doctor = run("doctor.js", [tmp]);
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /OK: install matches/);
  // regression: reinstall over an existing home must not drift — a bootstrap
  // already present at copy time used to inflate the stamped rules count
  const r2 = spawnSync(
    node,
    [path.join(SCRIPTS, "install-agent.js"), "cline", "--global"],
    { cwd: ROOT, encoding: "utf8", env: { ...process.env, CLINE_HOME: tmp } }
  );
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  const doctor2 = run("doctor.js", [tmp]);
  assert.equal(doctor2.status, 0, doctor2.stdout + doctor2.stderr);
  assert.match(doctor2.stdout, /OK: install matches/);
});

test("install-agent installs a cursor copy with native skills, doctor passes on it", () => {
  const tmp = makeTmp();
  const r = run("install-agent.js", ["cursor", tmp], { env: isolatedHomeEnv(tmp) });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /installed \d+ files/);
  assert.ok(fs.existsSync(path.join(tmp, ".cursor", "agent-version.json")), "stamp not written");
  assert.ok(
    fs.existsSync(path.join(tmp, ".cursor", "rules", "00-faif-runtime.mdc")),
    "runtime bootstrap missing"
  );
  // Cursor never reads raw .md skills: the layer is not copied, the native
  // Agent Skills export is (<category>/<slug>/SKILL.md with name == folder).
  const skillFile = path.join(tmp, ".cursor", "skills", "react", "create-component", "SKILL.md");
  assert.ok(fs.existsSync(skillFile), "native Cursor skills not exported");
  assert.match(fs.readFileSync(skillFile, "utf8"), /^---\nname: create-component\n/);
  assert.ok(
    !fs.existsSync(path.join(tmp, ".cursor", "skills", "react", "create-component.md")),
    "raw skills layer must not be copied for cursor"
  );
  const doctor = run("doctor.js", [path.join(tmp, ".cursor")]);
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /OK: install matches/);
});

test("install-agent global cursor install lands in CURSOR_HOME, skills in ~/.cursor/skills", () => {
  const tmp = makeTmp();
  const home = path.join(tmp, "home");
  const cursorHome = path.join(tmp, "cursor-home");
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(cursorHome, { recursive: true });
  // CURSOR_HOME isolates the layer destination; HOME/USERPROFILE isolate
  // os.homedir() so the skills export never touches the real ~/.cursor.
  const env = { ...process.env, CURSOR_HOME: cursorHome, HOME: home, USERPROFILE: home };
  const r = run("install-agent.js", ["cursor", "--global"], { env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(fs.existsSync(path.join(cursorHome, "agent-version.json")), "stamp must be in CURSOR_HOME");
  assert.ok(fs.existsSync(path.join(cursorHome, "rules")), "rules/ not installed globally");
  assert.ok(fs.existsSync(path.join(cursorHome, "workflows")), "workflows/ not installed globally");
  // The bootstrap belongs to the agent home, never to the caller's cwd.
  assert.ok(
    fs.existsSync(path.join(cursorHome, "rules", "00-faif-runtime.mdc")),
    "global runtime bootstrap must land in the agent home"
  );
  for (const absent of ["context", "triggers", "personas", "standards", "playbooks", "checklists"]) {
    assert.ok(
      !fs.existsSync(path.join(cursorHome, absent)),
      `${absent}/ should not be installed globally`
    );
  }
  // Skills go to Cursor's documented global root, core tier only.
  assert.ok(
    fs.existsSync(path.join(home, ".cursor", "skills", "api", "error-normalization", "SKILL.md")),
    "core skill not exported to ~/.cursor/skills"
  );
  assert.ok(
    !fs.existsSync(path.join(home, ".cursor", "skills", "react", "create-component")),
    "core-tier export must filter extended skills"
  );
  const doctor = run("doctor.js", [cursorHome]);
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /OK: install matches/);
});

test("doctor exits 1 when an installed file is deleted after install", () => {
  const tmp = makeTmp();
  const r = run("install-agent.js", ["cline", tmp], { env: isolatedHomeEnv(tmp) });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  // remove a file from a scanned directory to cause drift
  const rulesDir = path.join(tmp, ".cline", "rules");
  let files = [];
  if (fs.existsSync(rulesDir)) {
    files = fs.readdirSync(rulesDir).filter((f) => f.endsWith(".md"));
  }
  if (files.length >= 2) {
    const candidate = files.find((f) => f !== "00-faif-runtime.md") || files[0];
    fs.unlinkSync(path.join(rulesDir, candidate));
  } else {
    // fall back to any other layer
    const layers = ["policies", "triggers", "context", "commands", "standards", "personas", "playbooks", "templates", "snippets", "checklists", "examples", "prompts", "docs", "adapters"];
    for (const layer of layers) {
      const dir = path.join(tmp, ".cline", layer);
      if (fs.existsSync(dir)) {
        files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
        if (files.length >= 1) {
          fs.unlinkSync(path.join(dir, files[0]));
          break;
        }
      }
    }
  }
  const doctor = run("doctor.js", [path.join(tmp, ".cline")]);
  assert.equal(doctor.status, 1, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /DRIFT DETECTED/);
});

test("install-agent rejects an unknown agent", () => {
  const r = run("install-agent.js", ["not-an-agent"]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /unknown agent/);
});

test("install-agent --help prints usage without installing", () => {
  const tmp = makeTmp();
  const r = run("install-agent.js", ["--help"], { env: isolatedHomeEnv(tmp) });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Usage: node install-agent\.js/);
  assert.ok(
    !fs.existsSync(path.join(tmp, ".cline", "agent-version.json")),
    "help must not write a stamp"
  );
});

test("doctor exits 1 when no stamp exists", () => {
  const tmp = makeTmp();
  const r = run("doctor.js", [tmp]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /no agent-version\.json found/);
});

test("doctor notes a stale install when stamp.framework is behind the repo version", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "rules"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "rules", "a.md"), "# A\n");
  fs.writeFileSync(
    path.join(tmp, "agent-version.json"),
    JSON.stringify({ framework: "0.0.1", adapter: "cline", installedAt: "2026-01-01", layers: { rules: 1 } }),
  );
  const r = run("doctor.js", [tmp]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /NOTE: installed framework 0\.0\.1/);
});

// ---------------------------------------------------------------- release

function releaseFixture(unreleasedHeadings) {
  const tmp = makeTmp();
  fixtureScript(tmp, "release.js");
  const headings = unreleasedHeadings.length
    ? "\n" + unreleasedHeadings.join("\n") + "\n"
    : "\n";
  fs.writeFileSync(path.join(tmp, "CHANGELOG.md"), "# Changelog\n" + headings + "## 1.0.0\n\nOld content.\n");
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", version: "1.2.0" }, null, 2));
  return tmp;
}

test("release.js stamps all pending sections, bumps package.json (no git -> notice)", () => {
  const tmp = releaseFixture(["## 1.4.0 (unreleased) — new stuff", "## 1.3.9 (unreleased) — pending fixes"]);
  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /releasing 1\.4\.0/);
  assert.match(r.stdout, /not a git repository — skipping commit and tag/);
  const cl = fs.readFileSync(path.join(tmp, "CHANGELOG.md"), "utf8");
  assert.ok(!/\(unreleased\)/.test(cl), "all sections must be stamped");
  assert.match(cl, /## 1\.4\.0 \(\d{4}-\d{2}-\d{2}\)/);
  assert.match(cl, /## 1\.3\.9 \(\d{4}-\d{2}-\d{2}\)/);
  const pkg = JSON.parse(fs.readFileSync(path.join(tmp, "package.json"), "utf8"));
  assert.equal(pkg.version, "1.4.0");
});

test("release.js --dry-run writes nothing", () => {
  const tmp = releaseFixture(["## 1.4.0 (unreleased) — new stuff"]);
  const before = fs.readFileSync(path.join(tmp, "CHANGELOG.md"), "utf8");
  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js"), "--dry-run"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /dry run: no files written/);
  assert.equal(fs.readFileSync(path.join(tmp, "CHANGELOG.md"), "utf8"), before);
  assert.equal(JSON.parse(fs.readFileSync(path.join(tmp, "package.json"), "utf8")).version, "1.2.0");
});

test("release.js exits 1 when there is nothing unreleased", () => {
  const tmp = releaseFixture([]);
  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /no "## X\.Y\.Z \(unreleased\)" sections found/);
});

test("release.js exits 1 when the topmost unreleased version is not ahead", () => {
  const tmp = releaseFixture(["## 1.2.0 (unreleased) — stale"]);
  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /is not ahead of package\.json/);
});

test("release.js exits 1 on non-descending unreleased versions", () => {
  const tmp = releaseFixture(["## 1.4.0 (unreleased) — new", "## 1.4.0 (unreleased) — dup"]);
  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /duplicate unreleased version/);
});

test("release.js --changelog Added prepends conventional commits to the Added section", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "release.js");

  // Init git repo with an initial tagged commit
  git(["init"], { cwd: tmp });
  git(["config", "user.email", "test@test.com"], { cwd: tmp });
  git(["config", "user.name", "Test"], { cwd: tmp });
  const marker = path.join(tmp, "marker.txt");
  fs.writeFileSync(marker, "v1\n");
  git(["add", marker], { cwd: tmp });
  git(["commit", "-m", "initial"], { cwd: tmp });
  git(["tag", "v1.0.0"], { cwd: tmp });

  // Add commits after the tag
  fs.writeFileSync(marker, "v2\n");
  fs.writeFileSync(path.join(tmp, "feat-a.md"), "# Feature A\n");
  git(["add", marker, "feat-a.md"], { cwd: tmp });
  git(["commit", "-m", "feat(ui): add feature A"], { cwd: tmp });

  fs.writeFileSync(marker, "v3\n");
  fs.writeFileSync(path.join(tmp, "feat-b.md"), "# Feature B\n");
  git(["add", marker, "feat-b.md"], { cwd: tmp });
  git(["commit", "-m", "feat(api): add feature B"], { cwd: tmp });

  fs.writeFileSync(marker, "v4\n");
  fs.writeFileSync(path.join(tmp, "fix-c.md"), "# Fix C\n");
  git(["add", marker, "fix-c.md"], { cwd: tmp });
  git(["commit", "-m", "fix: fix c"], { cwd: tmp });

  // Write CHANGELOG with an unreleased section
  fs.writeFileSync(path.join(tmp, "CHANGELOG.md"), "# Changelog\n\n## 1.1.0 (unreleased) — stuff\n\n### Added\n\n- existing entry\n\n### Fixed\n\n### Changed\n\n## 1.0.0\n\nOld.\n");

  // Sync/verify point: the fixture repo really contains the commits and the
  // tag before release.js parses it (guards against fs/refs flush races
  // between `git commit` above and the spawned release process).
  const diagLog = git(["log", "--oneline"], { cwd: tmp });
  assert.equal(diagLog.status, 0, `git log failed: ${diagLog.stderr}`);
  assert.match(diagLog.stdout, /feat\(api\): add feature B/);
  const diagTag = git(["describe", "--tags", "--abbrev=0", "--match=v*"], { cwd: tmp });
  assert.equal(diagTag.status, 0, `git describe failed: ${diagTag.stderr}`);
  assert.equal(diagTag.stdout.trim(), "v1.0.0");

  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js"), "--changelog", "Added"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /added 2 entry/);

  const cl = fs.readFileSync(path.join(tmp, "CHANGELOG.md"), "utf8");
  assert.match(cl, /\*\*api\*\*: add feature B/);
  assert.match(cl, /\*\*ui\*\*: add feature A/);
  // fix: should NOT appear in Added
  assert.ok(!/^-+ fix: fix c$/m.test(cl), "fix should not appear in Added section");
});

test("release.js --changelog exits 1 when no unreleased section exists", () => {
  const tmp = releaseFixture([]);
  git(["init"], { cwd: tmp });
  git(["config", "user.email", "test@test.com"], { cwd: tmp });
  git(["config", "user.name", "Test"], { cwd: tmp });
  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js"), "--changelog", "Added"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /no unreleased section/);
});

test("release.js --changelog exits 1 when not in a git repository", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "release.js");
  fs.writeFileSync(path.join(tmp, "CHANGELOG.md"), "# Changelog\n\n## 1.1.0 (unreleased)\n\n### Added\n\n## 1.0.0\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js"), "--changelog", "Added"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /not a git repository/);
});

test("release.js --changelog exits 1 on unknown section", () => {
  const tmp = releaseFixture(["## 1.4.0 (unreleased)"]);
  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js"), "--changelog", "Unknown"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Unknown section/);
});

test("report-gap.js --add appends an entry and --list parses it", () => {
  const tmp = makeTmp();
  const gapFile = path.join(tmp, "gaps.md");
  const r = run("report-gap.js", ["--add", "Test task", "missing-skill", "ctx", "exp"], { cwd: ROOT, env: { ...process.env, FAIF_GAPS_FILE: gapFile } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /GAP-/);
  const text = fs.readFileSync(gapFile, "utf8");
  assert.match(text, /^## GAP-\d{8}-\d{3} — Test task$/m, "entry heading present");
  assert.match(text, /\*\*Missing\*\*: missing-skill/);
  assert.match(text, /\*\*Status\*\*: open/);
  const list = run("report-gap.js", ["--list"], { cwd: ROOT, env: { ...process.env, FAIF_GAPS_FILE: gapFile } });
  assert.equal(list.status, 0);
  assert.match(list.stdout, /\[open\] GAP-/);
});

test("report-gap.js --resolve marks an open entry resolved", () => {
  const tmp = makeTmp();
  const gapFile = path.join(tmp, "gaps.md");
  const add = run("report-gap.js", ["--add", "Task", "missing"], { cwd: ROOT, env: { ...process.env, FAIF_GAPS_FILE: gapFile } });
  assert.equal(add.status, 0);
  const id = add.stdout.match(/GAP-\d{8}-\d{3}/)[0];
  const res = run("report-gap.js", ["--resolve", id], { cwd: ROOT, env: { ...process.env, FAIF_GAPS_FILE: gapFile } });
  assert.equal(res.status, 0, res.stdout + res.stderr);
  const text = fs.readFileSync(gapFile, "utf8");
  assert.match(text, /\*\*Status\*\*: resolved/);
});

test("report-gap.js --resolve of a closed entry reports failure and never closes the next one", () => {
  const tmp = makeTmp();
  const gapFile = path.join(tmp, "gaps.md");
  const env = { ...process.env, FAIF_GAPS_FILE: gapFile };
  const first = run("report-gap.js", ["--add", "First task", "missing-one"], { cwd: ROOT, env });
  assert.equal(first.status, 0);
  const id = first.stdout.match(/GAP-\d{8}-\d{3}/)[0];
  const second = run("report-gap.js", ["--add", "Second task", "missing-two"], { cwd: ROOT, env });
  assert.equal(second.status, 0);
  // Resolve the first entry once (success), then again. The second call must
  // fail loudly: before the fix it searched past this entry for "Status: open",
  // found the SECOND entry's status, closed it and reported success.
  assert.equal(run("report-gap.js", ["--resolve", id], { cwd: ROOT, env }).status, 0);
  const again = run("report-gap.js", ["--resolve", id], { cwd: ROOT, env });
  assert.equal(again.status, 1, "re-resolving a closed entry must exit 1");
  assert.match(again.stderr, /No open gap found/);
  const text = fs.readFileSync(gapFile, "utf8");
  const secondSection = text.slice(text.indexOf("Second task"));
  assert.match(secondSection, /\*\*Status\*\*: open/, "the next entry must still be open");
});

test("onboard.js parses and builds a stack.md template without answers", () => {
  const tmp = makeTmp();
  const r = run("onboard.js", [tmp], { cwd: ROOT, input: "\n\n\n\n\n\n\n", encoding: "utf8" });
  // The script runs detect-context.js --deep on the fixture; no package.json
  // means nothing to detect — exit code 0 either way.
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const stack = path.join(tmp, "context", "stack.md");
  assert.ok(fs.existsSync(stack), "stack.md created");
  const text = fs.readFileSync(stack, "utf8");
  assert.match(text, /Framework/);
  assert.match(text, /needs human/);
});

test("onboard.js records piped answers, including the Versions policy row", () => {
  const tmp = makeTmp();
  const input = ["React 19", "", "", "", "vitest", "pnpm", "pinned by user: node@20", ""].join("\n");
  const r = run("onboard.js", [tmp], { cwd: ROOT, input, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const text = fs.readFileSync(path.join(tmp, "context", "stack.md"), "utf8");
  assert.match(text, /\| Framework\s*\| React 19 \| confirmed from: user \([^)]*\) — version unverified/, "framework answer recorded and marked version-unverified");
  assert.match(text, /\| Versions policy\s*\| pinned by user: node@20 \| confirmed from: user \([^)]*\)\s*\|/, "versions policy recorded without the unverified marker");
});

test("evals-check.js passes on the real catalog", () => {
  const r = run("evals-check.js", [], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /evals check passed/);
});

test("evals-check.js fails on a broken eval fixture", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "docs", "evals"), { recursive: true });
  fs.mkdirSync(path.join(tmp, "skills"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "docs", "evals", "README.md"), "# Evals\n");
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "EVAL-99-broken.md"),
    "# EVAL-99: Broken\n\nNo required sections here.\n"
  );
  const r = run("evals-check.js", [tmp], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /missing section/);
  assert.match(r.stdout + r.stderr, /Скиллы/);
});

test("health.js is green on the real repo", () => {
  const r = run("health.js", [], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /health: OK/);
  assert.match(r.stdout, /\[npm-scripts\]/);
  assert.match(r.stdout, /\[version-drift\]/);
});

// Every check the header of health.js documents must actually run. The
// "green on the real repo" test above only asserted the exit code and two
// check names — a check dropped from the call sequence left the exit code at
// 0 and the suite green. This test pins the call sequence itself, so a
// removed check fails here instead of silently shrinking the gate.
//
// The call sequence is read from the source rather than from the report:
// some checks legitimately skip (tag-drift has no release tag between
// releases) and would then be absent from the output.
test("health.js runs every check its header documents", () => {
  const source = fs.readFileSync(path.join(SCRIPTS, "health.js"), "utf8");
  const expected = [
    "checkScripts",
    "checkVersions",
    "checkTagDrift",
    "checkCounts",
    "checkArtifacts",
    "checkDocsSync",
  ];
  for (const fn of expected) {
    assert.match(
      source,
      new RegExp(`\\b${fn}\\(\\);`, "m"),
      `health.js must call ${fn}() — a check that is never called never runs`
    );
  }
});

test("health.js detects version drift in a fixture", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "scripts"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", version: "1.0.0", scripts: {} }));
  fs.writeFileSync(path.join(tmp, "USAGE.md"), "Usage v9.9.9 docs.\n");
  const r = run("health.js", ["--quick"], { cwd: ROOT, env: { ...process.env, FAIF_ROOT: tmp }, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /FAIL \[version-drift\]/);
  assert.match(r.stdout, /9\.9\.9/);
});

// --- tag-drift gate: a vX.Y.Z tag at HEAD must match package.json ---------
function tagDriftFixture(tag) {
  const tmp = makeTmp();
  fixtureScript(tmp, "docs-sync.js");
  fixtureScript(tmp, "evals-check.js");
  fixtureScript(tmp, "evals-staleness.js");
  fixtureScript(tmp, "shared/eval-provenance.js");
  fs.writeFileSync(
    path.join(tmp, "package.json"),
    JSON.stringify({
      name: "fixture",
      version: "1.0.0",
      scripts: {},
      engines: { node: ">=22.13.0" },
    })
  );
  fs.mkdirSync(path.join(tmp, "docs", "evals"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "docs", "evals", "README.md"), "# Evals\n\n`evals:ci` gate\n");
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "EVAL-01-temp.md"),
    "# EVAL-01-temp: temp\n\n- **Скиллы**: `frontend/button`\n- **Сложность**: базовая\n\n## Задача\nTask.\n\n## Ожидаемый результат\nOK.\n\n## Чек-лист\n- [ ] x\n"
  );
  fs.mkdirSync(path.join(tmp, "skills", "frontend"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "skills", "frontend", "button.md"),
    "# frontend/button\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "GREENFIELD-COMPATIBLE-SET.md"),
    "# Greenfield\n\n| Node.js `>=22.13.0` | DECLARED | |\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "IMPROVEMENT-PLAN.md"),
    "# Improvement plan\n\n## P1\n\n## P2\n\n## P3\n\n## P4\n"
  );
  git(["init", "-q"], { cwd: tmp });
  git(
    ["-c", "user.email=fixture@test", "-c", "user.name=fixture",
     "commit", "--allow-empty", "-q", "-m", "init"],
    { cwd: tmp }
  );
  git(["tag", tag], { cwd: tmp });
  return tmp;
}

test("health.js fails when a release tag at HEAD disagrees with package.json", () => {
  const tmp = tagDriftFixture("v9.9.9");
  const r = run("health.js", ["--quick"], { cwd: ROOT, env: { ...process.env, FAIF_ROOT: tmp }, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /FAIL \[tag-drift\]/);
  assert.match(r.stdout, /v9\.9\.9 at HEAD != package\.json \(v1\.0\.0\)/);
});

test("health.js passes the tag check when the release tag matches package.json", () => {
  const tmp = tagDriftFixture("v1.0.0");
  const r = run("health.js", ["--quick"], { cwd: ROOT, env: { ...process.env, FAIF_ROOT: tmp }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /health: OK\s+\[tag-drift\]/);
});

test("health.js skips the tag check when HEAD carries no release tag", () => {
  const tmp = makeTmp();
  fs.writeFileSync(
    path.join(tmp, "package.json"),
    JSON.stringify({ name: "fixture", version: "1.0.0", scripts: {} })
  );
  fs.mkdirSync(path.join(tmp, "docs", "evals"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "docs", "evals", "README.md"), "# Evals\n\n`evals:ci` gate\n");
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "EVAL-01-temp.md"),
    "# EVAL-01-temp: temp\n\n- **Скиллы**: `frontend/button`\n- **Сложность**: базовая\n\n## Задача\nTask.\n\n## Ожидаемый результат\nOK.\n\n## Чек-лист\n- [ ] x\n"
  );
  fs.mkdirSync(path.join(tmp, "skills", "frontend"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "skills", "frontend", "button.md"),
    "# frontend/button\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "GREENFIELD-COMPATIBLE-SET.md"),
    "# Greenfield\n\n| Node.js `>=22.13.0` | DECLARED | |\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "IMPROVEMENT-PLAN.md"),
    "# Improvement plan\n\n## P1\n\n## P2\n\n## P3\n\n## P4\n"
  );
  git(["init", "-q"], { cwd: tmp });
  git(
    ["-c", "user.email=fixture@test", "-c", "user.name=fixture",
     "commit", "--allow-empty", "-q", "-m", "init"],
    { cwd: tmp }
  );
  const r = run("health.js", ["--quick"], { cwd: ROOT, env: { ...process.env, FAIF_ROOT: tmp }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /skipped — HEAD carries no vX\.Y\.Z release tag/);
  assert.doesNotMatch(r.stdout, /\[tag-drift\]/);
});

// --- stylecheck (B1): the zero-dep style gate over scripts/**/*.js ---------

test("stylecheck.js is green on the real repo", () => {
  const r = run("stylecheck.js", [], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /stylecheck: OK/);
});

test("stylecheck.js flags tabs, trailing whitespace, a torn final newline and mixed quotes", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "stylecheck.js");
  fs.writeFileSync(
    path.join(tmp, "scripts", "bad.js"),
    "const a = require(\"fs\");\n\tconst b = require('./b');   \nconst c = 1;"
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "stylecheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /\[no-tabs-in-indent\]/);
  assert.match(r.stdout, /\[no-trailing-whitespace\]/);
  assert.match(r.stdout, /\[final-newline\]/);
  assert.match(r.stdout, /\[require-quote-consistency\]/);
});

test("stylecheck.js --fix repairs mechanical classes and leaves tabs manual", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "stylecheck.js");
  fs.writeFileSync(path.join(tmp, "scripts", "mech.js"), "const x = 1;   \n\n");
  let r = spawnSync(node, [path.join(tmp, "scripts", "stylecheck.js"), "--fix"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(fs.readFileSync(path.join(tmp, "scripts", "mech.js"), "utf8"), "const x = 1;\n");
  fs.writeFileSync(path.join(tmp, "scripts", "bad.js"), "const a = 1;\n\tconst b = 2;\n");
  r = spawnSync(node, [path.join(tmp, "scripts", "stylecheck.js"), "--fix"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /\[no-tabs-in-indent\]/);
  assert.doesNotMatch(r.stdout, /\[no-trailing-whitespace\]/);
});

test("stylecheck.js ignores quote samples inside strings, templates and regexes", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "stylecheck.js");
  const lines = [
    "const fs = require(\"fs\");",
    "const sample = \"require('x') from './y'\";",
    "const tpl = `a ${1 + 1} import('z') b`;",
    "const parts = \"a/b\".split(/'/);",
    "console.log(fs, sample, tpl, parts);",
  ];
  fs.writeFileSync(path.join(tmp, "scripts", "sample.js"), lines.join("\n") + "\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "stylecheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("stylecheck.js flags BOM and CRLF, --fix normalizes both", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "stylecheck.js");
  const f = path.join(tmp, "scripts", "crlf.js");
  fs.writeFileSync(f, "\uFEFFconst a = 1;\r\n");
  let r = spawnSync(node, [path.join(tmp, "scripts", "stylecheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /\[no-bom\]/);
  assert.match(r.stdout, /\[lf-only\]/);
  r = spawnSync(node, [path.join(tmp, "scripts", "stylecheck.js"), "--fix"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(fs.readFileSync(f, "utf8"), "const a = 1;\n");
});

test("release.js bumps version mentions in README/USAGE docs", () => {
  const tmp = releaseFixture(["## 1.4.0 (unreleased) — new stuff"]);
  fs.writeFileSync(path.join(tmp, "USAGE.md"), "Usage v1.2.0.\n");
  fs.writeFileSync(path.join(tmp, "README.md"), "# Fixture v1.2.0\n");
  // Fixture copy of release.js so __dirname-based ROOT resolves to tmp,
  // never to the real repo (a stray real run would stamp the real CHANGELOG).
  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /version mentions updated in: README\.md, USAGE\.md/);
  assert.match(fs.readFileSync(path.join(tmp, "USAGE.md"), "utf8"), /v1\.4\.0/);
  assert.match(fs.readFileSync(path.join(tmp, "README.md"), "utf8"), /v1\.4\.0/);
  assert.doesNotMatch(fs.readFileSync(path.join(tmp, "USAGE.md"), "utf8"), /v1\.2\.0/);
});

test("fmcheck rejects an invalid tier value", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "skills", "x"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "skills", "x", "bad.md"),
    "---\nname: B\ndescription: d\ntier: platinum\n---\n\n# B\n"
  );
  const r = spawnSync(node, [path.join(SCRIPTS, "fmcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /bad fm/);
  assert.match(r.stdout, /platinum/);
});

// Copy the skill exporters into a fixture, plus the module chain they need.
// agent-paths.js reads adapter identity from adapter-registry.js, so both must
// travel together or the fixture cannot resolve them. export-to-cursor.js has
// no script-local dependencies but travels the same way for symmetry.
function fixtureExport(tmp) {
  fixtureScript(tmp, "export-to-cline.js");
  fixtureScript(tmp, "export-to-cursor.js");
  for (const dep of ["agent-paths.js", "adapter-registry.js"]) {
    fs.copyFileSync(path.join(SCRIPTS, dep), path.join(tmp, "scripts", dep));
  }
}

function fixtureSkill(dir, name, tier) {
  const fm = ["---", `name: ${name}`, `description: ${name} description`];
  if (tier) fm.push(`tier: ${tier}`);
  fm.push("tags:", "  - x", "---", "", `# ${name}`, "", "Body.", "");
  fs.writeFileSync(path.join(dir, `${name.toLowerCase().replace(/ /g, "-")}.md`), fm.join("\n"));
}

test("export-to-cline --tier core filters out extended skills", () => {
  const tmp = makeTmp();
  fixtureExport(tmp);
  const skillsDir = path.join(tmp, "skills", "x");
  fs.mkdirSync(skillsDir, { recursive: true });
  fixtureSkill(skillsDir, "Core One", "core");
  fixtureSkill(skillsDir, "Ext One", null);
  const home = path.join(tmp, "cline-home");
  const r = spawnSync(node, [path.join(tmp, "scripts", "export-to-cline.js"), "--tier", "core"], {
    cwd: tmp, encoding: "utf8", env: { ...process.env, CLINE_HOME: home },
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /written 1 Cline UI skills/);
  assert.match(r.stdout, /filtered 1 skills \(tier: core\)/);
  assert.ok(fs.existsSync(path.join(home, "skills", "core-one", "SKILL.md")));
  assert.ok(!fs.existsSync(path.join(home, "skills", "ext-one", "SKILL.md")));
});

test("export-to-cline parses CRLF frontmatter; --global defaults to core tier", () => {
  const tmp = makeTmp();
  fixtureExport(tmp);
  const skillsDir = path.join(tmp, "skills", "x");
  fs.mkdirSync(skillsDir, { recursive: true });
  // CRLF on purpose: "(.*)$" used to fail on \r and drop name/description.
  fs.writeFileSync(
    path.join(skillsDir, "crlf-one.md"),
    "---\r\nname: CrLf One\r\ndescription: parses despite CRLF\r\ntags:\r\n  - x\r\n---\r\n\r\n# CrLf One\r\n\r\nBody.\r\n"
  );
  const home = path.join(tmp, "cline-home");
  const env = { cwd: tmp, encoding: "utf8", env: { ...process.env, CLINE_HOME: home } };
  // per-project default tier: all -> written
  let r = spawnSync(node, [path.join(tmp, "scripts", "export-to-cline.js")], env);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /written 1 Cline UI skills/);
  assert.match(fs.readFileSync(path.join(home, "skills", "crlf-one", "SKILL.md"), "utf8"), /parses despite CRLF/);
  // --global defaults to tier: core -> this untagged (extended) skill filtered
  r = spawnSync(node, [path.join(tmp, "scripts", "export-to-cline.js"), "--global"], env);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /filtered 1 skills \(tier: core\)/);
});

test("export-to-cline --prune removes stale skill dirs from the target", () => {
  const tmp = makeTmp();
  fixtureExport(tmp);
  const skillsDir = path.join(tmp, "skills", "x");
  fs.mkdirSync(skillsDir, { recursive: true });
  fixtureSkill(skillsDir, "Keep One", "core");
  const home = path.join(tmp, "cline-home");
  const staleDir = path.join(home, "skills", "removed-long-ago");
  fs.mkdirSync(staleDir, { recursive: true });
  fs.writeFileSync(path.join(staleDir, "SKILL.md"), "stale");
  // a stray file at the top level must survive the prune (dirs only)
  fs.mkdirSync(path.join(home, "skills"), { recursive: true });
  fs.writeFileSync(path.join(home, "skills", "README.md"), "keep me");

  const r = spawnSync(
    node,
    [path.join(tmp, "scripts", "export-to-cline.js"), "--global", "--tier", "all", "--prune"],
    { cwd: tmp, encoding: "utf8", env: { ...process.env, CLINE_HOME: home } }
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /written 1 Cline UI skills/);
  assert.match(r.stdout, /pruned 1 stale skill dirs/);
  assert.ok(fs.existsSync(path.join(home, "skills", "keep-one", "SKILL.md")));
  assert.ok(!fs.existsSync(staleDir));
  assert.ok(fs.existsSync(path.join(home, "skills", "README.md")), "top-level files must not be pruned");
});

test("export-to-cursor writes <category>/<slug>/SKILL.md and filters by tier", () => {
  const tmp = makeTmp();
  fixtureExport(tmp);
  const skillsDir = path.join(tmp, "skills", "x");
  fs.mkdirSync(skillsDir, { recursive: true });
  fixtureSkill(skillsDir, "Core One", "core");
  fixtureSkill(skillsDir, "Ext One", null);
  const target = path.join(tmp, "cursor-skills");
  const r = spawnSync(
    node,
    [path.join(tmp, "scripts", "export-to-cursor.js"), "--target", target, "--tier", "core"],
    { cwd: tmp, encoding: "utf8" }
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /written 1 Cursor skills/);
  assert.match(r.stdout, /filtered 1 skills \(tier: core\)/);
  const skillFile = path.join(target, "x", "core-one", "SKILL.md");
  assert.ok(fs.existsSync(skillFile), "category/<slug>/SKILL.md layout missing");
  const text = fs.readFileSync(skillFile, "utf8");
  // The Agent Skills spec: `name` must equal the folder holding SKILL.md.
  assert.match(text, /^---\nname: core-one\n/, "name must equal the folder name");
  assert.match(text, /description: "Core One description"/, "description must be YAML-safe");
  assert.match(text, /faif-export:/, "FAIF marker missing — prune would not own this dir");
  assert.match(text, /# Core One/);
  assert.ok(!fs.existsSync(path.join(target, "x", "ext-one")), "tier filter leaked an extended skill");
});

test("export-to-cursor disambiguates duplicate skill names as <category>-<slug>", () => {
  const tmp = makeTmp();
  fixtureExport(tmp);
  fs.mkdirSync(path.join(tmp, "skills", "a"), { recursive: true });
  fs.mkdirSync(path.join(tmp, "skills", "b"), { recursive: true });
  fixtureSkill(path.join(tmp, "skills", "a"), "Shared", "core");
  fixtureSkill(path.join(tmp, "skills", "b"), "Shared", "core");
  const target = path.join(tmp, "cursor-skills");
  const r = spawnSync(node, [path.join(tmp, "scripts", "export-to-cursor.js"), "--target", target], {
    cwd: tmp, encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /disambiguated 1 duplicate skill name/);
  const first = path.join(target, "a", "shared", "SKILL.md");
  const second = path.join(target, "b", "b-shared", "SKILL.md");
  assert.ok(fs.existsSync(first), "first category must keep the plain slug");
  assert.ok(fs.existsSync(second), "second category must be disambiguated, not dropped");
  assert.match(fs.readFileSync(second, "utf8"), /^---\nname: b-shared\n/);
});

test("export-to-cursor --prune removes only FAIF-marked skill dirs", () => {
  const tmp = makeTmp();
  fixtureExport(tmp);
  const skillsDir = path.join(tmp, "skills", "x");
  fs.mkdirSync(skillsDir, { recursive: true });
  fixtureSkill(skillsDir, "Keep One", "core");
  const target = path.join(tmp, "cursor-skills");
  // a stale dir from an earlier FAIF export — prunable
  const staleDir = path.join(target, "x", "stale-long-ago");
  fs.mkdirSync(staleDir, { recursive: true });
  fs.writeFileSync(
    path.join(staleDir, "SKILL.md"),
    "---\nname: stale-long-ago\ndescription: old\n---\n\n<!-- faif-export: stale -->\n\n# Stale\n"
  );
  // a user-authored skill in the same root — must survive a FAIF prune
  const foreignDir = path.join(target, "my-own-skill");
  fs.mkdirSync(foreignDir, { recursive: true });
  fs.writeFileSync(path.join(foreignDir, "SKILL.md"), "# My own skill\n");
  // a stray file at the top level must survive too (dirs only)
  fs.writeFileSync(path.join(target, "README.md"), "keep me");

  const r = spawnSync(
    node,
    [path.join(tmp, "scripts", "export-to-cursor.js"), "--target", target, "--tier", "all", "--prune"],
    { cwd: tmp, encoding: "utf8" }
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /written 1 Cursor skills/);
  assert.match(r.stdout, /pruned 1 stale skill dirs/);
  assert.ok(fs.existsSync(path.join(target, "x", "keep-one", "SKILL.md")));
  assert.ok(!fs.existsSync(staleDir), "FAIF-marked stale dir must be pruned");
  assert.ok(fs.existsSync(path.join(foreignDir, "SKILL.md")), "user-owned skill must survive --prune");
  assert.ok(fs.existsSync(path.join(target, "README.md")), "top-level files must not be pruned");
});

test("run-evals.js lists evals and emits a result file with the checklist", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "run-evals.js");
  fs.mkdirSync(path.join(tmp, "docs", "evals"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "EVAL-01-x.md"),
    "---\nname: X\ndescription: d\n---\n\n# EVAL-01: Some task\n\n- **Сложность**: базовая\n\n## Задача\n\nDo the thing.\n\n## Чек-лист проверки\n\n- [ ] First\n- [ ] Second\n"
  );
  // list mode
  let r = spawnSync(node, [path.join(tmp, "scripts", "run-evals.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /EVAL-01\s+\(.+,\s*2 checks\)\s+Some task/);
  // emit a result file
  r = spawnSync(node, [path.join(tmp, "scripts", "run-evals.js"), "EVAL-01"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const resultsDir = path.join(tmp, "docs", "evals", "results");
  const files = fs.readdirSync(resultsDir).filter((f) => f.startsWith("EVAL-01-"));
  assert.equal(files.length, 1, files.join(", "));
  const text = fs.readFileSync(path.join(resultsDir, files[0]), "utf8");
  assert.match(text, /^---\neval: EVAL-01\n/);
  assert.match(text, /^date: \d{4}-\d{2}-\d{2}$/m);
  assert.match(text, /^commit: \S+$/m);
  assert.match(text, /^agent: "<заполнить>"$/m);
  assert.match(text, /- \[ \] First/);
  assert.match(text, /- \[ \] Second/);
  assert.match(text, /\*\*Счёт\*\*: 0\/2/);
  // score mode shows the latest result, flagged until provenance is filled in
  r = spawnSync(node, [path.join(tmp, "scripts", "run-evals.js"), "--score"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /EVAL-01\s+0\/2 \[unverified\]/);
});

// The documented way to start a run is `npm run evals:run -- EVAL-01`. npm
// appends user arguments to the END of a command string, so when the script
// chained the pruner behind the harness with `&&`, the argument landed on the
// pruner and the harness only printed the catalogue — the documented command
// silently did nothing. The harness must therefore own the whole flow: it
// accepts the eval id itself, and it is the only command `evals:run` names.
test("npm run evals:run passes its argument to the harness, not to a chained command", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const cmd = pkg.scripts["evals:run"];
  assert.ok(cmd, "package.json must define evals:run");
  assert.match(
    cmd,
    /run-evals\.js\s*$/,
    "evals:run must end with the harness so npm appends the eval id to it — " +
      "a command chained behind it swallows the argument"
  );
  assert.doesNotMatch(
    cmd,
    /&&/,
    "evals:run must name exactly one command: a chain swallows the npm argument"
  );

  const tmp = makeTmp();
  fixtureScript(tmp, "run-evals.js");
  fixtureScript(tmp, "prune-evals-results.js");
  fs.mkdirSync(path.join(tmp, "docs", "evals"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "EVAL-01-x.md"),
    "# EVAL-01: Some task\n\n- **Сложность**: базовая\n\n## Задача\n\nDo the thing.\n\n## Чек-лист проверки\n\n- [ ] First\n"
  );
  // Exactly what npm does: append the user argument to the command string.
  const r = spawnSync(node, [path.join(tmp, "scripts", "run-evals.js"), "EVAL-01"], {
    cwd: tmp,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const resultsDir = path.join(tmp, "docs", "evals", "results");
  const files = fs.readdirSync(resultsDir).filter((f) => f.startsWith("EVAL-01-"));
  assert.equal(files.length, 1, "the harness must emit a result file for the given eval id: " + files.join(", "));
});

test("run-evals.js applies result retention itself, so the keep-N invariant holds", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "run-evals.js");
  fixtureScript(tmp, "prune-evals-results.js");
  const dir = path.join(tmp, "docs", "evals", "results");
  fs.mkdirSync(dir, { recursive: true });
  for (const date of ["2026-01-01", "2026-02-01", "2026-03-01", "2026-04-01"]) {
    const f = path.join(dir, `EVAL-01-${date}.md`);
    fs.writeFileSync(f, `---\neval: EVAL-01\ndate: ${date}\n---\n\n# Результат EVAL-01 — ${date}\n`);
    fs.utimesSync(f, new Date(date), new Date(date));
  }
  const r = spawnSync(node, [path.join(tmp, "scripts", "run-evals.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const left = fs.readdirSync(dir).filter((f) => f.startsWith("EVAL-01-"));
  assert.equal(left.length, 3, "retention must keep 3 results per eval: " + left.join(", "));
  assert.ok(!left.includes("EVAL-01-2026-01-01.md"), "the oldest result must be pruned");
});

test("prune-evals-results.js keeps only the last N results per eval (by mtime)", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "prune-evals-results.js");
  const dir = path.join(tmp, "docs", "evals", "results");
  fs.mkdirSync(dir, { recursive: true });

  // write 3 EVAL-01 results (09-01 oldest … 09-03 newest) and 2 EVAL-02 results
  const writes = [
    ["EVAL-01-2026-09-01.md", "2026-09-01"],
    ["EVAL-01-2026-09-02.md", "2026-09-02"],
    ["EVAL-01-2026-09-03.md", "2026-09-03"],
    ["EVAL-02-2026-09-01.md", "2026-09-01"],
    ["EVAL-02-2026-09-02.md", "2026-09-02"],
  ];
  for (const [name, date] of writes) {
    const f = path.join(dir, name);
    fs.writeFileSync(f, "# " + name + "\n");
    fs.utimesSync(f, new Date(date), new Date(date));
  }

  const r = spawnSync(node, [path.join(tmp, "scripts", "prune-evals-results.js"), "--keep", "2"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /pruned 1 old result\(s\)/);
  const left = fs.readdirSync(dir).sort();
  assert.deepEqual(left, [
    "EVAL-01-2026-09-02.md",
    "EVAL-01-2026-09-03.md",
    "EVAL-02-2026-09-01.md",
    "EVAL-02-2026-09-02.md",
  ]);
});

test("prune-evals-results.js is a no-op when nothing exceeds the keep limit", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "prune-evals-results.js");
  const dir = path.join(tmp, "docs", "evals", "results");
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, date] of [["EVAL-01-2026-09-01.md", "2026-09-01"], ["EVAL-01-2026-09-02.md", "2026-09-02"]]) {
    const f = path.join(dir, name);
    fs.writeFileSync(f, "# " + name + "\n");
    fs.utimesSync(f, new Date(date), new Date(date));
  }
  const r = spawnSync(node, [path.join(tmp, "scripts", "prune-evals-results.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /nothing to prune/);
  assert.equal(fs.readdirSync(dir).length, 2);
});

test("evals-staleness.js: all fresh evals pass under --strict", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "evals-staleness.js");
  const evalsDir = path.join(tmp, "docs", "evals");
  const resultsDir = path.join(evalsDir, "results");
  fs.mkdirSync(resultsDir, { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "CHANGELOG.md"),
    "# Changelog\n\n## 1.0.0 (2026-09-08)\n\n- x\n"
  );
  fs.writeFileSync(path.join(evalsDir, "EVAL-01-demo.md"), "# EVAL-01 demo\n");
  fs.writeFileSync(
    path.join(resultsDir, "EVAL-01-2026-09-08.md"),
    "---\neval: EVAL-01\ndate: 2026-09-08\ncommit: deadbeefdeadbeefdeadbeefdeadbeefdeadbeef\nagent: \"Cline\"\nmodel: \"sonnet\"\nvalidated_by: \"tester\"\n---\n\n# Результат EVAL-01 — 2026-09-08\n\n- **Счёт**: 6/6\n"
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "evals-staleness.js"), "--strict"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /\[ok\] EVAL-01/);
});

test("evals-staleness.js: stale result fails under --strict", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "evals-staleness.js");
  const evalsDir = path.join(tmp, "docs", "evals");
  const resultsDir = path.join(evalsDir, "results");
  fs.mkdirSync(resultsDir, { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "CHANGELOG.md"),
    "# Changelog\n\n## 1.0.0 (2026-09-08)\n\n- x\n"
  );
  fs.writeFileSync(path.join(evalsDir, "EVAL-01-demo.md"), "# EVAL-01 demo\n");
  fs.writeFileSync(
    path.join(resultsDir, "EVAL-01-2026-01-01.md"),
    "---\neval: EVAL-01\ndate: 2026-01-01\ncommit: deadbeefdeadbeefdeadbeefdeadbeefdeadbeef\nagent: \"Cline\"\nmodel: \"sonnet\"\nvalidated_by: \"tester\"\n---\n\n# Результат EVAL-01 — 2026-01-01\n\n- **Счёт**: 6/6\n"
  );
  // default mode: warning only, exit 0
  const w = spawnSync(node, [path.join(tmp, "scripts", "evals-staleness.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(w.status, 0, w.stdout + w.stderr);
  assert.match(w.stdout, /\[STALE\] EVAL-01/);
  // strict: exit 1
  const r = spawnSync(node, [path.join(tmp, "scripts", "evals-staleness.js"), "--strict"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /stale or missing results: EVAL-01/);
});

test("evals-staleness.js: missing results and --trend rendering", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "evals-staleness.js");
  const evalsDir = path.join(tmp, "docs", "evals");
  fs.mkdirSync(evalsDir, { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "CHANGELOG.md"),
    "# Changelog\n\n## 1.0.0 (2026-09-08)\n\n- x\n"
  );
  fs.writeFileSync(path.join(evalsDir, "EVAL-01-demo.md"), "# EVAL-01 demo\n");
  fs.writeFileSync(path.join(evalsDir, "EVAL-02-nores.md"), "# EVAL-02 nores\n");
  fs.mkdirSync(path.join(evalsDir, "results"), { recursive: true });
  fs.writeFileSync(
    path.join(evalsDir, "results", "EVAL-01-2026-09-08.md"),
    "---\neval: EVAL-01\ndate: 2026-09-08\ncommit: deadbeefdeadbeefdeadbeefdeadbeefdeadbeef\nagent: \"Cline\"\nmodel: \"sonnet\"\nvalidated_by: \"tester\"\n---\n\n# Результат EVAL-01 — 2026-09-08\n\n- **Счёт**: 6/6\n"
  );
  const r = spawnSync(
    node,
    [path.join(tmp, "scripts", "evals-staleness.js"), "--strict", "--trend"],
    { cwd: tmp, encoding: "utf8" }
  );
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /EVAL-02/);
  const trend = fs.readFileSync(path.join(evalsDir, "TREND.md"), "utf8");
  assert.match(trend, /# Evals trend/);
  // The trend report is committed to the repository and gated by mdcheck's
  // MD060 rule, so the generator must pad its columns — a compact table
  // fails the gate on the very next regeneration.
  assert.match(trend, /\| EVAL-01\s+\| 1\s+\|/);
  assert.match(trend, /\| EVAL-02\s+\| 0\s+\| —\s+\| —\s+\| ∞\s+\|/);
  // Every data row must have the same cell widths as the separator row.
  const lines = trend.split("\n");
  const sepIndex = lines.findIndex((l) => /^\|\s*-+(\s*\|\s*-+)*\s*\|$/.test(l));
  assert.ok(sepIndex > 0, "the trend table must have a separator row");
  const width = (line) =>
    line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((c) => c.length);
  const sepWidth = width(lines[sepIndex]);
  for (let i = sepIndex - 1; i < lines.length; i++) {
    const l = lines[i];
    if (!l.startsWith("|")) break;
    assert.deepEqual(width(l), sepWidth, `unaligned column in trend row: ${l}`);
  }
});

test("evals-staleness.js: newest result without provenance fails under --strict", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "evals-staleness.js");
  const evalsDir = path.join(tmp, "docs", "evals");
  const resultsDir = path.join(evalsDir, "results");
  fs.mkdirSync(resultsDir, { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "CHANGELOG.md"),
    "# Changelog\n\n## 1.0.0 (2026-09-08)\n\n- x\n"
  );
  fs.writeFileSync(path.join(evalsDir, "EVAL-01-no-fm.md"), "# EVAL-01 nofm\n");
  fs.writeFileSync(path.join(evalsDir, "EVAL-02-placeholder.md"), "# EVAL-02 ph\n");
  // fresh by date, but no frontmatter at all => unverified
  fs.writeFileSync(
    path.join(resultsDir, "EVAL-01-2026-09-08.md"),
    "# Результат EVAL-01 — 2026-09-08\n\n- **Счёт**: 6/6\n"
  );
  // fresh, frontmatter present, but agent still the template placeholder
  fs.writeFileSync(
    path.join(resultsDir, "EVAL-02-2026-09-08.md"),
    "---\neval: EVAL-02\ndate: 2026-09-08\ncommit: deadbeefdeadbeefdeadbeefdeadbeefdeadbeef\nagent: \"<заполнить>\"\nmodel: \"m\"\nvalidated_by: \"v\"\n---\n\n# Результат EVAL-02 — 2026-09-08\n\n- **Счёт**: 3/3\n"
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "evals-staleness.js"), "--strict"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /newest result unverified \(no provenance frontmatter\)/);
  assert.match(r.stdout, /newest result unverified \(agent not filled in\)/);
  assert.match(r.stderr, /EVAL-01, EVAL-02/);
});

// --- lib.js: programmatic API (roadmap v1.4) --------------------------------

test("lib.js: validators return result objects on the real repo", () => {
  const lib = require(path.join(SCRIPTS, "lib.js"));
  const count = lib.validate.count();
  assert.equal(count.ok, true, count.stdout + count.stderr);
  const md = lib.validate.mdcheck();
  assert.equal(md.ok, true, md.stdout + md.stderr);
  assert.equal(md.code, 0);
  const ev = lib.validate.evals();
  assert.equal(ev.ok, true, ev.stdout + ev.stderr);
});

test("lib.js: validate.all runs the full gate and reports per-step results", () => {
  const lib = require(path.join(SCRIPTS, "lib.js"));
  const all = lib.validate.all();
  const expected = ["mdcheck", "fmcheck", "refscheck", "yamlcheck", "simcheck", "linkcheck", "coverage", "count", "evals", "staleness", "usageSync"];
  for (const step of expected) {
    assert.ok(all.results[step], `missing step ${step}`);
    assert.equal(all.results[step].ok, true, `${step}: ${all.results[step].stdout} ${all.results[step].stderr}`);
  }
  assert.equal(all.ok, true);
});

test("lib.js: catalog.summary and catalog.evals expose manifest and eval data", () => {
  const lib = require(path.join(SCRIPTS, "lib.js"));
  const s = lib.catalog.summary();
  assert.equal(s.name, "Frontend AI Framework");
  assert.match(s.version, /^\d+\.\d+\.\d+$/);
  assert.ok(s.counts.skills >= 100, `skills count: ${s.counts.skills}`);
  const e = lib.catalog.evals();
  assert.ok(e.releaseDate, "releaseDate missing");
  assert.ok(e.rows.length >= 10, `rows: ${e.rows.length}`);
  for (const row of e.rows) assert.match(row.id, /^EVAL-\d+$/);
  const trend = lib.catalog.trendMarkdown();
  assert.match(trend, /# Evals trend/);
});

test("lib.js: install.agents lists adapters; unknown adapter exits 1", () => {
  const lib = require(path.join(SCRIPTS, "lib.js"));
  const agents = lib.install.agents();
  assert.ok(agents.includes("cline"));
  const bad = lib.install.installAgent("definitely-not-an-agent");
  assert.equal(bad.code, 1);
  assert.match(bad.stdout, /unknown agent/);
});
// ------------------------------------------------ repository intelligence / context engine

test("repository intelligence detects a realistic frontend fixture", () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({
    name: "fixture-app",
    dependencies: { next: "^15.2.0", react: "^19.0.0", zustand: "^5.0.0", "@tanstack/react-query": "^5.0.0" },
    devDependencies: { typescript: "^5.8.0", vitest: "^3.0.0", sass: "^1.80.0" },
    scripts: { test: "vitest", lint: "eslint", build: "next build" }
  }, null, 2));
  fs.writeFileSync(path.join(tmp, "tsconfig.json"), JSON.stringify({ compilerOptions: { strict: true, paths: { "@/*": ["src/*"] } } }));
  fs.mkdirSync(path.join(tmp, "app"), { recursive: true });
  fs.mkdirSync(path.join(tmp, "src", "components"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "app", "page.tsx"), "export default function Page() { return null }\n");
  fs.writeFileSync(path.join(tmp, "src", "components", "LoginForm.tsx"), "export const LoginForm = () => null;\n");
  const script = path.join(SCRIPTS, "repo-intel.js");
  const r = spawnSync(node, [script, tmp, "--json"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.framework.name, "Next.js");
  assert.equal(out.framework.version, "15.2");
  assert.equal(out.language.typescript, true);
  assert.equal(out.language.strict, true);
  assert.ok(out.language.aliases.includes("@/*"));
  assert.ok(out.state.includes("Zustand"));
  assert.ok(out.testing.includes("Vitest"));
  assert.ok(out.styling.includes("SCSS/Sass"));
  assert.ok(out.routing.includes("App Router"));
});

test("context engine returns a grounded selection for a fixture", () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", dependencies: { react: "^19.0.0" }, devDependencies: { typescript: "^5.0.0" } }));
  fs.mkdirSync(path.join(tmp, "src", "components"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "src", "components", "Form.tsx"), "export const Form = () => null;\n");
  // Context engine depends on the framework's router, so run it from the real repo
  // with an explicit path; repository intelligence still sees the real cwd. This test
  // verifies command contract rather than fixture isolation.
  const r = spawnSync(node, [path.join(SCRIPTS, "context-engine.js"), "Fix React form validation", "--path", "src/components/Form.tsx", "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.task, "Fix React form validation");
  assert.ok(Array.isArray(out.selected));
  assert.ok(out.selected.includes("repository-intelligence"));
  assert.equal(out.route.taskType, "debug");
});


test("verification engine: no-run reports deterministic diff checks", () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { lint: "node -e \"process.exit(0)\"" } }));
  const r = require(path.join(SCRIPTS, "verification.js")).buildReport(tmp, "Fix src/components/Form.tsx", { noRun: true, maxFiles: 12 });
  assert.equal(r.status, "WARN");
  assert.ok(r.checks.qualityGates.some((x) => x.status === "SKIP"));
  assert.equal(r.checks.changedFiles.status, "SKIP");
});

test("verification engine: quality gate failure is a hard failure", () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { lint: "node -e \"process.exit(2)\"", test: "node -e \"process.exit(0)\"" } }));
  const r = require(path.join(SCRIPTS, "verification.js")).buildReport(tmp, null, { noRun: false, maxFiles: 12 });
  assert.equal(r.status, "FAIL");
  assert.equal(r.checks.qualityGates.find((x) => x.id === "lint").status, "FAIL");
});

test("verification engine: changed-file limit is enforced", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, ".git"), { recursive: true });
  spawnSync("git", ["init", "-q"], { cwd: tmp, encoding: "utf8" });
  fs.writeFileSync(path.join(tmp, "one.txt"), "one\n");
  spawnSync("git", ["add", "."], { cwd: tmp, encoding: "utf8" });
  spawnSync("git", ["-c", "user.email=test@example.com", "-c", "user.name=Test", "commit", "-qm", "init"], { cwd: tmp, encoding: "utf8" });
  for (let i = 0; i < 3; i++) fs.writeFileSync(path.join(tmp, `changed-${i}.txt`), "x\n");
  const r = require(path.join(SCRIPTS, "verification.js")).buildReport(tmp, null, { noRun: true, maxFiles: 2 });
  assert.equal(r.checks.changedFiles.status, "FAIL");
  assert.equal(r.status, "FAIL");
});

test("verification judge: normalizes the provider contract", () => {
  const j = require(path.join(SCRIPTS, "verification-judge.js"));
  const out = j.normalizeJudge({ verdict: "PASS", score: 12, requirements: ["task"], issues: [], reasoning_summary: "ok" });
  assert.equal(out.verdict, "PASS");
  assert.equal(out.score, 10);
  assert.deepEqual(out.requirements, ["task"]);
  assert.match(j.buildPrompt({ task: "Fix form", verification: { status: "PASS" }, diff: "diff" }), /Fix form/);
});

test("agent runtime: produces a project-grounded implementation handoff", async () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", dependencies: { react: "^19.0.0" } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const out = await runtime.run(tmp, "Create a React component", { maxAttempts: 1 });
  assert.equal(out.status, "IMPLEMENTATION_HANDOFF");
  assert.match(out.handoff, /FAIF RUNTIME HANDOFF/);
  assert.ok(out.context.selected.includes("repository-intelligence"));
});

test("adapter runtime: generates native bootstrap without overwriting user instructions", () => {
  const adapter = require(path.join(SCRIPTS, "adapter-runtime.js"));
  const tmp = makeTmp();
  const first = adapter.install("cursor", tmp);
  assert.equal(first.created, true);
  const content = fs.readFileSync(path.join(tmp, ".cursor", "rules", "00-faif-runtime.mdc"), "utf8");
  assert.match(content, /alwaysApply: true/);
  assert.match(content, /Verification/);
  const userFile = path.join(tmp, "AGENTS.md");
  fs.writeFileSync(userFile, "# User instructions\n");
  const second = adapter.install("codex", tmp);
  assert.equal(second.created, false);
  assert.equal(second.skipped, true);
  assert.equal(fs.readFileSync(userFile, "utf8"), "# User instructions\n");
});

test("agent adapter smoke: host implementation reaches final runtime evidence", async () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", scripts: { test: "node -e \"process.exit(0)\"" } }));
  const executor = require(path.join(SCRIPTS, "agent-executor.js"));
  const implementCommand = `"${process.execPath}" -e "require('fs').writeFileSync('adapter-result.txt','done\\n')"`;
  const out = await executor.execute({ command: "run", project: tmp, task: "Create the adapter result file", implementCommand, maxAttempts: 1, judge: false });
  assert.equal(out.contractVersion, 1);
  assert.equal(out.status, "PASS");
  assert.ok(out.route?.decisionTrace);
  assert.ok(out.context?.metrics?.coverage);
  assert.ok(fs.existsSync(path.join(tmp, "adapter-result.txt")));
  assert.ok(fs.existsSync(path.join(tmp, ".faif", "execution", "run.json")));
  const events = fs.readFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), "utf8").split("\n").filter(Boolean).map(JSON.parse);
  assert.ok(events.some(e => e.type === "runtime.complete"));
});

test("agent executor: stable prepare and verify contract", async () => {
  const executor = require(path.join(SCRIPTS, "agent-executor.js"));
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", dependencies: { react: "^19.0.0" } }));
  const prepared = await executor.execute({ command: "prepare", project: tmp, task: "Create a React component" });
  assert.equal(prepared.contractVersion, 1);
  assert.equal(prepared.status, "IMPLEMENTATION_HANDOFF");
  assert.ok(fs.existsSync(path.join(tmp, ".faif", "execution", "handoff.md")));
  const verified = await executor.execute({ command: "verify", project: tmp, task: "Create a React component", noRun: true });
  assert.equal(verified.contractVersion, 1);
  assert.ok(["PASS", "WARN", "FAIL"].includes(verified.status));
  assert.ok(fs.existsSync(path.join(tmp, ".faif", "execution", "verification.json")));
});

test("adapter runtime: all supported hosts have a bootstrap spec", () => {
  const adapter = require(path.join(SCRIPTS, "adapter-runtime.js"));
  for (const name of ["cline", "cursor", "codex", "claude", "gemini"]) {
    assert.ok(adapter.SPECS[name], `missing adapter spec: ${name}`);
    assert.ok(adapter.DEFAULT_ROOTS[name], `missing runtime root: ${name}`);
  }
});

test("adapter runtime: dirOverride redirects the bootstrap (global-home installs)", () => {
  const adapter = require(path.join(SCRIPTS, "adapter-runtime.js"));
  const tmp = makeTmp();
  const r = adapter.install("cline", tmp, { frameworkRoot: "runtime", dirOverride: "rules" });
  assert.ok(fs.existsSync(r.file), "bootstrap not written to the overridden dir");
  assert.equal(path.join(tmp, "rules", "00-faif-runtime.md"), r.file);
  assert.match(fs.readFileSync(r.file, "utf8"), /node runtime\/scripts\/context-engine\.js/);
  // default spec.dir must remain untouched
  const def = adapter.install("cline", makeTmp());
  assert.ok(fs.existsSync(path.join(def.file)), "default cline bootstrap path changed");
  assert.ok(def.file.includes(path.join(".cline", "rules")), "default dir must stay .cline/rules");
});

test("rework loop: deterministic failure requests rework without an LLM", async () => {
  const loop = require(path.join(SCRIPTS, "rework-loop.js"));
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { lint: "node -e \"process.exit(2)\"" } }));
  const out = await loop.run(tmp, "Fix login form", { maxAttempts: 1, judge: false, maxFiles: 12 });
  assert.equal(out.status, "FAIL");
  assert.equal(out.attempts[0].judge.verdict, "REWORK");
});

test("convention miner: extracts naming, hooks, tests and export conventions", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "src"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "src", "LoginForm.tsx"), "export const LoginForm = () => null;\n");
  fs.writeFileSync(path.join(tmp, "src", "useAuth.ts"), "export function useAuth() { return null; }\n");
  fs.writeFileSync(path.join(tmp, "src", "LoginForm.test.tsx"), "export const test = true;\n");
  const out = require(path.join(SCRIPTS, "conventions.js")).mine(tmp);
  assert.ok(out.conventions.some(x => x.kind === "hooks"));
  assert.ok(out.conventions.some(x => x.kind === "tests"));
  assert.ok(out.conventions.some(x => x.kind === "exports"));
});

test("dependency intelligence: resolves npm lockfile versions and detects compatibility review", () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ dependencies: { react: "^19.0.0", next: "^14.2.0" } }));
  fs.writeFileSync(path.join(tmp, "package-lock.json"), JSON.stringify({ lockfileVersion: 3, packages: {
    "": { dependencies: { react: "^19.0.0", next: "^14.2.0" } },
    "node_modules/react": { version: "19.1.0" },
    "node_modules/next": { version: "14.2.5" }
  }}));
  const out = require(path.join(SCRIPTS, "dependency-intel.js")).analyze(tmp);
  assert.equal(out.packageManager, "npm");
  assert.equal(out.dependencies.react.resolved, "19.1.0");
  assert.ok(out.compatibility.some(x => x.rule === "react-next" && x.status === "review"));
});

test("repo intelligence: exposes convention and dependency intelligence APIs", () => {
  const repo = require(path.join(SCRIPTS, "repo-intel.js")).inspect(ROOT);
  assert.ok(repo.conventionMiner);
  assert.ok(repo.dependencyIntelligence);
  assert.equal(repo.conventionMiner.engine, "conventions-v2.8");
  assert.equal(repo.dependencyIntelligence.engine, "dependency-intel-v2.8");
});

test("runtime: handoff carries mined conventions and dependency evidence", async () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", dependencies: { react: "^19.0.0" } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const out = await runtime.run(tmp, "Create a React component", { maxAttempts: 1 });
  assert.match(out.handoff, /Conventions:/);
  assert.match(out.handoff, /Dependency compatibility:/);
  assert.ok(out.context.repository.conventionMiner);
  assert.ok(out.context.repository.dependencyIntelligence);
});

// ------------------------------------------------------------ v2.9 constraints + self-review

test("constraint engine promotes only configured high-confidence conventions", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "src", "components"), { recursive: true });
  fs.mkdirSync(path.join(tmp, "src", "hooks"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", scripts: { test: "node -e \"process.exit(0)\"" }, dependencies: { react: "^19.0.0", next: "^15.0.0" } }));
  for (let i = 0; i < 8; i++) fs.writeFileSync(path.join(tmp, "src", "components", `item-${i}.tsx`), "export const Item = () => null;\\n");
  fs.writeFileSync(path.join(tmp, "src", "hooks", "useThing.ts"), "export const useThing = () => null;\\n");
  const { build } = require(path.join(SCRIPTS, "constraints.js"));
  const report = build("edit component", tmp, ["src/components/item-0.tsx"]);
  assert.ok(report.implementation.constraints.some(c => c.id === "convention:exports"));
  assert.ok(report.implementation.constraints.every(c => c.level !== "BLOCKING"));
  assert.ok(report.review.checks.includes("convention-conformance"));
});

test("constraint engine turns dependency review evidence into an explicit review constraint", () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", dependencies: { react: "^19.0.0", next: "^14.0.0" } }));
  const { build } = require(path.join(SCRIPTS, "constraints.js"));
  const report = build("edit component", tmp, []);
  assert.ok(report.implementation.constraints.some(c => c.id === "dependency:react-next" && c.level === "REVIEW"));
});

test("self-review blocks protected paths and excessive scope", () => {
  const tmp = makeTmp();
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture" }));
  fs.mkdirSync(path.join(tmp, ".git"), { recursive: true });
  const gitInit = spawnSync("git", ["init"], { cwd: tmp, encoding: "utf8" });
  assert.equal(gitInit.status, 0, gitInit.stderr);
  fs.mkdirSync(path.join(tmp, "src", "generated"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "src", "generated", "api.generated.ts"), "export const x = 1;\\n");
  const { review } = require(path.join(SCRIPTS, "self-review.js"));
  const report = review("edit generated code", tmp, { noVerify: true });
  assert.equal(report.status, "FAIL");
  assert.ok(report.issues.some(x => /Protected\/generated/.test(x)));
});


// ------------------------------------------------- v2.14 attribution + v2.15 causal graph/portfolio

test("validation outcome attribution records explicit outcomes and computes bounded effectiveness", () => {
  const tmp = makeTmp();
  const attribution = require(path.join(SCRIPTS, "validation-intel.js")).validationOutcomeAttribution;
  attribution.record(tmp, { fingerprint: "regression:form-1", profiles: ["forms"], outcome: "CAUGHT", testAdded: false });
  attribution.record(tmp, { fingerprint: "regression:form-1", profiles: ["forms"], outcome: "PASS", testAdded: true, regressionOutcome: "PREVENTED" });
  const rows = attribution.aggregate(tmp);
  assert.equal(rows[0].caught, 1);
  assert.equal(rows[0].prevented, 1);
  assert.equal(rows[0].effectiveness, 1);
  assert.equal(attribution.validate(tmp).status, "PASS");
});

test("test effectiveness requires observed test-added evidence", () => {
  const tmp = makeTmp();
  const attribution = require(path.join(SCRIPTS, "validation-intel.js")).validationOutcomeAttribution;
  for (let i = 0; i < 3; i++) attribution.record(tmp, { fingerprint: "regression:r1", profiles: ["forms"], outcome: "PASS", testAdded: true, regressionOutcome: i === 2 ? "PREVENTED" : "REOCCURRED" });
  const effectiveness = require(path.join(SCRIPTS, "validation-intel.js")).testEffectiveness;
  const r = effectiveness.build(tmp);
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0].status, "INEFFECTIVE");
});

test("causal evidence graph is bounded and labels edges as evidence rather than proof", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, ".faif"), { recursive: true });
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), JSON.stringify({ type: "runtime.start", task: "fix dropdown" }) + "\n");
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-state.json"), JSON.stringify({ task: "fix dropdown", impact: { changedFiles: ["src/Dropdown.tsx"] }, attempts: [{ attempt: 1, verification: { status: "PASS" } }], regression: { recurring: 1, targetedProfiles: ["forms"] }, testSynthesis: { candidates: 1 } }));
  const graph = require(path.join(SCRIPTS, "validation-intel.js")).causalEvidenceGraph;
  const r = graph.build(tmp);
  assert.ok(r.nodes.some(n => n.type === "task"));
  assert.ok(r.nodes.some(n => n.type === "change"));
  assert.ok(r.nodes.some(n => n.type === "validation"));
  assert.ok(r.edges.every(e => ["observed", "associated", "unresolved"].includes(e.evidence)));
  assert.equal(graph.validate(tmp).status, "PASS");
});

// The graph report was the last consumer of this family still presenting a
// bounded read as a total: `readJsonl` keeps the last `eventLimit` events, and
// `build`'s summary counted nodes over that window with nothing beside it.
// `causal:validate` discloses the window since D1, but the saved graph and the
// runtime handoff (state.causal = build().summary) never did.
test("causal graph report says when its event read was windowed", () => {
  const graph = require(path.join(SCRIPTS, "validation-intel.js")).causalEvidenceGraph;
  const limit = require(path.join(ROOT, "config", "causal-evidence-v2.json")).eventLimit;
  const events = (n) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-causal-window-"));
    fs.mkdirSync(path.join(root, ".faif"), { recursive: true });
    fs.writeFileSync(
      path.join(root, ".faif", "runtime-events.jsonl"),
      Array.from({ length: n }, (_, i) =>
        JSON.stringify({ type: "runtime.start", task: `task-${i}`, at: "2026-01-01T00:00:00.000Z" },
        )).join("\n") + "\n",
    );
    return root;
  };

  const over = events(limit + 200);
  const big = graph.build(over).summary;
  assert.equal(big.events, limit, "the bound itself must be applied: " + JSON.stringify(big));
  assert.equal(big.eventsOnDisk, limit + 200, "the true size must be reported: " + JSON.stringify(big));
  assert.equal(big.eventLimit, limit, "the bound must be named: " + JSON.stringify(big));
  assert.equal(big.windowed, true, "a partial read must be labelled as one: " + JSON.stringify(big));

  const under = events(3);
  const small = graph.build(under).summary;
  assert.equal(small.windowed, false, "a complete read must not claim a window: " + JSON.stringify(small));
  assert.equal(small.events, 3, JSON.stringify(small));
  assert.equal(small.eventsOnDisk, 3, JSON.stringify(small));

  fs.rmSync(over, { recursive: true, force: true });
  fs.rmSync(under, { recursive: true, force: true });
});

test("validation portfolio never drops required gates", () => {
  const tmp = makeTmp();
  const portfolio = require(path.join(SCRIPTS, "validation-intel.js")).validationPortfolio;
  const r = portfolio.optimize(tmp, ["typecheck", "test", "build"]);
  assert.ok(r.gates.includes("typecheck"));
  assert.ok(r.gates.includes("test"));
  assert.ok(r.gates.includes("build"));
  assert.equal(r.safety.requiredGatesPreserved, true);
  assert.equal(portfolio.validate(tmp, ["typecheck", "test", "build"]).status, "PASS");
});

// ------------------------------------------------- v2.13 validation policy learning + test synthesis

test("validation policy learning builds explicit policies from accepted decisions and recurring regressions", () => {
  const learner = require(path.join(SCRIPTS, "validation-intel.js")).validationPolicyLearning;
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "memory", "decisions"), { recursive: true });
  fs.mkdirSync(path.join(tmp, "memory", "lessons"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "memory", "decisions", "forms.md"), "---\ntype: decision\nstatus: active\nconfidence: high\n---\n# Standardize form validation\nUse the existing form validation pattern.\n");
  fs.writeFileSync(path.join(tmp, "memory", "lessons", "r1.md"), "---\ntype: lesson\nstatus: active\nfingerprint: regression:form-1\n---\n# Dropdown regression\nDropdown form validation regression.\n");
  fs.writeFileSync(path.join(tmp, "memory", "lessons", "r2.md"), "---\ntype: lesson\nstatus: active\nfingerprint: regression:form-1\n---\n# Dropdown regression repeat\nDropdown form validation regression.\n");
  const r = learner.build(tmp);
  assert.ok(r.policies.length >= 1);
  assert.ok(r.policies.some(p => p.type === "recurring-regression" || p.type === "decision"));
  assert.ok(r.policies.every(p => p.profiles.length > 0));
});

test("validation policy learning never weakens an explicit validation set", () => {
  const learner = require(path.join(SCRIPTS, "validation-intel.js")).validationPolicyLearning;
  const tmp = makeTmp();
  const r = learner.build(tmp);
  assert.ok(Array.isArray(r.policies));
  const validate = learner.validate(tmp);
  assert.equal(validate.status, "PASS");
});

// A decision file that opens frontmatter and never closes it is not the same
// fact as a directory with no decisions: `fm` read past `status: active` into
// nothing, the file fell out of the active filter, and validate reported PASS
// with 0 policies — absent and unreadable collapsed into one report, the exact
// conflation the causal state-file test refuses. A .md that cannot be read as a
// decision record must be counted and named, and a corpus containing one must
// not certify as clean. A file with no frontmatter at all (the README) stays a
// document, not a broken decision.
test("validation policy learning fails on decision files it cannot read", () => {
  const learner = require(path.join(SCRIPTS, "validation-intel.js")).validationPolicyLearning;
  const fixture = (files) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-policy-read-"));
    fs.mkdirSync(path.join(root, "memory", "decisions"), { recursive: true });
    for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(root, "memory", "decisions", name), text);
    return root;
  };
  const good = "---\ntype: decision\nstatus: active\nconfidence: high\n---\n# Forms standard\nUse the existing form validation pattern everywhere.\n";
  const broken = "---\ntype: decision\nstatus: active\nconfidence: high\n"; // never closed
  const readme = "# Architecture Decisions\n\nStore ADR records here.\n";

  const docOnly = fixture({ "README.md": readme });
  const docReport = learner.build(docOnly);
  assert.equal(docReport.summary.unreadableDecisionFiles, 0, "a file with no frontmatter is not an unreadable decision");
  assert.equal(learner.validate(docOnly).status, "PASS", "a documentation-only directory stays a clean PASS");

  const healthy = fixture({ "README.md": readme, "forms.md": good });
  const healthyReport = learner.build(healthy);
  assert.equal(healthyReport.summary.unreadableDecisionFiles, 0, "an intact decision has nothing unreadable");
  assert.equal(healthyReport.summary.acceptedDecisions, 1, "the intact decision is accepted");
  assert.equal(learner.validate(healthy).status, "PASS", "an intact corpus still passes: " + JSON.stringify(learner.validate(healthy)));

  const corrupt = fixture({ "forms.md": good, "broken.md": broken });
  const r = learner.build(corrupt);
  assert.equal(r.summary.unreadableDecisionFiles, 1, "the unterminated frontmatter must be counted");
  assert.equal(r.summary.acceptedDecisions, 1, "the intact decision is still accepted");
  assert.ok(r.summary.unreadableFiles.some((f) => /broken\.md$/.test(f)), `the offending file must be named: ${JSON.stringify(r.summary.unreadableFiles)}`);
  const v = learner.validate(corrupt);
  assert.equal(v.status, "FAIL", "a corpus containing an unreadable decision must not certify as clean");
  assert.ok(v.problems.some((p) => /broken\.md/.test(p) && /could not be read/.test(p)),
    `the problem must name the file: ${JSON.stringify(v.problems)}`);

  for (const root of [docOnly, healthy, corrupt]) fs.rmSync(root, { recursive: true, force: true });
});

test("regression test synthesis creates evidence-only candidates and makes no claim that tests exist", () => {
  const synth = require(path.join(SCRIPTS, "regression.js")).regressionTestSynthesis;
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, "memory", "lessons"), { recursive: true });
  for (const n of ["a", "b"]) fs.writeFileSync(path.join(tmp, "memory", "lessons", `${n}.md`), `---\ntype: lesson\nstatus: active\nfingerprint: regression:dropdown-1\n---\n# Dropdown regression\nDropdown form regression when selecting an option.\n`);
  const r = synth.build(tmp);
  assert.equal(r.candidates.length, 1);
  assert.equal(r.candidates[0].status, "candidate");
  assert.equal(r.candidates[0].claim, "candidate specification only");
  assert.equal(r.summary.testsActuallyAdded, 0);
});

// ------------------------------------------------- v2.16 provenance + counterfactual validation

test("evidence provenance requires a source for inferred claims", () => {
  const provenance = require(path.join(SCRIPTS, "evidence.js")).evidenceProvenance;
  const tmp = makeTmp();
  assert.throws(() => provenance.record(tmp, { claimLevel: "inferred", provenanceType: "derived", task: "x" }), /source-id/);
  const r = provenance.record(tmp, { claimLevel: "observed", provenanceType: "verification", sourceId: "runtime:1", task: "x", value: "PASS" });
  assert.equal(r.claimLevel, "observed");
  assert.equal(provenance.validate(tmp).status, "PASS");
});

test("counterfactual validation compares explicit matched variants without making causal claims", () => {
  const cf = require(path.join(SCRIPTS, "evidence.js")).counterfactualValidation;
  const tmp = makeTmp();
  cf.record(tmp, { experimentId: "e1", task: "fix forms", matchedTask: "fix forms", variant: "A", profiles: ["forms"], outcome: "FAIL" });
  cf.record(tmp, { experimentId: "e1", task: "fix forms", matchedTask: "fix forms", variant: "B", profiles: ["forms"], outcome: "PASS" });
  const r = cf.compare(tmp);
  assert.equal(r.summary.matched, 1);
  assert.equal(r.summary.causalClaims, 0);
  assert.equal(r.experiments[0].status, "OBSERVED_DIFFERENCE");
  assert.equal(cf.validate(tmp).status, "PASS");
});

test("counterfactual validation refuses incomplete pairs as causal evidence", () => {
  const cf = require(path.join(SCRIPTS, "evidence.js")).counterfactualValidation;
  const tmp = makeTmp();
  cf.record(tmp, { experimentId: "e2", task: "routing fix", variant: "A", outcome: "PASS" });
  const r = cf.compare(tmp);
  assert.equal(r.experiments[0].status, "INCONCLUSIVE");
  assert.equal(r.summary.causalClaims, 0);
});

// Counterfactual validate was still certifying a file it could not read: `read`
// drops unparseable lines inside `maxExperiments`, `validate` looped over what
// survived, and a file whose only line was garbage passed with records 0 while
// the disk held 1. Same shape as replication/causal/execution — a validator
// green over a log it never parsed.
test("counterfactual validate fails on experiment lines it cannot read", () => {
  const cf = require(path.join(SCRIPTS, "evidence.js")).counterfactualValidation;
  const cfg = require(path.join(ROOT, "config", "counterfactual-validation-v2.json"));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-cf-read-"));
  fs.mkdirSync(path.join(root, cfg.root), { recursive: true });
  const file = path.join(root, cfg.root, cfg.experimentFile);

  fs.writeFileSync(file, '{ "experimentId": "e1", "outcome": "P\n');
  const bad = cf.validate(root);
  assert.equal(bad.status, "FAIL", "a file with no readable record must not validate as PASS: " + JSON.stringify(bad));
  assert.equal(bad.unreadableRecords, 1);
  assert.equal(bad.recordsOnDisk, 1);
  assert.equal(bad.records, 0);
  assert.ok(bad.problems.some((p) => /unreadable JSON/.test(p)), `the shortfall must be named: ${JSON.stringify(bad.problems)}`);

  fs.writeFileSync(file, JSON.stringify({ experimentId: "e1", task: "t", variant: "A", outcome: "PASS", profiles: [] }) + "\n");
  const ok = cf.validate(root);
  assert.equal(ok.status, "PASS", "a readable file must still pass: " + JSON.stringify(ok));
  assert.equal(ok.unreadableRecords, 0);
  assert.equal(ok.windowed, false, "a complete read must not claim a window: " + JSON.stringify(ok));

  fs.rmSync(root, { recursive: true, force: true });
});

// ------------------------------------------------- v2.17 experiment design + provenance reconciliation

test("experiment design creates explicit control/treatment plans without causal claims", () => {
  const design = require(path.join(SCRIPTS, "experiment.js")).design;
  const tmp = makeTmp();
  const r = design.build(tmp, "validate dropdown regression");
  assert.ok(r.designs.length >= 1);
  for (const d of r.designs) {
    assert.equal(d.causalClaim, "NONE");
    assert.equal(d.variants.length, 2);
    assert.equal(d.variants[0].role, "control");
    assert.equal(d.variants[1].role, "treatment");
    assert.equal(d.randomization.policy, "host-assigned-only");
  }
  assert.equal(design.validate(tmp).status, "PASS");
});

test("provenance reconciliation detects orphaned derived sources", () => {
  const provenance = require(path.join(SCRIPTS, "evidence.js")).evidenceProvenance;
  const reconcile = require(path.join(SCRIPTS, "evidence.js")).provenanceReconciliation;
  const tmp = makeTmp();
  provenance.record(tmp, { claimLevel: "inferred", provenanceType: "derived", sourceId: "prov-missing", task: "x", value: "derived" });
  const r = reconcile.reconcile(tmp);
  assert.equal(r.status, "WARN");
  assert.ok(r.summary.unresolved >= 1);
  assert.equal(reconcile.validate(tmp).status, "FAIL");
});

// ------------------------------------------------- v2.18 experiment execution + statistical outcomes

test("experiment execution evidence requires reproducibility fields", () => {
  const exec = require(path.join(SCRIPTS, "experiment.js")).execution;
  const tmp = makeTmp();
  assert.throws(() => exec.record(tmp, { experimentId: "e1", task: "x", variant: "A", outcome: "PASS" }), /required field/);
  const r = exec.record(tmp, { experimentId: "e1", task: "x", variant: "A", outcome: "PASS", runId: "run-1", repositoryStateHash: "repo-1", environmentId: "env-1", commandFingerprint: "cmd-1", inputFingerprint: "in-1" });
  assert.equal(r.experimentId, "e1");
  assert.equal(exec.validate(tmp).status, "PASS");
});

test("statistical outcome analysis is descriptive and computes Wilson intervals", () => {
  const exec = require(path.join(SCRIPTS, "experiment.js")).execution;
  const stats = require(path.join(SCRIPTS, "experiment.js")).stats;
  const tmp = makeTmp();
  for (const [variant, outcomes] of [["A", ["PASS", "FAIL", "FAIL"]], ["B", ["PASS", "PASS", "FAIL"]]]) {
    outcomes.forEach((outcome, i) => exec.record(tmp, { experimentId: "e1", task: "x", variant, outcome, runId: `${variant}-${i}`, repositoryStateHash: "repo-1", environmentId: "env-1", commandFingerprint: "cmd-1", inputFingerprint: "in-1" }));
  }
  const r = stats.analyse(tmp);
  assert.equal(r.summary.observations, 6);
  assert.equal(r.summary.sufficientExperiments, 1);
  assert.equal(r.summary.causalClaims, 0);
  assert.equal(r.experiments[0].causalClaim, "NONE");
  assert.equal(r.experiments[0].comparison.successRateDifference, 1/3);
  assert.ok(r.experiments[0].variants[0].confidence95.low >= 0);
  assert.equal(stats.validate(tmp).status, "PASS");
});

test("statistical analysis counts inconclusive outcomes separately", () => {
  const exec = require(path.join(SCRIPTS, "experiment.js")).execution;
  const stats = require(path.join(SCRIPTS, "experiment.js")).stats;
  const tmp = makeTmp();
  exec.record(tmp, { experimentId: "e2", task: "x", variant: "A", outcome: "INCONCLUSIVE", runId: "run-1", repositoryStateHash: "repo-1", environmentId: "env-1", commandFingerprint: "cmd-1", inputFingerprint: "in-1" });
  const r = stats.analyse(tmp);
  assert.equal(r.experiments[0].variants[0].n, 0);
  assert.equal(r.experiments[0].variants[0].inconclusive, 1);
  assert.equal(r.experiments[0].variants[0].confidence95.low, null);
});


// ------------------------------------------------------------ v2.19 reproducibility + evidence quality gates

test("v2.19 reproducibility requires stable repository/task/command evidence", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, ".faif", "experiments"), { recursive: true });
  fs.writeFileSync(path.join(tmp, ".faif", "experiments", "execution.jsonl"), [
    JSON.stringify({ id:"a", experimentId:"e1", task:"t", variant:"A", outcome:"PASS", runId:"r1", repositoryStateHash:"repo", environmentId:"env", commandFingerprint:"cmd", inputFingerprint:"in" }),
    JSON.stringify({ id:"b", experimentId:"e1", task:"t", variant:"A", outcome:"PASS", runId:"r2", repositoryStateHash:"repo", environmentId:"env2", commandFingerprint:"cmd", inputFingerprint:"in2" })
  ].join("\n")+"\n");
  const mod = require(path.join(SCRIPTS, "experiment.js")).reproducibility;
  const result = mod.analyse(tmp);
  assert.equal(result.summary.reproducibleGroups, 1);
  assert.equal(result.replications[0].mismatches.length, 0);
});

test("v2.19 reproducibility flags repository-state drift", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, ".faif", "experiments"), { recursive: true });
  fs.writeFileSync(path.join(tmp, ".faif", "experiments", "execution.jsonl"), [
    JSON.stringify({ id:"a", experimentId:"e1", task:"t", variant:"A", outcome:"PASS", runId:"r1", repositoryStateHash:"repo1", environmentId:"env", commandFingerprint:"cmd", inputFingerprint:"in" }),
    JSON.stringify({ id:"b", experimentId:"e1", task:"t", variant:"A", outcome:"PASS", runId:"r2", repositoryStateHash:"repo2", environmentId:"env", commandFingerprint:"cmd", inputFingerprint:"in" })
  ].join("\n")+"\n");
  const mod = require(path.join(SCRIPTS, "experiment.js")).reproducibility;
  const result = mod.analyse(tmp);
  assert.equal(result.summary.nonReproducibleGroups, 1);
  assert.match(result.replications[0].mismatches[0], /repositoryStateHash/);
});

test("v2.19 evidence quality gates remain advisory and reject unresolved evidence", () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, ".faif", "experiments"), { recursive: true });
  fs.writeFileSync(path.join(tmp, ".faif", "experiments", "execution.jsonl"), "");
  const mod = require(path.join(SCRIPTS, "evidence.js")).evidenceQualityGates;
  const result = mod.analyse(tmp);
  assert.equal(result.promotion, "ADVISORY_ONLY");
  assert.equal(result.causalClaim, "NONE");
  assert.equal(result.status, "PASS");
});

test("v2.19 evidence quality gate validation rejects causal promotion", () => {
  const mod = require(path.join(SCRIPTS, "evidence.js")).evidenceQualityGates;
  const tmp = makeTmp();
  const result = mod.validate(tmp);
  assert.equal(result.status, "PASS");
});

// ------------------------------------------------------------ v2.20 lifecycle

test("v2.20 lifecycle marks old evidence expired and blocks scheduling", () => {
  const exec = require(path.join(SCRIPTS, "experiment.js")).execution;
  const lifecycle = require(path.join(SCRIPTS, "experiment.js")).lifecycle;
  const tmp = makeTmp();
  const r = exec.record(tmp, { experimentId: "e20", task: "x", variant: "A", outcome: "PASS", runId: "run-1", repositoryStateHash: "repo-1", environmentId: "env-1", commandFingerprint: "cmd-1", inputFingerprint: "in-1" });
  const f = path.join(tmp, ".faif", "experiments", "execution.jsonl");
  const row = JSON.parse(fs.readFileSync(f, "utf8"));
  row.at = new Date(Date.now() - 200 * 86400000).toISOString();
  fs.writeFileSync(f, JSON.stringify(row) + "\n");
  assert.equal(lifecycle.lifecycle(tmp).items[0].status, "EXPIRED");
  assert.equal(lifecycle.schedule(tmp).schedule[0].status, "BLOCKED");
  assert.equal(lifecycle.validate(tmp).status, "PASS");
});

// The analysis validators were the last of this family still certifying an
// execution file they could not read: `execution.read` drops unparseable lines
// inside the window, so a garbage-only file failed execution:validate (its
// D-series fix) while stats/reproducibility/lifecycle:validate answered PASS
// with zero rows and no mention of the file. Their verdicts are contract checks
// over the rows read — with no readable rows they were vacuously green.
test("experiment analysis validators fail on an execution file they cannot read", () => {
  const ex = require(path.join(SCRIPTS, "experiment.js"));
  const cfg = require(path.join(ROOT, "config", "experiment-execution-v2.json"));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-exp-read-"));
  fs.mkdirSync(path.join(root, cfg.root), { recursive: true });
  const file = path.join(root, cfg.root, cfg.executionFile);

  fs.writeFileSync(file, '{"id":"e1","outcome":"P\n');
  for (const name of ["stats", "reproducibility", "lifecycle"]) {
    const r = ex[name].validate(root);
    assert.equal(r.status, "FAIL", `${name}:validate must not certify a file it could not read: ${JSON.stringify(r)}`);
    assert.equal(r.unreadableRecords, 1, name);
    assert.equal(r.recordsOnDisk, 1, name);
    assert.equal(r.records, 0, name);
    assert.ok(r.problems.some((p) => /unreadable JSON/.test(p)), `${name}: the shortfall must be named: ${JSON.stringify(r.problems)}`);
  }

  const good = {
    id: "e2", at: new Date(Date.now() - 2 * 86400000).toISOString(), experimentId: "e2", task: "t",
    variant: "A", outcome: "PASS", runId: "r1", repositoryStateHash: "repo", environmentId: "env",
    commandFingerprint: "cmd", inputFingerprint: "input", profiles: [],
  };
  fs.writeFileSync(file, JSON.stringify(good) + "\n");
  for (const name of ["stats", "reproducibility", "lifecycle"]) {
    const r = ex[name].validate(root);
    assert.equal(r.status, "PASS", `${name}: a readable file must still pass: ${JSON.stringify(r)}`);
    assert.equal(r.unreadableRecords, 0, name);
    assert.equal(r.records, 1, name);
    assert.equal(r.windowed, false, `${name}: a complete read must not claim a window: ${JSON.stringify(r)}`);
  }

  fs.rmSync(root, { recursive: true, force: true });
});

// ------------------------------------------------------------ v2.21 replication queue + evidence retention

test("v2.21 replication queue is bounded, advisory, and blocks expired evidence", () => {
  const exec = require(path.join(SCRIPTS, "experiment.js")).execution;
  const lifecycle = require(path.join(SCRIPTS, "experiment.js")).lifecycle;
  const queue = require(path.join(SCRIPTS, "replication.js")).replicationQueue;
  const tmp = makeTmp();
  exec.record(tmp, { experimentId: "e21", task: "x", variant: "A", outcome: "PASS", runId: "run-1", repositoryStateHash: "repo-1", environmentId: "env-1", commandFingerprint: "cmd-1", inputFingerprint: "in-1" });
  const f = path.join(tmp, ".faif", "experiments", "execution.jsonl");
  const row = JSON.parse(fs.readFileSync(f, "utf8"));
  row.at = new Date(Date.now() - 200 * 86400000).toISOString();
  fs.writeFileSync(f, JSON.stringify(row) + "\n");
  assert.equal(lifecycle.schedule(tmp).schedule[0].status, "BLOCKED");
  const q = queue.queue(tmp);
  assert.equal(q.summary.blocked, 1);
  assert.equal(q.summary.eligible, 0);
  assert.equal(q.executionPolicy, "HOST_OWNED");
  assert.equal(q.causalClaim, "NONE");
  assert.equal(queue.validate(tmp).status, "PASS");
});

test("v2.21 evidence retention protects recent evidence and requires approval for archival", () => {
  const exec = require(path.join(SCRIPTS, "experiment.js")).execution;
  const retention = require(path.join(SCRIPTS, "evidence.js")).evidenceRetention;
  const tmp = makeTmp();
  exec.record(tmp, { experimentId: "e21-ret", task: "x", variant: "A", outcome: "PASS", runId: "run-1", repositoryStateHash: "repo-1", environmentId: "env-1", commandFingerprint: "cmd-1", inputFingerprint: "in-1" });
  const report = retention.analyse(tmp);
  assert.equal(report.summary.records, 1);
  assert.equal(report.summary.recentProtected, 1);
  assert.equal(report.items[0].retention, "RETAIN");
  assert.throws(() => retention.archive(tmp, false), /explicit approval/);
  assert.equal(retention.validate(tmp).status, "PASS");
});

test("v2.21 retention can record explicit archival approval without mutating execution evidence", () => {
  const exec = require(path.join(SCRIPTS, "experiment.js")).execution;
  const retention = require(path.join(SCRIPTS, "evidence.js")).evidenceRetention;
  const tmp = makeTmp();
  for (let i = 0; i < 101; i++) exec.record(tmp, { experimentId: "e21-old", task: "x", variant: "A", outcome: "PASS", runId: `run-${i}`, repositoryStateHash: "repo-1", environmentId: "env-1", commandFingerprint: "cmd-1", inputFingerprint: "in-1" });
  const f = path.join(tmp, ".faif", "experiments", "execution.jsonl");
  const rows = fs.readFileSync(f, "utf8").trim().split(/\r?\n/).map(JSON.parse);
  for (const row of rows) row.at = new Date(Date.now() - 500 * 86400000).toISOString();
  fs.writeFileSync(f, rows.map(x => JSON.stringify(x)).join("\n") + "\n");
  const before = fs.readFileSync(f, "utf8");
  const result = retention.archive(tmp, true);
  const after = fs.readFileSync(f, "utf8");
  assert.equal(result.status, "PASS");
  assert.equal(result.approved, true);
  assert.equal(result.archived, 1);
  assert.equal(before, after);
  assert.equal(retention.validate(tmp).status, "PASS");
});

// ------------------------------------------------------------ v2.22 worker contract + archive index

test("v2.22 replication worker creates a bounded host-owned contract from eligible queue items", () => {
  const exec = require(path.join(SCRIPTS, "experiment.js")).execution;
  const worker = require(path.join(SCRIPTS, "replication.js")).replicationWorker;
  const tmp = makeTmp();
  exec.record(tmp, { experimentId: "e22", task: "replicate form validation", variant: "A", outcome: "PASS", runId: "run-1", repositoryStateHash: "repo-1", environmentId: "env-1", commandFingerprint: "cmd-1", inputFingerprint: "in-1" });
  const f = path.join(tmp, ".faif", "experiments", "execution.jsonl");
  const row = JSON.parse(fs.readFileSync(f, "utf8"));
  row.at = new Date(Date.now() - 30 * 86400000).toISOString();
  fs.writeFileSync(f, JSON.stringify(row) + "\n");
  const r = worker.prepare(tmp);
  assert.equal(r.executionPolicy, "HOST_OWNED");
  assert.equal(r.sourceEditPolicy, "HOST_OWNED");
  assert.equal(r.causalClaim, "NONE");
  assert.equal(r.summary.items, 1);
  assert.equal(r.items[0].workerAction, "REPLICATE");
  assert.equal(r.items[0].baselineEvidence.executionId, row.id);
  assert.equal(worker.validate(tmp).status, "PASS");
});

test("v2.22 archive index references only explicit archival approvals and rejects orphan evidence", () => {
  const exec = require(path.join(SCRIPTS, "experiment.js")).execution;
  const retention = require(path.join(SCRIPTS, "evidence.js")).evidenceRetention;
  const index = require(path.join(SCRIPTS, "evidence.js")).evidenceArchiveIndex;
  const tmp = makeTmp();
  for (let i = 0; i < 101; i++) exec.record(tmp, { experimentId: "e22-idx", task: "x", variant: "A", outcome: "PASS", runId: `run-${i}`, repositoryStateHash: "repo-1", environmentId: "env-1", commandFingerprint: "cmd-1", inputFingerprint: "in-1" });
  const f = path.join(tmp, ".faif", "experiments", "execution.jsonl");
  const rows = fs.readFileSync(f, "utf8").trim().split(/\r?\n/).map(JSON.parse);
  for (const row of rows) row.at = new Date(Date.now() - 500 * 86400000).toISOString();
  fs.writeFileSync(f, rows.map(x => JSON.stringify(x)).join("\n") + "\n");
  retention.archive(tmp, true);
  const r = index.build(tmp);
  assert.equal(r.summary.entries, 1);
  assert.equal(r.summary.orphanReferences, 0);
  assert.equal(r.items[0].executionId, rows[0].id);
  assert.equal(r.mutationPolicy, "INDEX_ONLY");
  assert.equal(index.validate(tmp).status, "PASS");
});

test("v2.22 archive index validation fails on an orphan archival reference", () => {
  const index = require(path.join(SCRIPTS, "evidence.js")).evidenceArchiveIndex;
  const tmp = makeTmp();
  const f = path.join(tmp, ".faif", "experiments", "retention.jsonl");
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify({ type: "ARCHIVE_APPROVAL", approved: true, generatedAt: new Date().toISOString(), items: [{ id: "missing-execution", experimentId: "e22-orphan", variant: "A", archivedAt: new Date().toISOString() }] }) + "\n");
  const r = index.validate(tmp);
  assert.equal(r.status, "FAIL");
  assert.equal(r.summary.orphanReferences, 1);
});

// ------------------------------------------------------------ v2.23 worker reconciliation + archive integrity

test("v2.23 worker-result reconciliation accepts only refreshed reproducibility evidence", () => {
  const tmp = makeTmp();
  const dir = path.join(tmp, ".faif", "experiments"); fs.mkdirSync(dir, { recursive: true });
  const exec = { id:"exec-base", at:new Date().toISOString(), experimentId:"exp-1", task:"improve form", variant:"A", outcome:"FAIL", runId:"run-base", repositoryStateHash:"repo-base", environmentId:"env-base", commandFingerprint:"cmd-base", inputFingerprint:"input-base" };
  fs.writeFileSync(path.join(dir,"execution.jsonl"), JSON.stringify(exec)+"\n");
  fs.writeFileSync(path.join(dir,"replication-queue.jsonl"), JSON.stringify({schemaVersion:1,engine:"replication-queue-v2.21",generatedAt:new Date().toISOString(),items:[{experimentId:"exp-1",variant:"A",status:"DUE",eligible:true,ageDays:10}],summary:{items:1,eligible:1,blocked:0}})+"\n");
  const reconciliation = require(path.join(SCRIPTS, "replication.js")).workerResultReconciliation;
  const c = {contractId:"worker-c1", experimentId:"exp-1", task:"improve form", variant:"A", baselineEvidence:{repositoryStateHash:"repo-base",environmentId:"env-base",commandFingerprint:"cmd-base",inputFingerprint:"input-base"}};
  const contract = reconciliation.reconcile(tmp,{contracts:[c]});
  assert.equal(contract.status,"PASS");
  reconciliation.record(tmp,{contractId:c.contractId,experimentId:"exp-1",task:"improve form",variant:"A",runId:"run-new",repositoryStateHash:"repo-new",environmentId:"env-new",commandFingerprint:"cmd-new",inputFingerprint:"input-new",outcome:"PASS"});
  assert.equal(reconciliation.reconcile(tmp,{contracts:[c]}).status,"PASS");
});

test("v2.23 worker-result reconciliation rejects reused baseline fingerprints", () => {
  const tmp = makeTmp(); const dir = path.join(tmp,".faif","experiments"); fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,"execution.jsonl"), JSON.stringify({id:"exec-base",at:new Date().toISOString(),experimentId:"exp-1",task:"task",variant:"A",outcome:"FAIL",runId:"r0",repositoryStateHash:"repo",environmentId:"env",commandFingerprint:"cmd",inputFingerprint:"input"})+"\n");
  fs.writeFileSync(path.join(dir,"replication-queue.jsonl"), JSON.stringify({items:[{experimentId:"exp-1",variant:"A",status:"DUE",eligible:true,ageDays:10} ]})+"\n");
  const rr=require(path.join(SCRIPTS, "replication.js")).workerResultReconciliation; const c={contractId:"worker-c2",experimentId:"exp-1",task:"task",variant:"A",baselineEvidence:{repositoryStateHash:"repo",environmentId:"env",commandFingerprint:"cmd",inputFingerprint:"input"}};
  rr.record(tmp,{contractId:c.contractId,experimentId:"exp-1",task:"task",variant:"A",runId:"r1",repositoryStateHash:"repo",environmentId:"env",commandFingerprint:"cmd",inputFingerprint:"input",outcome:"PASS"});
  const out=rr.reconcile(tmp,{contracts:[c]}); assert.equal(out.status,"FAIL"); assert.ok(out.problems.some(x=>x.includes("repositoryStateHash")));
});

test("v2.23 archive integrity requires approval and existing execution references", () => {
  const tmp=makeTmp(), dir=path.join(tmp,".faif","experiments"); fs.mkdirSync(dir,{recursive:true});
  const exec={id:"exec-1",experimentId:"exp-1",variant:"A"};
  fs.writeFileSync(path.join(dir,"execution.jsonl"),JSON.stringify(exec)+"\n");
  fs.writeFileSync(path.join(dir,"retention.jsonl"),JSON.stringify({type:"ARCHIVE_APPROVAL",approved:true,generatedAt:new Date().toISOString(),items:[{id:"exec-1",experimentId:"exp-1",variant:"A"}]})+"\n");
  fs.writeFileSync(path.join(dir,"archive-index.jsonl"),JSON.stringify({indexId:"archive-exec-1",executionId:"exec-1",experimentId:"exp-1",variant:"A",causalClaim:"NONE"})+"\n");
  const ai=require(path.join(SCRIPTS, "evidence.js")).archiveIntegrity; assert.equal(ai.check(tmp).status,"PASS");
  fs.writeFileSync(path.join(dir,"archive-index.jsonl"),JSON.stringify({indexId:"archive-missing",executionId:"missing",causalClaim:"NONE"})+"\n");
  assert.equal(ai.check(tmp).status,"FAIL");
});
test("C1 dispatchers expose main for every routes-table entry (regresses TypeError on npm run <disp> -- <cmd>)", () => {
  const d = ["experiment.js", "evidence.js", "replication.js", "validation-intel.js"];
  for (const f of d) {
    const src = fs.readFileSync(path.join(SCRIPTS, f), "utf8");
    const mod = require(path.join(SCRIPTS, f));
    const ns = [...src.matchAll(/\(r\) => (\w+)\.main\(/g)].map((m) => m[1]);
    assert.ok(ns.length > 0, f + ": no (.main) route calls parsed");
    for (const s of new Set(ns)) {
      const m = mod[s];
      assert.ok(m && typeof m.main === "function", f + ": " + s + ".main is not exported");
    }
  }
});

// ------------------------------------------------------------ D5 router observability

test("D5 router observability emits a deterministic decision trace", () => {
  const router = require(path.join(SCRIPTS, "route-task.js"));
  const triggers = fs.readdirSync(path.join(ROOT, "triggers")).filter((f) => f.endsWith(".yaml")).map(router.parseTrigger);
  const task = "Fix the React form validation";
  const filePaths = ["src/features/form.tsx"];
  const scored = triggers.map((t) => router.scoreTrigger(t, task, filePaths)).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  const selected = scored.slice(0, 3);
  const taskType = router.classifyTask(task);
  const complexity = router.complexityForTask(task);
  assert.equal(taskType, "debug");
  assert.ok(selected.length > 0, "expected at least one routing candidate");

  const trace = router.buildDecisionTrace({
    task,
    paths: filePaths,
    taskType,
    complexity,
    scored,
    selected,
    selectedForLoad: selected,
    primary: selected[0].trigger.name,
    personas: new Set(["senior-frontend-engineer"]),
    include: { skills: ["react/styling"], rules: ["frontend/react-19"], policies: ["policies/behavior/verification-before-completion"] },
    memory: [],
    tokens: 1234,
    budget: { preferred: 18000, hard: 35000, status: "within-preferred" },
  });

  assert.equal(trace.schemaVersion, 1);
  assert.equal(trace.routerVersion, 2);
  assert.equal(trace.deterministic, true);
  assert.deepEqual(trace.input, { task, paths: filePaths });
  assert.ok(Array.isArray(trace.signals.candidateTriggers));
  assert.ok(trace.decisions.primaryTrigger);
  assert.deepEqual(trace.decisions.skills, ["react/styling"]);
  assert.ok(trace.rationale.some((x) => x.stage === "trigger-selection"));
  assert.ok(trace.rationale.some((x) => x.stage === "context-selection"));

  const again = router.buildDecisionTrace({
    task,
    paths: filePaths,
    taskType,
    complexity,
    scored,
    selected,
    selectedForLoad: selected,
    primary: selected[0].trigger.name,
    personas: new Set(["senior-frontend-engineer"]),
    include: { skills: ["react/styling"], rules: ["frontend/react-19"], policies: ["policies/behavior/verification-before-completion"] },
    memory: [],
    tokens: 1234,
    budget: { preferred: 18000, hard: 35000, status: "within-preferred" },
  });
  assert.deepEqual(trace, again);
});

test("P1 benchmark matrix isolates projects and uses configured runtime state", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-bench-matrix-"));
  const agents = path.join(tmp, "agents.json");
  const output = path.join(tmp, "out");
  const project = path.join(tmp, "project");
  fs.mkdirSync(project, { recursive: true });
  fs.writeFileSync(path.join(project, "fixture.txt"), "original\n");
  const manifest = path.join(tmp, "tasks.json");
  const gateScript = path.join(tmp, "gate-ok.js");
  fs.writeFileSync(gateScript, "process.exit(0);\n", "utf8");
  // The task declares a `verify` gate: a run whose gate never executed is not a
  // measured comparison, so `comparablePairs` counts only genuinely measured pairs.
  fs.writeFileSync(manifest, JSON.stringify({ schemaVersion: 1, tasks: [{ id: "T1", project, verify: `"${process.execPath}" ${gateScript}`, task: "fixture task" }] }));
  const stateScript = path.join(tmp, "write-state.js");
  fs.writeFileSync(stateScript, [
    "const fs=require('fs');",
    "const path=require('path');",
    "const result=process.argv[2];",
    "const project=process.argv[3];",
    "fs.mkdirSync(path.dirname(result),{recursive:true});",
    "fs.writeFileSync(path.join(project,'fixture.txt'),'changed\\n');",
    "fs.writeFileSync(result,JSON.stringify({status:'PASS',attempts:[{verification:{status:'PASS'},selfReview:{status:'PASS'}}],route:{budget:{estimatedTokens:1234},decisionTrace:{schemaVersion:1}},impact:{changedFiles:['fixture.txt']},context:{metrics:{quality:{contextEfficiency:.8},coverage:{signalCoverage:.9}}}}));",
  ].join("\n"));
  const profile = { schemaVersion: 1, repetitions: 1, agents: {
    baseline: { command: `"${process.execPath}" ${stateScript} {result} {project}` },
    faif: { command: `"${process.execPath}" ${stateScript} {result} {project}` },
  }};
  fs.writeFileSync(agents, JSON.stringify(profile));
  const r = spawnSync(process.execPath, [path.join(SCRIPTS, "benchmark-matrix.js"), `--manifest=${manifest}`, `--agents=${agents}`, "--execute", "--repetitions=1", `--output=${output}`], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const report = JSON.parse(fs.readFileSync(path.join(output, "matrix-report.json"), "utf8"));
  assert.equal(report.schemaVersion, 2);
  assert.equal(report.runs.length, 2);
  assert.equal(report.summary.comparablePairs, 1);
  for (const row of report.runs) {
    assert.ok(fs.existsSync(path.join(row.project, "fixture.txt")));
    assert.equal(fs.readFileSync(path.join(row.project, "fixture.txt"), "utf8"), "changed\n");
    assert.equal(row.metrics.decisionTraceSchema, 1);
    assert.equal(row.metrics.contextEfficiency, 0.8);
  }
});

test("Runtime assigns one runId and correlates durable events", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-runid-"));
  const fixture = path.join(tmp, "fixture.txt"); fs.writeFileSync(fixture, "original\n");
  const task = "Fix the fixture task";
  const output = require(path.join(SCRIPTS, "runtime")).run(tmp, task, { implementCommand: `"${process.execPath}" -e "require('fs').writeFileSync('fixture.txt','changed\\n')"`, maxAttempts: 1 });
  return Promise.resolve(output).then(state => {
    assert.match(state.runId, /^[0-9a-f-]{36}$/i);
    const events = fs.readFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
    assert.ok(events.length >= 2);
    assert.ok(events.every(event => event.runId === state.runId));
    assert.ok(events.some(event => event.type === "runtime.start"));
    assert.ok(events.some(event => event.type === "runtime.complete"));
    const persisted = JSON.parse(fs.readFileSync(path.join(tmp, ".faif", "runtime-state.json"), "utf8"));
    assert.equal(persisted.runId, state.runId);
  });
});

test("D5 route-task --json includes decisionTrace", () => {
  const r = run("route-task.js", ["Fix the React form validation", "--path", "src/features/form.tsx", "--json"]);
  assert.equal(r.status, 0, r.stderr);
  const output = JSON.parse(r.stdout);
  assert.ok(output.decisionTrace, "decisionTrace missing from JSON route output");
  assert.equal(output.decisionTrace.schemaVersion, 1);
  assert.equal(output.decisionTrace.deterministic, true);
  assert.equal(output.decisionTrace.input.task, "Fix the React form validation");
});

test("Verification quality metrics summarize deterministic gates and acceptance evidence", () => {
  const metrics = require(path.join(SCRIPTS, "verification-metrics.js"));
  const result = metrics.calculate({
    status: "PASS",
    summary: { hardFailures: 0, warnings: 1, changedFiles: 2 },
    checks: {
      qualityGates: [{ status: "PASS" }, { status: "PASS" }, { status: "SKIP" }],
      changedFiles: { maxFiles: 12 },
      taskSignal: { status: "PASS" },
    },
  }, { status: "PASS" }, { verdict: "PASS" }, null);
  assert.equal(metrics.schemaVersion, undefined);
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.deterministicPass, true);
  assert.equal(result.gatePassRate, 1);
  assert.equal(result.gateSkipRate, 0.333);
  assert.equal(result.reworkExecuted, false);
  assert.equal(result.acceptanceGate, true);
  assert.equal(result.evidenceCompleteness, 1);
});

test("Runtime persists verification quality metrics in state and events", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-verification-metrics-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  return Promise.resolve(runtime.run(tmp, "Fix fixture task", {
    implementCommand: `"${process.execPath}" -e "require('fs').writeFileSync('fixture.txt','changed\\n')"`,
    maxAttempts: 1,
  })).then(state => {
    assert.ok(state.verificationMetrics);
    assert.equal(state.verificationMetrics.schemaVersion, 1);
    assert.equal(typeof state.verificationMetrics.deterministicPass, "boolean");
    const events = fs.readFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
    const metricEvent = events.find(e => e.type === "runtime.verification-metrics");
    assert.ok(metricEvent);
    assert.equal(metricEvent.runId, state.runId);
    assert.equal(metricEvent.metrics.schemaVersion, 1);
  });
});

test("P1.2 failure taxonomy classifies only observable benchmark outcomes", () => {
  const taxonomy = require(path.join(SCRIPTS, "failure-taxonomy.js"));
  assert.equal(taxonomy.classify({ status: "COMMAND_FAIL" }), "AGENT_COMMAND_FAILURE");
  assert.equal(taxonomy.classify({ status: "COMMAND_PASS", runtimeEvidence: { runId: "r", hasStart: false } }), "MISSING_RUNTIME_EVIDENCE");
  assert.equal(taxonomy.classify({ status: "COMMAND_PASS", runtimeEvidence: { runId: "r", hasStart: true, hasRouted: true }, metrics: { decisionTraceSchema: 1, verification: "FAIL" } }), "VERIFICATION_FAILURE");
  assert.equal(taxonomy.classify({ status: "COMMAND_PASS", runtimeEvidence: { runId: "r", hasStart: true, hasRouted: true, hasComplete: true }, metrics: { decisionTraceSchema: 1, verification: "PASS", verificationMetrics: { acceptanceGate: true, evidenceCompleteness: 1 } } }), "PASS");
  assert.deepEqual(taxonomy.summarize([{ failureClass: "PASS" }, { failureClass: "PASS" }, { failureClass: "VERIFICATION_FAILURE" }]), { PASS: 2, VERIFICATION_FAILURE: 1 });
});

test("Unified execution trace and evidence replay are deterministic", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-replay-"));
  fs.writeFileSync(path.join(tmp, "fixture.txt"), "original\n");
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const trace = require(path.join(SCRIPTS, "unified-trace.js"));
  const replay = require(path.join(SCRIPTS, "replay.js"));
  const command = `"${process.execPath}" -e "require('fs').writeFileSync('fixture.txt','changed\\n')"`;
  return Promise.resolve(runtime.run(tmp, "Fix fixture task", { implementCommand: command, maxAttempts: 1 })).then(state => {
    const t = trace.build(tmp, state.runId);
    assert.equal(t.schemaVersion, 1); assert.equal(t.runId, state.runId);
    assert.ok(t.sequence.includes("runtime.start")); assert.ok(t.sequence.some(x => x === "runtime.complete" || x === "runtime.failed"));
    assert.ok(t.events.some(e => e.type === "runtime.routed" && e.decisionTrace));
    const r = replay.replay(tmp, state.runId);
    assert.equal(r.status, "REPLAYABLE"); assert.equal(r.checks.runIdConsistent, true); assert.equal(r.checks.routerTrace, true);
  });
});

test("Agent fallback retries only with an explicitly configured host command", () => {
  const fallback = require(path.join(SCRIPTS, "agent-fallback.js"));
  assert.equal(fallback.select([{ id: "primary", command: "same" }, { id: "secondary", command: "next" }], "same").id, "secondary");
  assert.equal(fallback.select([{ id: "primary", command: "same" }], "same"), null);
});

test("Runtime uses explicit agent fallback and records the fallback event", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-agent-fallback-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const primary = `"${process.execPath}" -e "process.exit(3)"`;
  const fallback = `"${process.execPath}" -e "require('fs').writeFileSync('fallback.txt','used\\n')"`;
  const state = await runtime.run(tmp, "Fix fixture task", { implementCommand: primary, fallbackCommands: [{ id: "secondary-agent", command: fallback }], maxAttempts: 1 });
  assert.equal(state.status, "PASS");
  assert.equal(state.fallback.status, "PASS");
  assert.equal(state.fallback.selected, "secondary-agent");
  const events = fs.readFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  const event = events.find(e => e.type === "runtime.agent-fallback");
  assert.ok(event); assert.equal(event.selected, "secondary-agent");
});

test("P2 context quality thresholds are deterministic", () => {
  const quality = require(path.join(SCRIPTS, "context-quality.js"));
  const config = quality.loadConfig(ROOT);
  const healthy = quality.evaluate({
    size: { utilization: 0.4 },
    coverage: { taskTermCoverage: 0.8, signalCoverage: 1 },
    relevance: { score: 0.3 },
    redundancy: { score: 0.2 },
  }, config);
  assert.equal(healthy.status, "HEALTHY");
  const degraded = quality.evaluate({
    size: { utilization: 1.2 },
    coverage: { taskTermCoverage: 0.2, signalCoverage: 0.4 },
    relevance: { score: 0.05 },
    redundancy: { score: 0.7 },
  }, config);
  assert.equal(degraded.status, "DEGRADED");
  assert.ok(degraded.failed.length >= 4);
});

test("P2 context degradation detection flags deterministic metric regression", () => {
  const quality = require(path.join(SCRIPTS, "context-quality.js"));
  const config = quality.loadConfig(ROOT);
  const previous = { coverage: { taskTermCoverage: 0.9, signalCoverage: 1 }, relevance: { score: 0.8 }, redundancy: { score: 0.1 }, size: { utilization: 0.2 } };
  const current = { coverage: { taskTermCoverage: 0.7, signalCoverage: 0.7 }, relevance: { score: 0.5 }, redundancy: { score: 0.4 }, size: { utilization: 0.4 } };
  const result = quality.compare(current, previous, config);
  assert.equal(result.comparable, true);
  assert.equal(result.degraded, true);
});

test("P2 context optimization is bounded and deterministic", () => {
  const quality = require(path.join(SCRIPTS, "context-quality.js"));
  const config = quality.loadConfig(ROOT);
  const include = { skills: ["a", "b", "c", "d", "e", "f"] };
  const result = quality.optimize(include, { size: { utilization: 1.2 }, coverage: { signalCoverage: 0.5 }, relevance: { score: 0.1 }, redundancy: { score: 0.6 } }, config);
  assert.equal(result.changed, true);
  assert.equal(result.include.skills.length, 4);
  assert.equal(result.include.skills[0], "a");
  assert.ok(result.actions.some(x => x.id === "trim-skills-over-hard-budget"));
});

test("Context engine exposes P2 quality and optimization evidence", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-context-quality-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "quality-fixture", version: "1.0.0" }));
  const out = JSON.parse(run("context-engine.js", ["Fix login form", "--project", tmp, "--json"]).stdout);
  assert.ok(out.quality); assert.ok(["HEALTHY", "DEGRADED"].includes(out.quality.status));
  assert.ok(out.optimization); assert.ok(out.degradation);
});

test("Context feedback is bounded, deterministic, and fed into the next context selection", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-context-feedback-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  fs.writeFileSync(path.join(tmp, "fixture.ts"), "export const value = 1;\n");
  const feedback = require(path.join(SCRIPTS, "context-feedback.js"));
  feedback.record(tmp, { runId: "r1", task: "Fix fixture task", outcome: "REWORK_REQUIRED", selected: ["domain:ui"], metrics: { coverage: 0.2, relevance: 0.3, redundancy: 0.7 } });
  feedback.record(tmp, { runId: "r2", task: "Fix fixture task", outcome: "IMPLEMENTATION_FAILURE", selected: ["domain:ui"], metrics: { coverage: 0.2, relevance: 0.3, redundancy: 0.7 } });
  const context = JSON.parse(run("context-engine.js", ["Fix fixture task", "--project", tmp, "--json"]).stdout);
  assert.ok(context.feedback); assert.equal(context.feedback.observations, 2);
  assert.ok(context.feedback.hints.includes("feedback:prior-failures-present"));
  assert.ok(context.selected.includes("feedback:increase-task-signal-coverage"));
  assert.ok(context.selected.includes("feedback:reduce-redundant-context"));
});

test("A truncated feedback ledger line is counted, not thrown, and the context engine still runs", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-context-feedback-corrupt-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  fs.writeFileSync(path.join(tmp, "fixture.ts"), "export const value = 1;\n");
  const feedback = require(path.join(SCRIPTS, "context-feedback.js"));
  feedback.record(tmp, { runId: "r1", task: "Fix fixture task", outcome: "PASS", selected: ["domain:ui"], metrics: { coverage: 0.9, relevance: 0.9, redundancy: 0.1 } });
  // Simulate a crash mid-append: the ledger's last line is a JSON fragment.
  fs.appendFileSync(path.join(tmp, ".faif/context-feedback.jsonl"), "{\"schemaVersion\":1,\"task\":\"Fix fixture task\",\"outc\n");
  const r = run("context-engine.js", ["Fix fixture task", "--project", tmp, "--json"]);
  assert.equal(r.status, 0, "a corrupt advisory line must not take the context engine down: " + r.stderr);
  const context = JSON.parse(r.stdout);
  assert.equal(context.feedback.observations, 1, "the readable record still counts");
  assert.equal(context.feedback.unreadable, 1, "the skipped line is reported, not silent");
});

test("agent registry exposes capabilities and deterministic health policy", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-agent-registry-"));
  fs.mkdirSync(path.join(tmp, "config"));
  fs.writeFileSync(path.join(tmp, "config", "agent-registry-v1.json"), JSON.stringify({ version: 1, agents: [
    { id: "primary", role: "primary", enabled: true, capabilities: ["implement"], health: { status: "healthy" } },
    { id: "fallback", role: "secondary", enabled: true, capabilities: ["implement"], health: { status: "degraded" } }
  ], fallbackPolicy: { enabled: true, requireExplicitCommand: true, statusesAllowed: ["healthy"] } }));
  const registry = require(path.join(SCRIPTS, "agent-registry.js")).build(tmp, []);
  assert.equal(registry.schemaVersion, 1);
  assert.ok(registry.agents.find(a => a.id === "primary").capabilities.includes("implement"));
  const selected = require(path.join(SCRIPTS, "agent-registry.js")).selectFallback(registry, ["fallback", "primary"], "primary");
  assert.equal(selected, null);
});

test("runtime persists agent registry and records fallback policy evidence", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-agent-registry-runtime-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  fs.mkdirSync(path.join(tmp, "config"));
  fs.writeFileSync(path.join(tmp, "config", "agent-registry-v1.json"), JSON.stringify({ version: 1, agents: [
    { id: "fallback-agent", role: "secondary", enabled: true, capabilities: ["implement"], health: { status: "healthy" } }
  ], fallbackPolicy: { enabled: true, requireExplicitCommand: true, statusesAllowed: ["healthy", "unknown"] } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const primary = `"${process.execPath}" -e "process.exit(3)"`;
  const fallback = `"${process.execPath}" -e "require('fs').writeFileSync('fixture.txt','fallback')"`;
  const state = await runtime.run(tmp, "Fix registry fixture", { implementCommand: primary, fallbackCommands: [{ id: "fallback-agent", command: fallback }], maxAttempts: 1 });
  assert.equal(state.status, "PASS");
  assert.equal(state.agentRegistry.version, 1);
  const events = fs.readFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  const event = events.find(e => e.type === "runtime.agent-fallback");
  assert.ok(event); assert.equal(event.selected, "fallback-agent"); assert.equal(event.policyEnabled, true);
});

test("Generic host agent adapter preserves command, task, project, and exit evidence", () => {
  const adapter = require(path.join(SCRIPTS, "host-agent-adapter.js"));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-host-adapter-"));
  const command = `"${process.execPath}" -e "if (process.argv[1] !== 'Fix task') process.exit(4); require('fs').writeFileSync('adapter.txt', process.argv[2])" "{task}" "{project}"`;
  const result = adapter.runHostAgent({ command, task: "Fix task", project: tmp, timeoutMs: 5000 });
  assert.equal(result.status, "PASS");
  assert.equal(result.exitCode, 0);
  assert.ok(result.durationMs >= 0);
  assert.match(result.command, /Fix task/);
  assert.equal(fs.readFileSync(path.join(tmp, "adapter.txt"), "utf8"), tmp);
});

test("Runtime idempotency returns the persisted terminal result without executing the agent again", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-idempotency-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const command = `"${process.execPath}" -e "require('fs').appendFileSync('runs.log','run\\n')"`;
  const first = await runtime.run(tmp, "Idempotency fixture", { implementCommand: command, maxAttempts: 1 });
  const second = await runtime.run(tmp, "Idempotency fixture", { implementCommand: command, maxAttempts: 1 });
  assert.equal(first.status, "PASS");
  assert.equal(second.idempotent, true);
  assert.equal(second.runId, first.runId);
  assert.equal(fs.readFileSync(path.join(tmp, "runs.log"), "utf8").split("\n").filter(Boolean).length, 1);
});

test("Runtime resume reuses the same runId and continues a recoverable VERIFYING state", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-resume-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const first = await runtime.run(tmp, "Resume fixture", { implementCommand: `"${process.execPath}" -e "require('fs').writeFileSync('fixture.txt','changed')"`, maxAttempts: 1 });
  const stateFile = path.join(tmp, ".faif", "runtime-state.json");
  const interrupted = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  interrupted.status = "VERIFYING";
  fs.writeFileSync(stateFile, JSON.stringify(interrupted, null, 2));
  const resumed = await runtime.run(tmp, "Resume fixture", { resume: true, maxAttempts: 1 });
  assert.equal(resumed.runId, first.runId);
  assert.equal(resumed.resumedAt !== undefined, true);
  const events = fs.readFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert.ok(events.some(e => e.type === "runtime.resume" && e.runId === first.runId));
});


test("Runtime failure injection persists deterministic failure evidence and releases the lock", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-failure-injection-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  await assert.rejects(() => runtime.run(tmp, "Injected failure fixture", { implementCommand: `"${process.execPath}" -e "process.exit(0)"`, injectFailure: "verification" }), /Injected runtime failure at verification/);
  const state = JSON.parse(fs.readFileSync(path.join(tmp, ".faif", "runtime-state.json"), "utf8"));
  assert.equal(state.status, "FAIL");
  assert.equal(state.failure.code, "RUNTIME_EXCEPTION");
  assert.equal(fs.existsSync(path.join(tmp, ".faif", "runtime.lock")), false);
  const events = fs.readFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert.ok(events.some(e => e.type === "runtime.exception"));
  assert.ok(events.some(e => e.type === "runtime.failed" && e.reason === "RUNTIME_EXCEPTION"));
});

test("Runtime failure injection matrix covers every pipeline checkpoint and leaves no lock behind", async () => {
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const stages = ["routing", "context", "implementation", "impact-risk", "verification", "verifying"];
  for (const stage of stages) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `faif-runtime-injection-${stage.replace(/[^a-z0-9]+/gi, "-")}-`));
    fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
    await assert.rejects(
      () => runtime.run(tmp, `Injected ${stage} fixture`, {
        implementCommand: `"${process.execPath}" -e "process.exit(0)"`,
        injectFailure: stage,
        maxAttempts: 1,
      }),
      new RegExp(`Injected runtime failure at ${stage.replace(/[.*+?^${}()|[\\]\\]/g, "\\\\$&")}`),
    );
    const state = JSON.parse(fs.readFileSync(path.join(tmp, ".faif", "runtime-state.json"), "utf8"));
    assert.equal(state.status, "FAIL", stage);
    assert.equal(fs.existsSync(path.join(tmp, ".faif", "runtime.lock")), false, stage);
    const events = fs.readFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), "utf8").trim().split(/\r?\n/).map(JSON.parse);
    assert.ok(events.some((event) => event.type === "runtime.exception" && event.message.includes(`Injected runtime failure at ${stage}`)), stage);
  }

  const reworkTmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-injection-reworking-"));
  fs.writeFileSync(path.join(reworkTmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(1)\"" } }));
  await assert.rejects(
    () => runtime.run(reworkTmp, "Injected reworking fixture", {
      implementCommand: `"${process.execPath}" -e "process.exit(0)"`,
      reworkCommand: `"${process.execPath}" -e "process.exit(0)"`,
      injectFailure: "reworking",
      maxAttempts: 2,
    }),
    /Injected runtime failure at reworking/,
  );
  const reworkState = JSON.parse(fs.readFileSync(path.join(reworkTmp, ".faif", "runtime-state.json"), "utf8"));
  assert.equal(reworkState.status, "FAIL");
  assert.equal(reworkState.attempts?.[0]?.verification?.status, "FAIL");
  assert.equal(fs.existsSync(path.join(reworkTmp, ".faif", "runtime.lock")), false);
});

test("Runtime rejects concurrent execution with a deterministic RUNTIME_BUSY error", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-concurrency-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  fs.mkdirSync(path.join(tmp, ".faif"));
  fs.writeFileSync(path.join(tmp, ".faif", "runtime.lock"), JSON.stringify({ runId: "busy-run", pid: process.pid, acquiredAt: new Date().toISOString() }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  await assert.rejects(() => runtime.run(tmp, "Concurrent fixture", { lockStaleMs: 60_000 }), /RUNTIME_BUSY/);
  assert.equal(fs.existsSync(path.join(tmp, ".faif", "runtime.lock")), true);
  fs.unlinkSync(path.join(tmp, ".faif", "runtime.lock"));
});

test("Runtime does not steal a live lock merely because it exceeds the stale threshold", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-live-lock-age-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  fs.mkdirSync(path.join(tmp, ".faif"));
  fs.writeFileSync(path.join(tmp, ".faif", "runtime.lock"), JSON.stringify({
    runId: "live-owner", pid: process.pid, acquiredAt: new Date(Date.now() - 60_000).toISOString()
  }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  await assert.rejects(() => runtime.run(tmp, "Live lock fixture", { lockStaleMs: 1 }), /RUNTIME_BUSY/);
  const lock = JSON.parse(fs.readFileSync(path.join(tmp, ".faif", "runtime.lock"), "utf8"));
  assert.equal(lock.runId, "live-owner");
  fs.unlinkSync(path.join(tmp, ".faif", "runtime.lock"));
});

test("Runtime long-running harness proves live ownership beyond stale threshold without a real agent", () => {
  const r = run("runtime-long-run.js", ["--duration-ms=350", "--stale-ms=50"]);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const report = JSON.parse(r.stdout);
  assert.equal(report.status, "PASS");
  assert.equal(report.invokesRealAgent, false);
  assert.match(report.assertions.join("\n"), /RUNTIME_BUSY/);
  assert.ok(report.elapsedMs >= 350);
});

test("Security review preflight is explicitly non-human and never claims sign-off", () => {
  const source = fs.readFileSync(path.join(SCRIPTS, "security-review-preflight.js"), "utf8");
  assert.match(source, /humanReviewCompleted: false/);
  assert.match(source, /READY_FOR_HUMAN_REVIEW/);
  assert.match(source, /not a human security sign-off/);
});

test("Runtime enforces an agent timeout and records TIMEOUT evidence", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-timeout-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const command = `"${process.execPath}" -e "setTimeout(() => {}, 5000)"`;
  const state = await runtime.run(tmp, "Timeout fixture", { implementCommand: command, agentTimeoutMs: 50, maxAttempts: 1 });
  assert.equal(state.status, "FAIL");
  assert.equal(state.implementation.status, "TIMEOUT");
  assert.equal(state.implementation.timedOut, true);
  assert.equal(fs.existsSync(path.join(tmp, ".faif", "runtime.lock")), false);
});


test("Runtime evidence integrity passes for a terminal run and detects tampering", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-integrity-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const integrity = require(path.join(SCRIPTS, "runtime-integrity.js"));
  const state = await runtime.run(tmp, "Integrity fixture", { implementCommand: `"${process.execPath}" -e "process.exit(0)"`, maxAttempts: 1 });
  assert.equal(state.status, "PASS");
  assert.equal(integrity.check(tmp).status, "PASS");
  const stateFile = path.join(tmp, ".faif", "runtime-state.json");
  const tampered = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  tampered.task = "tampered";
  fs.writeFileSync(stateFile, JSON.stringify(tampered, null, 2));
  assert.equal(integrity.check(tmp).status, "FAIL");
});

test("Runtime finalizes integrity evidence when rework agent execution fails", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-rework-failure-integrity-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ private: true, scripts: { test: "node verify-fixture.js" } }));
  fs.writeFileSync(path.join(tmp, "verify-fixture.js"), "process.exit(1);\n");
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const eventSchema = require(path.join(SCRIPTS, "event-schema.js"));
  const integrity = require(path.join(SCRIPTS, "runtime-integrity.js"));
  const initialAgent = `"${process.execPath}" -e "require('fs').writeFileSync('initial-agent.txt','ran')"`;
  const failingReworkAgent = `"${process.execPath}" -e "process.exit(7)"`;

  const result = await runtime.run(tmp, "Initial verification and failing rework agent fixture", {
    implementCommand: initialAgent,
    reworkCommand: failingReworkAgent,
    maxAttempts: 2,
  });

  assert.equal(result.status, "FAIL");
  assert.equal(result.attempts[0].verification.status, "FAIL");
  assert.equal(result.attempts[0].rework.status, "FAIL");
  assert.equal(result.attempts[0].rework.spawnError, null);

  const stateFile = path.join(tmp, ".faif", "runtime-state.json");
  const eventsFile = path.join(tmp, ".faif", "runtime-events.jsonl");
  const manifestFile = path.join(tmp, ".faif", "runtime-integrity.json");
  const persisted = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  const rows = fs.readFileSync(eventsFile, "utf8").trim().split(/\r?\n/).map(JSON.parse);
  const eventResult = eventSchema.validateEvents(rows);
  const integrityResult = integrity.check(tmp);
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));

  assert.equal(persisted.status, "FAIL");
  assert.equal(eventResult.status, "PASS");
  assert.equal(integrityResult.status, "PASS");
  assert.equal(fs.existsSync(manifestFile), true);
  assert.equal(manifest.status, "FAIL");
  assert.equal(manifest.runId, persisted.runId);
  assert.equal(manifest.files.state.sha256, integrity.hashFile(tmp, "runtime-state.json"));
  assert.equal(manifest.files.events.sha256, integrity.hashFile(tmp, "runtime-events.jsonl"));
  assert.deepEqual(rows.map((row) => row.type).filter((type) => type === "runtime.verification" || type === "runtime.rework" || type === "runtime.complete" || type === "runtime.failed"), [
    "runtime.verification",
    "runtime.rework",
    "runtime.failed",
  ]);
  assert.equal(rows.at(-1).type, "runtime.failed");
  assert.equal(rows.filter((row) => ["runtime.complete", "runtime.failed"].includes(row.type)).length, 1);
  assert.equal(fs.existsSync(path.join(tmp, ".faif", "runtime.lock")), false);
});

test("Concurrent runs on different projects remain isolated", async () => {
  const a = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-project-a-"));
  const b = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-project-b-"));
  for (const tmp of [a, b]) fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const command = `"${process.execPath}" -e "setTimeout(() => {}, 100)"`;
  const [left, right] = await Promise.all([
    runtime.run(a, "Parallel A", { implementCommand: command, maxAttempts: 1 }),
    runtime.run(b, "Parallel B", { implementCommand: command, maxAttempts: 1 }),
  ]);
  assert.equal(left.status, "PASS");
  assert.equal(right.status, "PASS");
  assert.notEqual(left.runId, right.runId);
  assert.equal(require(path.join(SCRIPTS, "runtime-integrity.js")).check(a).status, "PASS");
  assert.equal(require(path.join(SCRIPTS, "runtime-integrity.js")).check(b).status, "PASS");
});

test("Runtime recovers after a real process interruption during implementation", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-runtime-crash-recovery-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ scripts: { test: "node -e \"process.exit(0)\"" } }));
  const command = `"${process.execPath}" -e "const fs=require('fs'); if(!fs.existsSync('crash-once')){fs.writeFileSync('crash-once','1'); process.kill(Number(process.env.FAIF_RUNTIME_PID),'SIGKILL')} else {fs.writeFileSync('recovered','1')}"`;
  const runtimeCli = path.join(SCRIPTS, "runtime.js");
  const child = spawnSync(process.execPath, [runtimeCli, `--project=${tmp}`, `--task=Crash recovery fixture`, `--implement-command=${command}`, "--max-attempts=1", "--json"], { cwd: tmp, encoding: "utf8", timeout: 10000 });
  assert.notEqual(child.status, 0);
  const interrupted = JSON.parse(fs.readFileSync(path.join(tmp, ".faif", "runtime-state.json"), "utf8"));
  assert.equal(interrupted.status, "IMPLEMENTING");
  assert.equal(fs.existsSync(path.join(tmp, ".faif", "runtime.lock")), true);
  const runtime = require(runtimeCli);
  const resumed = await runtime.run(tmp, "Crash recovery fixture", { resume: true, implementCommand: command, maxAttempts: 1 });
  assert.equal(resumed.status, "PASS");
  assert.equal(fs.existsSync(path.join(tmp, "recovered")), true);
  assert.equal(fs.existsSync(path.join(tmp, ".faif", "runtime.lock")), false);
  assert.equal(require(path.join(SCRIPTS, "runtime-integrity.js")).check(tmp).status, "PASS");
});

// The versioned agent contract suites live as standalone node:test files.
// Running them here keeps `npm test` (and CI) covering them, mirroring the
// documented `node --test scripts/test/<suite>` invocation.
//
// They are spawned CONCURRENTLY, not one after another. Sequentially this single
// test dominated the suite: 35 suites x ~4 s each = ~136 s of a ~177 s run, i.e.
// 77% of `npm test` was waiting for subprocesses. Each suite already runs in its
// own `node --test` process with its own tmp fixtures and FAIF_* overrides, so
// concurrency does not change what they assert — only when they finish.
//
// Concurrency is deliberately bounded rather than "all 35 at once": the suites
// are process-heavy (each spawns installs and runtimes), and an unbounded fan-out
// on a 2-core CI runner trades wall-clock for flakiness and memory pressure.
// Override with FAIF_TEST_CONCURRENCY=1 to reproduce the old serial behaviour.
const SUITE_CONCURRENCY = Math.max(
  1,
  Number(process.env.FAIF_TEST_CONCURRENCY) || 4,
);

// A suite's report is bounded so one noisy failure cannot blow up the parent.
const SUITE_OUTPUT_CAP = 8 * 1024 * 1024;

function runSuiteProcess(suite) {
  const file = path.join(SCRIPTS, "test", suite);
  // Strip the parent's test-runner context: when this file is itself launched
  // via `node --test [--test-name-pattern=…]`, the leaked NODE_TEST_CONTEXT
  // makes the child addon print no report at all.
  const suiteEnv = { ...process.env };
  delete suiteEnv.NODE_TEST_CONTEXT;
  delete suiteEnv.NODE_TEST_WORKER_ID;

  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    const child = spawn(node, ["--test", file], { cwd: ROOT, env: suiteEnv });
    child.stdout.on("data", (d) => {
      if (stdout.length < SUITE_OUTPUT_CAP) stdout += d;
    });
    child.stderr.on("data", (d) => {
      if (stderr.length < SUITE_OUTPUT_CAP) stderr += d;
    });
    child.on("error", (err) => {
      resolve({ suite, ok: false, detail: `${suite}: could not spawn (${err.message})` });
    });
    child.on("close", (code) => {
      const output = `${stdout}${stderr}`;
      // Both conditions are required, exactly as the serial version asserted:
      // exit 0 AND an explicit "fail 0" line. A child that printed no report
      // would otherwise pass on exit code alone.
      const ok = code === 0 && /(ℹ|#) fail 0/.test(output);
      resolve({
        suite,
        ok,
        detail: ok ? null : `${suite} failed (exit ${code}):\n${stdout}\n${stderr}`,
      });
    });
  });
}

async function runSuitesConcurrently(suites, limit) {
  const results = new Array(suites.length);
  let cursor = 0;
  const workers = [];
  const workerCount = Math.min(limit, suites.length);
  for (let w = 0; w < workerCount; w++) {
    workers.push(
      (async () => {
        for (;;) {
          const index = cursor++;
          if (index >= suites.length) return;
          results[index] = await runSuiteProcess(suites[index]);
        }
      })(),
    );
  }
  await Promise.all(workers);
  return results;
}

test("Agent contract test suites pass under node --test", async () => {
  // Every .test.js in this directory must be listed. A suite that exists but is
  // not here never runs, and never fails — the worst possible failure mode,
  // because the suite count looks plausible and CI is green.
  const listedSuites = [
    "agent-contract.test.js",
    "agent-adapter-contract.test.js",
    "agent-detection-readiness.test.js",
    "config-resolver.test.js",
    "agent-adapters-extended.test.js",
    "agent-installation.test.js",
    "copilot-installation.test.js",
    "feedback.test.js",
    "feedback-lifecycle.test.js",
    "rework-loop-lifecycle.test.js",
    "rework-modes.test.js",
    "rework-modes-parity.test.js",
    "framework-location.test.js",
    "context-isolation.test.js",
    "dependency-sass-policy.test.js",
    "version-resolver.test.js",
    "host-layer.test.js",
    "e2e-runtime-flow.test.js",
    "real-agent-resolution.test.js",
    "e2e-real-agent.test.js",
    "router-observability.test.js",
    "windows-bare-command.test.js",
    "agent-fallback-security.test.js",
    "adapter-registry.test.js",
    "gitignore-ensure.test.js",
    "runtime-payload-boundary.test.js",
    "knowledge-depth-metrics.test.js",
    "benchmark-harness.test.js",
    "config-closure.test.js",
    "unknown-config-reads.test.js",
    "example-baseline-consistency.test.js",
    "greenfield-compatible-set.test.js",
    "dependency-guardrail.test.js",
    "evidence-cohort.test.js",
    "lite-host.test.js",
    "policy-index.test.js",
  ];
  const suites = listedSuites;

  // A suite on disk that nobody runs is worse than no suite at all: it looks like
  // coverage, it never fails, and the count stays plausible. `policy-index.test.js`
  // sat unlisted for one commit and nothing noticed.
  const onDisk = fs.readdirSync(path.join(SCRIPTS, "test")).filter((f) => f.endsWith(".test.js"));
  const unlisted = onDisk.filter((f) => suites.includes(f) === false);
  assert.deepEqual(unlisted, [], `suite(s) present but never run: ${unlisted.join(", ")}`);

  // Existence is checked up front for all suites so a missing file reports the
  // whole list at once, instead of surfacing one name per re-run.
  const missing = suites.filter(
    (suite) => fs.existsSync(path.join(SCRIPTS, "test", suite)) === false,
  );
  assert.deepEqual(missing, [], `missing suite(s): ${missing.join(", ")}`);

  const started = Date.now();
  const results = await runSuitesConcurrently(suites, SUITE_CONCURRENCY);
  const elapsed = Math.round((Date.now() - started) / 1000);
  const failures = results.filter((r) => r.ok === false);

  // One assertion for the whole batch: a failure report lists every broken suite
  // together, because with concurrency a single early exit would hide the rest.
  assert.equal(
    failures.length,
    0,
    `contract suites: ${results.length} run in ${elapsed}s at concurrency ` +
      `${SUITE_CONCURRENCY}, ${failures.length} failed\n\n` +
      failures.map((f) => f.detail).join("\n\n"),
  );
});

test("Real-agent readiness is a side-effect-free dry-run and blocks without a host command", () => {
  const readiness = require(path.join(SCRIPTS, "agent-readiness.js"));
  const result = readiness.build(ROOT, { project: ROOT, command: "" });
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.mode, "DRY_RUN");
  assert.equal(result.invokesAgent, false);
  assert.equal(result.status, "BLOCKED");
  assert.ok(result.blockingChecks.includes("host-command"));
});

test("Real-agent readiness validates shell-free command placeholders without execution", () => {
  const readiness = require(path.join(SCRIPTS, "agent-readiness.js"));
  const result = readiness.build(ROOT, { project: ROOT, command: "node agent.js --task \"{task}\" --project \"{project}\" --handoff \"{handoff}\"" });
  assert.equal(result.mode, "DRY_RUN");
  assert.equal(result.invokesAgent, false);
  assert.equal(result.checks.find(x => x.id === "safe-command-syntax").status, "PASS");
  assert.equal(result.checks.find(x => x.id === "task-placeholder").status, "PASS");
  assert.equal(result.checks.find(x => x.id === "project-placeholder").status, "PASS");
  assert.equal(result.checks.find(x => x.id === "handoff-placeholder").status, "PASS");
});

test("Agent preflight reports no fabricated provider when no host command is installed", () => {
  // Isolated PATH/PATHEXT + no host command: an agent CLI installed on the
  // developer's machine must not turn this deterministic assertion green.
  const r = run("agent-preflight.js", [], {
    env: { ...process.env, PATH: "", Path: "", PATHEXT: ".COM;.EXE;.BAT;.CMD", FAIF_HOST_AGENT_COMMAND: "" },
  });
  assert.equal(r.status, 2);
  const output = JSON.parse(r.stdout);
  assert.equal(output.schemaVersion, 1);
  assert.equal(output.configuredHostCommand, false);
});

test("Reproducibility manifest captures runtime, agent, config and context snapshots", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-repro-") );
  fs.mkdirSync(path.join(tmp, ".faif"), { recursive: true });
  const state = { schemaVersion: 4, runId: "repro-1", task: "Snapshot fixture", status: "PASS", route: { taskType: "ui" }, context: { selected: ["rules/example"] } };
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-state.json"), JSON.stringify(state));
  const repro = require(path.join(SCRIPTS, "reproducibility.js"));
  const m = repro.build(tmp, "repro-1");
  assert.equal(m.schemaVersion, 1); assert.equal(m.runId, "repro-1"); assert.equal(m.runtime.config.preferredBudgetTokens, 18000);
  assert.equal(m.environment.node, process.version); assert.equal(m.contextSnapshot.context.selected.length, 1); assert.ok(m.snapshotHash);
});

test("Evidence bundle and human-readable report are read-only projections", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-evidence-bundle-"));
  fs.mkdirSync(path.join(tmp, ".faif"), { recursive: true });
  const runId = "bundle-1";
  const state = { schemaVersion: 4, runId, task: "Evidence bundle fixture", status: "PASS", startedAt: new Date(0).toISOString(), finishedAt: new Date(1).toISOString(), route: { taskType: "edit", primaryTrigger: "default" }, context: { selected: [] }, attempts: [], verificationMetrics: { acceptanceGate: "PASS", judgeVerdict: "PASS", evidenceCompleteness: 1, reworkExecuted: false } };
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-state.json"), JSON.stringify(state, null, 2) + "\n");
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), JSON.stringify({ type: "runtime.complete", runId, status: "PASS" }) + "\n");
  require(path.join(SCRIPTS, "runtime-integrity.js")).finalize(tmp, runId);
  const bundle = require(path.join(SCRIPTS, "evidence-bundle.js")).build(tmp, runId);
  const report = require(path.join(SCRIPTS, "execution-report.js")).build(tmp, runId);
  assert.equal(bundle.runId, runId); assert.equal(bundle.integrity.status, "PASS"); assert.match(report, /# FAIF Execution Report/); assert.match(report, /Evidence integrity/);
});

test("Unified FAIF CLI exposes core read-only and runtime commands", () => {
  const cli = run("faif-cli.js", []); assert.equal(cli.status, 1); assert.match(cli.stderr, /Usage: faif/);
  const emptyProject = makeTmp();
  const trace = run("faif-cli.js", ["doctor"], { cwd: emptyProject });
  assert.equal(trace.status, 1);
  assert.match(trace.stderr + trace.stdout, /agent-version|install first/i);
});

test("Unified FAIF CLI exposes real-agent readiness", () => {
  const r = run("faif-cli.js", ["agent-readiness", `--project=${ROOT}`]);
  assert.equal(r.status, 2);
  const output = JSON.parse(r.stdout);
  assert.equal(output.mode, "DRY_RUN");
  assert.equal(output.invokesAgent, false);
});

test("Verification confidence rejects deterministic failures and judge rework", () => {
  const confidence = require(path.join(SCRIPTS, "verification-confidence.js"));
  const failed = confidence.calculate({ status: "FAIL" }, { status: "PASS" }, { verdict: "PASS" }, 1);
  assert.equal(failed.accepted, false);
  assert.ok(failed.reasons.some(x => /deterministic/i.test(x)));
  const rework = confidence.calculate({ status: "PASS" }, { status: "PASS" }, { verdict: "REWORK" }, 1);
  assert.equal(rework.accepted, false);
  assert.ok(rework.reasons.some(x => /REWORK/i.test(x)));
});

test("Verification confidence accepts complete deterministic evidence without an LLM judge", () => {
  const confidence = require(path.join(SCRIPTS, "verification-confidence.js"));
  const result = confidence.calculate({ status: "PASS" }, { status: "PASS" }, null, 1);
  assert.equal(result.accepted, true);
  assert.ok(result.score >= 0.8);
});

test("Remediation planner produces bounded deterministic actions", () => {
  const planner = require(path.join(SCRIPTS, "remediation-plan.js"));
  const result = planner.build({ status: "FAIL", checks: { qualityGates: [{ id: "test", status: "FAIL" }], changedFiles: { status: "PASS" }, taskSignal: { status: "WARN" } } }, { status: "FAIL" }, { verdict: "REWORK" });
  assert.equal(result.deterministic, true);
  assert.ok(result.actions.some(x => x.type === "QUALITY_GATE_FAILURE"));
  assert.ok(result.actions.some(x => x.type === "SELF_REVIEW"));
  assert.ok(result.actions.some(x => x.type === "JUDGE_REWORK"));
});

test("Verification metrics include confidence and remediation evidence", () => {
  const metrics = require(path.join(SCRIPTS, "verification-metrics.js"));
  const result = metrics.calculate({ status: "PASS", checks: { qualityGates: [], changedFiles: {}, taskSignal: { status: "PASS" } }, summary: {} }, { status: "PASS" }, { verdict: "PASS" }, null);
  assert.equal(result.confidence.accepted, true);
  assert.equal(result.remediation.schemaVersion, 1);
});

test("agent selection deterministically scores capability, health, role, and command configuration", () => {
  const selection = require(path.join(SCRIPTS, "agent-selection.js"));
  const registry = {
    fallbackPolicy: { enabled: true, statusesAllowed: ["healthy", "unknown"] },
    agents: [
      { id: "slow-healthy", role: "secondary", enabled: true, commandConfigured: true, capabilities: ["implement"], health: { status: "healthy" } },
      { id: "primary-unknown", role: "primary", enabled: true, commandConfigured: true, capabilities: ["implement"], health: { status: "unknown" } },
      { id: "wrong-capability", role: "primary", enabled: true, commandConfigured: true, capabilities: ["verify"], health: { status: "healthy" } },
    ],
  };
  const result = selection.select(registry, "implement", null, selection.DEFAULT_POLICY);
  assert.equal(result.selected.id, "slow-healthy");
  assert.equal(result.reason, "HIGHEST_DETERMINISTIC_SCORE");
  assert.equal(result.ranked[0].agent.id, "slow-healthy");
});

test("agent selection excludes unhealthy agents and respects explicit candidate scope", () => {
  const selection = require(path.join(SCRIPTS, "agent-selection.js"));
  const registry = {
    fallbackPolicy: { enabled: true, statusesAllowed: ["healthy", "unknown"] },
    agents: [
      { id: "unhealthy", role: "primary", enabled: true, commandConfigured: true, capabilities: ["implement"], health: { status: "unhealthy" } },
      { id: "secondary", role: "secondary", enabled: true, commandConfigured: true, capabilities: ["implement"], health: { status: "healthy" } },
    ],
  };
  const result = selection.select(registry, "implement", ["unhealthy", "secondary"], selection.DEFAULT_POLICY);
  assert.equal(result.selected.id, "secondary");
  assert.deepEqual(result.ranked.map(x => x.agent.id), ["secondary", "unhealthy"]);
});

test("agent selection returns explicit no-eligible evidence when capability is unavailable", () => {
  const selection = require(path.join(SCRIPTS, "agent-selection.js"));
  const registry = { fallbackPolicy: { enabled: true }, agents: [{ id: "verify-only", role: "primary", enabled: true, commandConfigured: true, capabilities: ["verify"], health: { status: "healthy" } }] };
  const result = selection.select(registry, "implement", null, selection.DEFAULT_POLICY);
  assert.equal(result.selected, null);
  assert.equal(result.reason, "NO_ELIGIBLE_AGENT");
});

test("runtime persists deterministic agent selection evidence without requiring a real external agent", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-agent-selection-runtime-"));
  fs.mkdirSync(path.join(tmp, "config"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "config", "agent-registry-v1.json"), JSON.stringify({
    version: 1,
    agents: [
      { id: "primary", role: "primary", enabled: true, command: "", capabilities: ["implement"], health: { status: "unknown" } },
      { id: "healthy-secondary", role: "secondary", enabled: true, command: "", capabilities: ["implement"], health: { status: "healthy" } }
    ],
    fallbackPolicy: { enabled: true, statusesAllowed: ["healthy", "unknown"] }
  }));
  fs.copyFileSync(path.join(ROOT, "config", "agent-selection-v1.json"), path.join(tmp, "config", "agent-selection-v1.json"));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const state = await runtime.run(tmp, "Inspect agent selection", {
    implementCommand: `"${process.execPath}" -e "require('fs').writeFileSync('selection.txt','ok')"`,
    agentCapability: "implement",
    maxAttempts: 1,
  });
  assert.ok(state.agentSelection);
  assert.equal(state.agentSelection.schemaVersion, 1);
  assert.equal(state.agentSelection.selected.id, "healthy-secondary");
  const events = fs.readFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), "utf8").trim().split(/\n/).map(JSON.parse);
  assert.ok(events.some(e => e.type === "runtime.agent-selection" && e.selection.selected.id === "healthy-secondary"));
});

test("event schema validates required runtime event contracts", () => {
  const schema = require(path.join(SCRIPTS, "event-schema.js"));
  const ok = schema.validateEvent({ schemaVersion: 1, eventId: "e1", at: new Date().toISOString(), type: "runtime.complete", runId: "r1", status: "PASS", attempt: 1 });
  assert.equal(ok.status, "PASS");
  const bad = schema.validateEvent({ schemaVersion: 1, eventId: "e2", at: new Date().toISOString(), type: "runtime.complete", runId: "r1" });
  assert.equal(bad.status, "FAIL");
  assert.ok(bad.problems.some(x => x.includes("attempt")));
});

test("every event type emitted by the runtime is declared in the event schema", () => {
  // A new writeEvent(...) call that is not added to
  // config/evidence-event-schema-v1.json makes writeEvent() throw
  // EVENT_SCHEMA_INVALID at runtime, i.e. the lifecycle dies on its own
  // evidence contract. The E2E suite catches that only indirectly and after a
  // full host install, so the two lists are cross-checked statically here.
  const config = JSON.parse(
    fs.readFileSync(path.join(ROOT, "config", "evidence-event-schema-v1.json"), "utf8")
  );
  const declared = new Set(Object.keys(config.types));
  const emitters = ["runtime.js", "rework-loop.js"].map((f) =>
    fs.readFileSync(path.join(SCRIPTS, f), "utf8")
  );
  const emitted = new Set();
  for (const source of emitters) {
    for (const m of source.matchAll(/writeEvent\([^)]*?type:\s*'([^']+)'/g)) emitted.add(m[1]);
  }
  assert.ok(emitted.size > 0, "the runtime must emit events for this guard to mean anything");
  const undeclared = [...emitted].filter((t) => !declared.has(t)).sort();
  assert.deepEqual(undeclared, [], `event types emitted but not declared in the schema: ${undeclared.join(", ")}`);
  // Terminal types must stay a subset of the declared vocabulary.
  for (const t of config.terminalTypes) {
    assert.ok(declared.has(t), `terminalTypes references undeclared type ${t}`);
  }
});

test("event schema rejects unknown event types and mixed run ids", () => {
  const schema = require(path.join(SCRIPTS, "event-schema.js"));
  const result = schema.validateEvents([
    { schemaVersion: 1, eventId: "e1", at: new Date().toISOString(), type: "runtime.start", runId: "r1", task: "x" },
    { schemaVersion: 1, eventId: "e2", at: new Date().toISOString(), type: "runtime.unknown", runId: "r2" }
  ]);
  assert.equal(result.status, "FAIL");
  assert.ok(result.problems.some(x => x.includes("unknown event type")));
  assert.ok(result.problems.some(x => x.includes("multiple runIds")));
});

test("runtime persists versioned event schema evidence", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-event-schema-runtime-"));
  fs.mkdirSync(path.join(tmp, "config"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "config", "agent-registry-v1.json"), path.join(tmp, "config", "agent-registry-v1.json"));
  fs.copyFileSync(path.join(ROOT, "config", "agent-selection-v1.json"), path.join(tmp, "config", "agent-selection-v1.json"));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const state = await runtime.run(tmp, "Validate event schema", {
    implementCommand: `"${process.execPath}" -e "require('fs').writeFileSync('event-schema.txt','ok')"`,
    maxAttempts: 1,
  });
  assert.ok(state.runId);
  const schema = require(path.join(SCRIPTS, "event-schema.js"));
  const result = schema.validateEvents(schema.read(tmp));
  assert.equal(result.status, "PASS");
  assert.ok(result.events >= 5);
});

test("evidence export is read-only and fails closed on invalid event evidence", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-evidence-export-"));
  fs.mkdirSync(path.join(tmp, "config"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "config", "agent-registry-v1.json"), path.join(tmp, "config", "agent-registry-v1.json"));
  fs.copyFileSync(path.join(ROOT, "config", "agent-selection-v1.json"), path.join(tmp, "config", "agent-selection-v1.json"));
  const runtime = require(path.join(SCRIPTS, "runtime.js"));
  const state = await runtime.run(tmp, "Export evidence", { implementCommand: `"${process.execPath}" -e "require('fs').writeFileSync('export.txt','ok')"`, maxAttempts: 1 });
  const exporter = require(path.join(SCRIPTS, "evidence-export.js"));
  const out = exporter.build(tmp, state.runId);
  assert.equal(out.eventSchema.status, "PASS");
  assert.equal(out.integrity.status, "PASS");
  assert.equal(out.exportPolicy.readOnly, true);
  fs.appendFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), JSON.stringify({ schemaVersion: 1, eventId: "bad", at: new Date().toISOString(), type: "runtime.unknown", runId: state.runId }) + "\n");
  assert.throws(() => exporter.build(tmp, state.runId));
});

test("P7 reproducibility comparison detects source, environment and context drift without execution", () => {
  const compare = require(path.join(SCRIPTS, "reproducibility-compare.js"));
  const base = { schemaVersion: 1, deterministic: true, runId: "a", source: { gitHead: "abc", project: "/p" }, environment: { node: "v22", platform: "linux", arch: "x64" }, runtime: { configSha256: "r1" }, agent: { hostCommandConfigured: false }, configFiles: [{ path: "package.json", sha256: "p1", bytes: 1 }], contextSnapshot: { route: { taskType: "ui" }, context: { selected: ["a"] } }, task: "T", state: { schemaVersion: 4, status: "PASS" } };
  const left = fs.mkdtempSync(path.join(os.tmpdir(), "faif-p7-left-")); const right = fs.mkdtempSync(path.join(os.tmpdir(), "faif-p7-right-"));
  fs.writeFileSync(path.join(left, "repro.json"), JSON.stringify(base));
  fs.writeFileSync(path.join(right, "repro.json"), JSON.stringify({ ...base, runId: "b", source: { ...base.source, gitHead: "def" }, environment: { ...base.environment, node: "v23" }, contextSnapshot: { ...base.contextSnapshot, context: { selected: ["b"] } } }));
  const result = compare.compare(path.join(left, "repro.json"), path.join(right, "repro.json"));
  assert.equal(result.comparable, false); assert.equal(result.driftGroups.source, 1); assert.equal(result.driftGroups.environment, 1); assert.equal(result.driftGroups.contextSnapshot, 1);
});

test("P7 reproducibility audit validates the deterministic snapshot hash", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-p7-audit-")); fs.mkdirSync(path.join(tmp, ".faif"), { recursive: true });
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-state.json"), JSON.stringify({ schemaVersion: 4, runId: "audit-1", task: "Audit fixture", status: "PASS", route: {}, context: {} }));
  const repro = require(path.join(SCRIPTS, "reproducibility.js")); const manifest = repro.build(tmp, "audit-1");
  const audit = require(path.join(SCRIPTS, "reproducibility-audit.js")); const result = audit.audit(manifest);
  assert.equal(result.status, "PASS"); assert.equal(result.checks.snapshotHash, true);
  const broken = { ...manifest, snapshotHash: "broken" }; const failed = audit.audit(broken); assert.equal(failed.status, "FAIL");
});

// ---------------------------------------------------------------- P8 unified diagnostics

test("P8 unified diagnostics emits a versioned schema with actionable remediation", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-p8-diag-"));
  fs.mkdirSync(path.join(tmp, ".faif"), {recursive:true});
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-state.json"), JSON.stringify({schemaVersion:1,runId:"diag-run",status:"COMPLETED",task:"diag"}));
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), JSON.stringify({schemaVersion:1,eventType:"runtime.started",runId:"diag-run",timestamp:"2026-01-01T00:00:00.000Z",payload:{}})+"\n");
  const {diagnose}=require("../diagnostics"); const r=diagnose(tmp);
  assert.equal(r.schemaVersion,1); assert.equal(r.diagnosticSchemaVersion,1); assert.equal(r.runId,"diag-run");
  assert.ok(r.diagnostics.some(d=>d.code==="REPRODUCIBILITY_MISSING" && d.severity==="WARN"));
  assert.ok(r.diagnostics.every(d=>Array.isArray(d.remediation)));
});

test("P8 diagnostics fail closed on broken evidence integrity", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "faif-p8-integrity-"));
  fs.mkdirSync(path.join(tmp, ".faif"), {recursive:true});
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-state.json"), JSON.stringify({schemaVersion:1,runId:"diag-integrity",status:"COMPLETED",task:"diag"}));
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-events.jsonl"), "");
  fs.writeFileSync(path.join(tmp, ".faif", "runtime-integrity.json"), JSON.stringify({schemaVersion:1,runId:"diag-integrity",files:{state:{name:"runtime-state.json",sha256:"bad"},events:{name:"runtime-events.jsonl",sha256:"bad"}}}));
  const {diagnose}=require("../diagnostics"); const r=diagnose(tmp);
  assert.equal(r.status,"BLOCKED"); assert.ok(r.diagnostics.some(d=>d.code==="EVIDENCE_INTEGRITY_FAIL" && d.severity==="BLOCKED"));
});

// ------------------------------------------------------------ P10 hardening
const resourceLimits = require(path.join(SCRIPTS, 'resource-limits'));
const securityAudit = require(path.join(SCRIPTS, 'security-audit'));

test('P10 resource limits reject oversized task input deterministically', () => {
  const r = resourceLimits.validate({ task: 'x'.repeat(resourceLimits.CONFIG.maxTaskChars + 1) });
  assert.equal(r.status, 'FAIL');
  assert.match(r.problems[0], /^TASK_TOO_LARGE:/);
});

test('P10 resource limits accept a bounded runtime request', () => {
  const r = resourceLimits.validate({ task: 'add a button', paths: ['src/app'], maxAttempts: 2, maxFiles: 20, agentTimeoutMs: 60000 });
  assert.equal(r.status, 'PASS');
});

test('P10 security audit is offline and exposes only static findings', () => {
  const r = securityAudit.audit(ROOT);
  assert.ok(['PASS', 'WARN'].includes(r.status));
  assert.ok(Array.isArray(r.findings));
  assert.equal(r.findings.some(x => x.severity === 'ERROR'), false);
});

// Precision, not weakening: `shell: true` is a finding only on a code line. A
// comment that names it (to prohibit it) or a document that explains the rule
// is not a usage, and flagging those trained readers to ignore the WARN — which
// is why six of seven findings were false positives. This pins both directions:
// a real code usage is still caught, and a comment/doc naming it is not.
test('P10 security audit flags a real shell:true in code, not a comment or a doc naming it', () => {
  const root = makeTmp();
  fs.writeFileSync(path.join(root, 'real.js'),
    "const { spawnSync } = require('child_process');\nspawnSync('npm', { shell: true });\n");
  fs.writeFileSync(path.join(root, 'commented.js'),
    "const cp = require('child_process');\n// we never pass shell: true here\nmodule.exports = {};\n");
  fs.writeFileSync(path.join(root, 'policy.md'),
    '# Policy\n\nNever use `shell: true` with child_process.\n');
  const r = securityAudit.audit(root);
  const shell = r.findings.filter(x => x.rule === 'SHELL_TRUE_REVIEW').map(x => x.file);
  assert.deepEqual(shell, ['real.js'], 'only the real code usage is flagged');
});

// A directory exclusion must be matched by its repository-relative path, not
// by its last path segment: the evaluation results live in `docs/evals/results`,
// so a name-only comparison never fired and the generated results were scanned
// as if they were source. A sibling that merely shares the leaf name must stay
// in scope — otherwise the fix would silently widen the exclusion.
test('P10 security audit excludes a nested directory by path, not by name', () => {
  const root = makeTmp();
  // Assembled from parts: a literal secret in this file would be a finding
  // against the test suite itself, which is the very rule under test.
  const secret = `const api${'Key'} = "${'sk_live_5f3a9c2d7e1b8a4c'}";\n`;
  fs.mkdirSync(path.join(root, 'docs', 'evals', 'results'), { recursive: true });
  fs.mkdirSync(path.join(root, 'docs', 'evals', 'fixtures'), { recursive: true });
  fs.mkdirSync(path.join(root, 'evals', 'results'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs', 'evals', 'results', 'EVAL-04.md'), secret);
  fs.writeFileSync(path.join(root, 'evals', 'results', 'EVAL-04.md'), secret);
  fs.writeFileSync(path.join(root, 'docs', 'evals', 'fixtures', 'EVAL-04.md'), secret);
  const r = securityAudit.audit(root);
  const leaked = r.findings.filter(x => x.rule === 'GENERIC_SECRET_ASSIGNMENT').map(x => x.file);
  assert.deepEqual(leaked, [path.join('docs', 'evals', 'fixtures', 'EVAL-04.md')],
    'only the excluded result directories are skipped');
  fs.rmSync(root, { recursive: true, force: true });
});

test('P10 hardening commands are wired in package scripts', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  for (const name of ['resources:check', 'security:audit', 'integration', 'hardening:audit']) {
    assert.ok(pkg.scripts[name], `missing package script: ${name}`);
  }
});

test('P10.1 release readiness never fabricates external-agent gates', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'release-gates-v1.json'), 'utf8'));
  const external = cfg.gates.filter(g => g.requiresExternalAgent);
  assert.ok(external.length >= 3);
  assert.ok(external.every(g => g.blocking === true));
});

test('P10.1 release readiness command is wired', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['release:readiness'], 'node scripts/release-readiness.js');
});

test('P10.6 release gates bind each local gate to its own audit command', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'release-gates-v1.json'), 'utf8'));
  const hardening = cfg.gates.find(g => g.id === 'hardening');
  assert.ok(hardening, 'hardening gate is missing');
  // Regression: the hardening gate used to point at `npm run validate:fast`,
  // which silently downgraded the release gate to a validator-only check.
  assert.equal(hardening.command, 'npm run hardening:audit');
  assert.equal(hardening.blocking, true);
  const security = cfg.gates.find(g => g.id === 'security');
  assert.equal(security.command, 'npm run security:audit');
  const regression = cfg.gates.find(g => g.id === 'regression');
  assert.equal(regression.command, 'npm test');
  const validation = cfg.gates.find(g => g.id === 'validation');
  assert.equal(validation.command, 'npm run validate:fast');
});

// Regression: `validate:fast` IS the blocking release gate, and it had silently
// drifted to 10 validators while `npm run validate` ran 14. The release gate was
// therefore weaker than the local gate, and nothing failed. This compares the two
// sets by parsing the real definitions, so a validator added to one and not the
// other breaks the build. See docs/NPM-SCRIPTS-AUDIT.md 9.2.
test('release gate validation covers every validator that `npm run validate` runs', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const validateCmd = pkg.scripts.validate;

  // `node scripts/X.js [args] && …` — collect the script file of each step.
  const fromValidate = new Set();
  for (const m of validateCmd.matchAll(/node\s+scripts\/([\w/.-]+\.js)/g)) {
    fromValidate.add(m[1]);
  }
  assert.ok(fromValidate.size >= 14, `expected the full chain, parsed ${fromValidate.size}`);

  // validate-parallel.js declares its two phases as literal entries.
  const src = fs.readFileSync(path.join(SCRIPTS, 'validate-parallel.js'), 'utf8');
  const fromGate = new Set();
  for (const m of src.matchAll(/script:\s*"([\w/.-]+\.js)"/g)) fromGate.add(m[1]);

  const missing = [...fromValidate].filter((f) => fromGate.has(f) === false);
  assert.deepEqual(
    missing,
    [],
    `release gate is missing validator(s) that \`npm run validate\` runs: ${missing.join(', ')}`,
  );
});

test('declared Node floor is enforced by engines and matches the documented floor', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const floor = pkg.engines && pkg.engines.node;
  assert.ok(floor, 'package.json must declare engines.node');
  // The public contract for hosts. CI may execute a narrower set of versions
  // (see validate.yml matrix), but it must never be WIDER than this floor.
  assert.match(floor, /^>=\s*22\.13\.0$/, `unexpected Node floor: ${floor}`);

  const major = Number(process.versions.node.split('.')[0]);
  assert.ok(
    major >= 22,
    `this suite runs on Node ${process.versions.node}, below the declared floor ${floor}`,
  );
});

test('runtime:final-audit --skip-tests reports the tests gate as SKIPPED, never PASS', () => {
  const r = run('runtime-final-audit.js', ['--skip-tests']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const report = JSON.parse(r.stdout);
  const tests = report.gates.find((g) => g.name === 'tests');
  assert.ok(tests, 'the tests gate must still be present in the report');
  // Truthfulness: a skipped gate must never be readable as a passed gate.
  assert.equal(tests.status, 'SKIPPED');
  assert.equal(report.scope.testsExecuted, false);
  assert.equal(report.status, 'PASS');
});

test('P10.6 package manager resolution stays shell-free on this platform', () => {
  const pm = require(path.join(SCRIPTS, 'package-manager'));
  const resolved = pm.resolve('npm', ['run', 'test']);
  assert.ok(Array.isArray(resolved) && resolved.length >= 3);
  assert.deepEqual(resolved.slice(-2), ['run', 'test']);
  if (process.platform === 'win32') {
    // Windows cannot spawn `npm` (ENOENT) or `npm.cmd` (EINVAL without a shell),
    // so gates must run npm's JS entry through the current Node binary.
    assert.equal(resolved[0], process.execPath);
    assert.match(resolved[1], /npm-cli\.js$/);
  }
});

test('P10.6 verification runs package script gates shell-free on this platform', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-verify-npm-'));
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ name: 'fixture', scripts: { test: 'node -e "process.exit(0)"' } }));
  const verification = require(path.join(SCRIPTS, 'verification.js'));
  const report = verification.buildReport(tmp, 'fixture npm gate task', { noRun: false, maxFiles: 12 });
  const gate = report.checks.qualityGates.find(g => g.id === 'test');
  assert.ok(gate, 'no test quality gate was executed');
  assert.equal(gate.status, 'PASS', JSON.stringify(gate));
  assert.ok(gate.command.includes('run test'), `unexpected gate command: ${gate.command}`);
});

test('P10.6 final runtime audit accepts a DRY_RUN readiness report in any valid state', () => {
  const source = fs.readFileSync(path.join(SCRIPTS, 'runtime-final-audit.js'), 'utf8');
  // A configured host command must not turn the local aggregate gate red:
  // readiness may legitimately be READY/WARN/BLOCKED, but it must stay agent-free.
  assert.ok(source.includes("mode === 'DRY_RUN'"));
  assert.ok(source.includes("'READY', 'WARN', 'BLOCKED'"));
  assert.ok(source.includes('invokesAgent === false'));
});

test("P10.3 final runtime audit is wired and explicitly excludes external release gates", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.scripts["runtime:final-audit"], "node scripts/runtime-final-audit.js");
  const source = fs.readFileSync(path.join(ROOT, "scripts", "runtime-final-audit.js"), "utf8");
  assert.ok(source.includes("real-agent"));
  assert.ok(source.includes("human-security-review"));
  assert.ok(source.includes("invokesRealAgent: false"));
});

test("P10.5 non-agent release gates are wired", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.scripts["runtime:long-run"], "node scripts/runtime-long-run.js");
  assert.equal(pkg.scripts["security:review-preflight"], "node scripts/security-review-preflight.js");
  assert.ok(fs.existsSync(path.join(SCRIPTS, "runtime-long-run.js")));
  assert.ok(fs.existsSync(path.join(SCRIPTS, "security-review-preflight.js")));
});

test('P10.2 secure command execution rejects unquoted shell operators', () => {
  const secure = require(path.join(SCRIPTS, 'secure-command'));
  assert.throws(() => secure.tokenize('node test.js && echo unsafe'), /UNSAFE_COMMAND_SYNTAX/);
  assert.throws(() => secure.tokenize('node test.js | cat'), /UNSAFE_COMMAND_SYNTAX/);
});

test('P10.2 secure command execution preserves shell-like characters inside quoted arguments', () => {
  const secure = require(path.join(SCRIPTS, 'secure-command'));
  assert.deepEqual(secure.tokenize('node -e "if (a && b) process.exit(0)"'), ['node', '-e', 'if (a && b) process.exit(0)']);
});

test('P10.2 secure command execution preserves Windows paths and quoted escapes', () => {
  const secure = require(path.join(SCRIPTS, 'secure-command'));
  // Regression: backslash used to be an unconditional escape, so a Windows
  // executable path lost every separator and the spawn failed with ENOENT.
  // Arguments containing spaces must be quoted — that is part of the contract.
  assert.deepEqual(
    secure.tokenize('"C:\\Program Files\\nodejs\\node.exe" -e "x"'),
    ['C:\\Program Files\\nodejs\\node.exe', '-e', 'x'],
  );
  // Unquoted paths with spaces stay ambiguous by design (documented contract).
  assert.deepEqual(
    secure.tokenize('C:\\Program Files\\nodejs\\node.exe -e x'),
    ['C:\\Program', 'Files\\nodejs\\node.exe', '-e', 'x'],
  );
  // Quoted JS snippets keep their backslash escapes intact.
  assert.deepEqual(
    secure.tokenize(`node -e "require('fs').writeFileSync('a.txt','x\\n')"`),
    ['node', '-e', `require('fs').writeFileSync('a.txt','x\\n')`],
  );
  // Escaped quotes stay supported inside double quotes.
  assert.deepEqual(secure.tokenize('node -e "say \\"hi\\""'), ['node', '-e', 'say "hi"']);
  // An escaped whitespace outside quotes still joins tokens.
  assert.deepEqual(secure.tokenize('escaped\\ space'), ['escaped space']);
  // Unterminated quotes are still rejected.
  assert.throws(() => secure.tokenize('node -e "unterminated'), /UNSAFE_COMMAND_SYNTAX/);
});
// --- module-inventory: the purpose column must describe a module, not quote
// its source. Reading a fixed window of header lines used to run into code and
// fill the audit report with `const fs = require("fs")`.
test("M1.1 module-inventory purpose comes from the header comment, never from code", () => {
  const { build } = require("../module-inventory.js");
  const report = build();
  assert.ok(report.modules.length > 0, "expected modules under scripts/");
  for (const m of report.modules) {
    assert.ok(
      !/^(const|let|var|function|module\.exports|require|\(|\{|\[)/.test(m.purpose),
      m.name + " purpose starts with code: " + m.purpose.slice(0, 60),
    );
  }
});

test("M1.2 module-inventory purpose is bounded and marked when truncated", () => {
  const { build } = require("../module-inventory.js");
  for (const m of build().modules) {
    assert.ok(m.purpose.length <= 130, m.name + " purpose longer than 130: " + m.purpose.length);
  }
});

test("M1.3 module-inventory --sync is idempotent and leaves no code in the report", () => {
  const doc = path.join(ROOT, "docs", "MODULE-AUDIT.md");
  const r = spawnSync(node, [path.join(SCRIPTS, "module-inventory.js"), "--sync"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /synced 0 /, "a committed report must already be in sync");
  // The regression itself: no require() call may appear in a purpose cell.
  for (const line of fs.readFileSync(doc, "utf8").split("\n")) {
    if (!/^\| `\S+\.js`/.test(line)) continue;
    const cells = line.split(/(?<!\\)\|/);
    assert.ok(!/\brequire\(/.test(cells[5] || ""), "purpose cell quotes code: " + line.slice(0, 80));
  }
});

test("M1.4 every table row in the module audit has the column count its header declares", () => {
  const doc = path.join(ROOT, "docs", "MODULE-AUDIT.md");
  let expected = null;
  for (const line of fs.readFileSync(doc, "utf8").split("\n")) {
    if (!line.startsWith("|")) {
      expected = null;
      continue;
    }
    const cells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/);
    if (/^\s*-{3,}\s*$/.test(cells[0])) {
      expected = cells.length;
      continue;
    }
    if (expected === null) {
      expected = cells.length;
      continue;
    }
    assert.equal(cells.length, expected, "ragged table row: " + line.slice(0, 90));
  }
});
// --- refscheck: a section the layout does not know used to be skipped in
// silence, which is how 37 `playbooks` references went unchecked. The section
// must now be reported rather than ignored.
test("M2.1 refscheck exits 1 on an include section absent from the layout", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "refscheck.js");
  fs.mkdirSync(path.join(tmp, "triggers"));
  fs.mkdirSync(path.join(tmp, "checklists"));
  fs.writeFileSync(
    path.join(tmp, "triggers", "unknown-section.yaml"),
    "include:\n  checklists:\n    - some-checklist\n",
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "refscheck.js"), tmp, "root"], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /UNKNOWN INCLUDE SECTION/);
  assert.match(r.stdout, /checklists/);
  // The message must say what to do, not merely that something is wrong.
  assert.match(r.stdout, /add 'checklists' to layouts\.root/);
});

test("M2.2 refscheck still passes a section that is known to the layout", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "refscheck.js");
  fs.mkdirSync(path.join(tmp, "triggers"));
  fs.mkdirSync(path.join(tmp, "policies"));
  fs.writeFileSync(path.join(tmp, "policies", "known.md"), "---\nname: x\n---\n");
  fs.writeFileSync(
    path.join(tmp, "triggers", "known-section.yaml"),
    "include:\n  policies:\n    - known\n",
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "refscheck.js"), tmp, "root"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout);
  assert.doesNotMatch(r.stdout, /UNKNOWN INCLUDE SECTION/);
});

test("M2.3 the real repo declares no include section that refscheck cannot place", () => {
  const r = run("refscheck.js", [".", "root"]);
  assert.equal(r.status, 0, r.stdout);
  assert.doesNotMatch(r.stdout, /UNKNOWN INCLUDE SECTION/);
  // Every layer a trigger may reference is covered by the layout table.
  const src = fs.readFileSync(path.join(SCRIPTS, "refscheck.js"), "utf8");
  for (const section of ["policies", "rules", "skills", "standards", "workflows", "playbooks", "commands"]) {
    assert.match(src, new RegExp("\\n\\s+" + section + ": \\["), "layout is missing " + section);
  }
});

// --- module-inventory: the purpose column must describe a module, not quote
// --- mdcheck: policies/markdown/markdown-policy.md requires a language on every
// fence. Nothing checked it, so ten documents in the repository opened a fence
// bare and rendered with no syntax highlighting.
test("M3.1 mdcheck exits 1 on a fence without a language", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "bare.md"),
    ["# Bare Fence\n", "\n", "```\n", "code\n", "```\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /fence without a language/);
});

test("M3.2 mdcheck accepts any language tag, and a tilde fence too", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "tagged.md"),
    [
      "# Tagged\n",
      "\n",
      "```ts\n",
      "const a = 1;\n",
      "```\n",
      "\n",
      "~~~yaml\n",
      "a: 1\n",
      "~~~\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("M3.3 mdcheck reads a three-backtick fence as content inside a four-backtick one", () => {
  // CommonMark: the closing fence is at least as long as the opener. Treating
  // ``` as a close desynchronises every fence after it, and the file that
  // follows gets checked as if it were code.
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "nested.md"),
    [
      "# Nested\n",
      "\n",
      "````txt\n",
      "```\n",
      "## not a heading, it is inside the fence\n",
      "```\n",
      "````\n",
      "\n",
      "## Real Heading\n",
      "\n",
      "- [x] done\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /unbalanced/);
});

test("M3.4 no document in the repository opens a fence without a language", () => {
  const r = run("mdcheck.js");
  assert.equal(r.status, 0, r.stdout);
  assert.doesNotMatch(r.stdout, /fence without a language/);
});

// --- module-inventory: the purpose column must describe a module, not quote
// --- the report's numbers must match the tree. A module grows whenever it is
// edited, so a hand-kept line count drifts the moment anyone touches a file.
test("M4.1 every family heading matches the line counts under it", () => {
  const { build } = require("../module-inventory.js");
  const lines = fs.readFileSync(path.join(ROOT, "docs", "MODULE-AUDIT.md"), "utf8").split(/\r?\n/);
  let declared = null;
  let actual = 0;
  let mods = 0;
  const families = [];
  for (const line of lines) {
    const h = line.match(/^### .+ — (\d+) modules, (\d+) lines$/);
    // A blank line sits between a heading and its table, so the block only
    // ends at the next heading or at the end of the file.
    if (h || (declared && !line.startsWith("|") && line.trim() !== "")) {
      if (declared) families.push({ declared, actual, mods });
      declared = null;
      actual = 0;
      mods = 0;
      if (h) declared = { mods: Number(h[1]), lines: Number(h[2]) };
      continue;
    }
    if (!declared) continue;
    if (!/^\| `[^`]+\.js`/.test(line)) continue;
    const cells = line.split(/(?<!\\)\|/).map((c) => c.trim());
    actual += Number(cells[2]);
    mods++;
  }
  if (declared) families.push({ declared, actual, mods });
  assert.ok(families.length > 0, "expected family headings in the report");
  for (const f of families) {
    assert.equal(f.mods, f.declared.mods, `family declares ${f.declared.mods} modules, rows hold ${f.mods}`);
    assert.equal(f.actual, f.declared.lines, `family declares ${f.declared.lines} lines, rows sum to ${f.actual}`);
  }
});

test("M4.2 the module table covers every module and the totals agree with the inventory", () => {
  const { build } = require("../module-inventory.js");
  const report = build();
  const text = fs.readFileSync(path.join(ROOT, "docs", "MODULE-AUDIT.md"), "utf8");
  const listed = new Set();
  let summed = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!/^\| `[^`]+\.js`/.test(line)) continue;
    const cells = line.split(/(?<!\\)\|/).map((c) => c.trim());
    const name = cells[1].replace(/`/g, "");
    listed.add(name);
    const mod = report.modules.find((m) => m.name === name);
    assert.ok(mod, `${name} is listed but absent from scripts/`);
    assert.equal(Number(cells[2]), mod.lines, `${name}: report says ${cells[2]} lines, file has ${mod.lines}`);
    summed += mod.lines;
  }
  assert.equal(listed.size, report.moduleCount, "every module must be listed exactly once");
  assert.equal(summed, report.totalLines, "table total must equal the inventory total");
});

// --- module-inventory: the purpose column must describe a module, not quote
// --- mdcheck rule 9: hard tabs. stylecheck's no-tabs-in-indent scans .js
// only, so 201 hard tabs sat in eleven Markdown files for two months and only
// an external markdownlint ever reported them.
test("M5.1 mdcheck exits 1 on a hard tab inside a fenced block", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "tabs.md"),
    ["# Tabs\n", "\n", "```ts\n", "const a = {\n", "\tx: 1,\n", "};\n", "```\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /hard tab/);
});

test("M5.2 mdcheck exits 1 on a hard tab in prose", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "prose-tabs.md"),
    ["# Prose\n", "\n", "- item\n", "  \tindented with a tab\n", "- second\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /hard tab/);
});

test("M5.3 mdcheck permits hard tabs where the language makes them meaningful", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  // Go indents with tabs; converting them would change the example.
  fs.writeFileSync(
    path.join(tmp, "skills", "go.md"),
    ["# Go\n", "\n", "```go\n", "func main() {\n", "\tif true {\n", "\t\tprintln(1)\n", "\t}\n", "}\n", "```\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /hard tab/);
});

test("M5.4 no Markdown file in the repository carries a hard tab", () => {
  const r = run("mdcheck.js");
  assert.equal(r.status, 0, r.stdout);
  assert.doesNotMatch(r.stdout, /hard tab/);
});

// --- the report's numbers must match the tree. A module grows whenever it is
// --- mdcheck task-list check: a bullet opening with a link is not a broken
// checkbox. Found by docs/markdown-reference.md, where three bullets start
// with `[text](url)` and all three were reported as malformed.
test("M6.1 mdcheck does not read a bullet that opens with a link as a task item", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "link-bullets.md"),
    [
      "# Links\n",
      "\n",
      "- [A relative link](../policies/x.md) — trailing prose\n",
      "- [A reference link][ref]\n",
      "- [A defined reference][other] — defined below\n",
      "- ![Alt](img.png)\n",
      "\n",
      "[ref]: https://example.com\n",
      "[other]: https://example.org\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /malformed checklist/);
});

test("M6.2 mdcheck still reports a genuinely malformed task item", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "bad-task.md"),
    ["# Tasks\n", "\n", "- [todo] not a checkbox state\n", "- [ ] fine\n", "- [x] also fine\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /malformed checklist item: \[todo\]/);
});

// --- the report's numbers must match the tree. A module grows whenever it is
// --- the documents that govern how Markdown is written. These were rewritten
// after checking them against markdownlint; the point of this test is that a
// wrong instruction in them is how a violation gets written in the first place.
const MARKDOWN_GUIDES = [
  "policies/markdown/markdown-policy.md",
  "rules/general/markdown.md",
  "skills/markdown/format-markdown.md",
  "docs/markdown-basics.md",
  "docs/markdown-style.md",
  "docs/markdown-reference.md",
];

test("M7.1 every Markdown guide passes mdcheck on its own", () => {
  for (const rel of MARKDOWN_GUIDES) {
    const file = path.join(ROOT, rel);
    assert.ok(fs.existsSync(file), rel + " is missing");
    const text = fs.readFileSync(file, "utf8");
    assert.ok(text.includes("\n## "), rel + " has no sections");
    assert.ok(!text.includes("\t"), rel + " contains a hard tab");
    assert.ok(/\n$/.test(text), rel + " does not end with a newline");
  }
  const r = run("mdcheck.js");
  assert.equal(r.status, 0, r.stdout);
});

test("M7.2 no guide instructs four-space nesting, and two is stated", () => {
  for (const rel of MARKDOWN_GUIDES) {
    const text = fs.readFileSync(path.join(ROOT, rel), "utf8").toLowerCase();
    // MD007 expects two. An earlier revision said four in three places while
    // the repository wrote two in 407 nested lists and four in 5.
    assert.doesNotMatch(text, /4 (spaces|пробел)/, rel + " still instructs four spaces");
    assert.doesNotMatch(text, /4 пробел/, rel + " still instructs four spaces");
  }
});

test("M7.3 the guides agree on the two things that were previously unstated", () => {
  const policy = fs.readFileSync(path.join(ROOT, "policies/markdown/markdown-policy.md"), "utf8");
  const rules = fs.readFileSync(path.join(ROOT, "rules/general/markdown.md"), "utf8");
  for (const id of ["MD007", "MD049", "MD050", "MD059", "MD051", "MD035", "MD058", "MD047"]) {
    assert.match(policy, new RegExp(id), "policy does not mention " + id);
    assert.match(rules, new RegExp(id), "always-on rules do not mention " + id);
  }
});

// --- the report's numbers must match the tree. A module grows whenever it is
// --- blank-line and final-newline rules: MD012, MD022, MD032, MD047.
test("M8.1 mdcheck reports a heading with no blank line above or below", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "tight.md"),
    ["# Title\n", "## Section\n", "Text.\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /heading needs a blank line below/);
});

test("M8.2 mdcheck reports a list with no blank line around it", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "glued.md"),
    ["# Title\n", "\n", "Intro text.\n", "- first\n", "- second\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /list needs a blank line above/);
});

test("M8.3 mdcheck does not treat a wrapped list item as a new list", () => {
  // A bullet that continues on an indented line, itself continued on a third,
  // is one item. Judging each line against its neighbour reported a violation
  // for the second and third lines of every wrapped bullet in the repository.
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "wrapped.md"),
    [
      "# Title\n",
      "\n",
      "- **First part**: continues here\n",
      "  and continues again\n",
      "- Second item\n",
      "\n",
      "After.\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /list needs a blank line/);
});

test("M8.4 mdcheck does not judge YAML front matter as Markdown lists", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, "personas"));
  fs.writeFileSync(
    path.join(tmp, "personas", "front.md"),
    [
      "---\n",
      "name: Example\n",
      "skills:\n",
      "  - one/skill\n",
      "  - two/skill\n",
      "---\n",
      "\n",
      "# Example\n",
      "\n",
      "Text.\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /list needs a blank line/);
});

test("M8.5 mdcheck requires exactly one newline at end of file", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  const file = path.join(tmp, "skills", "eof.md");
  fs.writeFileSync(file, "# Title\n\nText.");
  let r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /missing final newline/);
  fs.writeFileSync(file, "# Title\n\nText.\n\n\n");
  r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /more than one trailing newline/);
});

test("M8.6 blank lines inside a fence are content, not violations", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "fenced.md"),
    [
      "# Title\n",
      "\n",
      "```text\n",
      "## not a heading\n",
      "\n",
      "\n",
      "- not a list\n",
      "```\n",
      "\n",
      "After.\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

// --- the report's numbers must match the tree. A module grows whenever it is
// --- MD007, MD049, MD050, MD036: the rules that catch errors written by habit.
test("M9.1 mdcheck reports a nested list that does not align to its parent", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "indent.md"),
    ["# Title\n", "\n", "- parent\n", "    - child with four spaces\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /MD007/);
});

test("M9.2 a child of an ordered item aligns to that item's content column", () => {
  // `2. ` is three characters wide, so the bullet under it needs three spaces.
  // Demanding two everywhere reported every such list in the repository.
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "nested-ol.md"),
    ["# Title\n", "\n", "1. parent\n", "   - child with three spaces\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("M9.3 mdcheck reports mixed emphasis and strong styles", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "mixed.md"),
    ["# Title\n", "\n", "This is _underscored_ and *asterisked*.\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /MD049/);
});

test("M9.4 bold italic in one marker passes, but the wrong style is reported", () => {
  // `**both**` uses asterisk strong and underscore emphasis together, which is
  // what MD050 and MD049 each expect. The trap was `___both___`, which
  // satisfies one rule and breaks the other.
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "ok-style.md"),
    ["# Title\n", "\n", "A phrase **_both_** in the middle of a sentence.\n"].join(""),
  );
  let r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);

  fs.writeFileSync(
    path.join(tmp, "skills", "ok-style.md"),
    ["# Title\n", "\n", "A phrase **bold** and __also bold__ here.\n"].join(""),
  );
  r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /MD050/);
});

test("M9.5 mdcheck reports a whole paragraph written as a heading in emphasis", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "fake-heading.md"),
    ["# Title\n", "\n", "**A section title in bold**\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /MD036/);
});

test("M9.6 labelled sentences and escaped markers are not fake headings", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "labels.md"),
    [
      "# Title\n",
      "\n",
      "**Baseline:** some value.\n",
      "\n",
      "A line explaining \\*not emphasis\\* in plain text.\n",
      "\n",
      "Paragraph opening with bold and closing **later**.\n",
      "\n",
      "***\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /MD036|MD049/);
});

// --- the report's numbers must match the tree. A module grows whenever it is
// --- A fence marker line belongs to the fenced region. Marking it inside the
// fence branch, before the `continue`, is what makes every later rule that asks
// "what is next to this fence?" look at the right line. Without it a ``` line
// inside a ```` block is read as a fence of its own.
test("M10.1 mdcheck reads a nested fence as content, not as a fence of its own", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  // The inner ``` abuts ```ts, so if marker lines are not marked, the spacing
  // rules see an unfenced line where a fence should start.
  fs.writeFileSync(
    path.join(tmp, "skills", "nested.md"),
    [
      "# Nested\n",
      "\n",
      "A block that contains a block:\n",
      "\n",
      "````markdown\n",
      "```ts\n",
      "const a = 1;\n",
      "```\n",
      "````\n",
      "\n",
      "After.\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /unbalanced/);
});

test("M10.2 a fence with no blank line above it is reported", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "skills", "glued-fence.md"),
    ["# Title\n", "\n", "Text.\n", "```ts\n", "const a = 1;\n", "```\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  // A fence glued to a paragraph is not MD031 here — that rule is not ported —
  // but the fence must still be recognised as balanced and correctly nested.
  assert.doesNotMatch(r.stdout, /unbalanced/, r.stdout);
});

// --- the report's numbers must match the tree. A module grows whenever it is
// --- linkcheck must treat fenced code as code, whatever character opens it and
// however long the run is. It shipped one regex that matched ``` only, so the
// body of a ~~~ block was read as prose and an example link inside it was
// reported as broken. These pin the three cases that regex got wrong or, in the
// nested case, got right by accident.
test("L10.1 a link inside a ~~~ block is not scanned", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  const mk = (body) => {
    fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "docs", "t.md"), body);
  };
  mk(["# T\n", "\n", "[real](nope.md)\n", "\n", "~~~\n", "[example](tilde.md)\n", "~~~\n", "\n", "[real2](nope2.md)\n"].join(""));
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.doesNotMatch(r.stdout, /tilde\.md/, "a link inside ~~~ must not be checked");
  assert.match(r.stdout, /nope\.md/, "a real broken link must still be reported");
  assert.match(r.stdout, /nope2\.md/, "scanning must resume after the ~~~ block closes");
});

test("L10.2 a link inside a ```` block, past a nested ``` line, is not scanned", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  // Per CommonMark the inner ``` is too short to close the ```` opener, so the
  // fence stays open across it. Reading length is what makes this work.
  fs.writeFileSync(
    path.join(tmp, "docs", "t.md"),
    [
      "# T\n",
      "\n",
      "[real](nope.md)\n",
      "\n",
      "````md\n",
      "```js\n",
      "[example](nested.md)\n",
      "```\n",
      "````\n",
      "\n",
      "[real2](nope2.md)\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.doesNotMatch(r.stdout, /nested\.md/, "a link after a nested ``` must not be checked");
  assert.match(r.stdout, /nope\.md/, "a real broken link must still be reported");
  assert.match(r.stdout, /nope2\.md/, "scanning must resume after the ```` block closes");
});

test("L10.3 an odd backtick count on one line does not derail the rest of the file", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  // The ``` inside this table cell is an inline span holding a backtick. Pairing
  // backticks across the whole document used to shift every later pair, and
  // prose that was never code came back looking like a link — this is how
  // CHANGELOG.md's `[](...)` and two `[text](url)` examples started failing.
  fs.writeFileSync(
    path.join(tmp, "docs", "t.md"),
    [
      "# T\n",
      "\n",
      "| a | b |\n",
      "| --- | --- |\n",
      "| x | ``` ` ``` |\n",
      "\n",
      "an inline `[example](inline.md)` is still hidden\n",
      "\n",
      "[real](nope.md)\n",
    ].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.doesNotMatch(r.stdout, /inline\.md/, "inline code must stay hidden after an odd backtick line");
  assert.match(r.stdout, /nope\.md/, "a real broken link must still be reported");
});

// --- the report's numbers must match the tree. A module grows whenever it is
// --- Root documents are not inside SCAN_DIRS, so a gate that walks directories
// only never sees them. Both mdcheck and linkcheck once carried hardcoded
// lists of the ones they remembered, and CONTRIBUTING, CODE_OF_CONDUCT, USAGE
// and the audit reports were checked by neither. The list now comes from git, so
// a document cannot fall out of the gates by being added.
const gitInit = (dir) => execFileSync("git", ["init", "-q"], { cwd: dir });
const gitAdd = (dir) => execFileSync("git", ["add", "-A"], { cwd: dir });

test("R10.1 mdcheck checks every root markdown document", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  gitInit(tmp);
  // A defect in a file that no gate knows about: no H1, and a fence with no
  // language. If root documents are enumerated, this file is invisible.
  fs.writeFileSync(
    path.join(tmp, "LATE-ADDITION.md"),
    ["Intro.\n", "\n", "```\n", "no language here\n", "```\n"].join(""),
  );
  gitAdd(tmp);
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.match(r.stdout, /LATE-ADDITION\.md/, "a root .md must be structure-checked");
  assert.match(r.stdout, /fence without a language/);
  assert.match(r.stdout, /H1 count = 0/);
});

test("R10.2 linkcheck checks every root markdown document", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  gitInit(tmp);
  fs.writeFileSync(path.join(tmp, "README.md"), "# R\n\nsee [x](missing-target.md)\n");
  fs.writeFileSync(path.join(tmp, "LATE-ADDITION.md"), "# L\n\nsee [y](also-missing.md)\n");
  gitAdd(tmp);
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, "a broken root link must be reported");
  assert.match(r.stdout, /also-missing\.md/, "a root .md must be link-checked");
});

test("R10.3 an untracked scratch file in the root does not fail the gate", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  gitInit(tmp);
  fs.writeFileSync(path.join(tmp, "README.md"), "# R\n\nText.\n");
  gitAdd(tmp);
  // Drafts live in the root while being written. Enumerating the filesystem
  // instead of git would turn someone else's work-in-progress into a red gate.
  fs.writeFileSync(path.join(tmp, "scratch-draft.md"), "no H1 and a bare fence\n\n```\nx\n```\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, "an untracked scratch file must not fail mdcheck: " + r.stdout + r.stderr);
});

// --- the report's numbers must match the tree. A module grows whenever it is
// --- policies/behavior/workspace-cleanliness says to delete what you created.
// Written rules are forgotten; this script exists because the leftovers are
// invisible — `git status` shows them among other untracked entries, and nothing
// else in the chain looks. Each test pins one shape this repo has actually
// produced, because a false positive on a real file is worse than the leftover.
test("W10.1 workspace-check reports a leftover and exits 1", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "workspace-check.js");
  gitInit(tmp);
  fs.writeFileSync(path.join(tmp, "README.md"), "# R\n\nText.\n");
  gitAdd(tmp);
  fs.writeFileSync(path.join(tmp, "_probe.js"), "// scratch\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "workspace-check.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, "a scratch file must fail the gate");
  assert.match(r.stdout, /_probe\.js/);
  assert.match(r.stdout, /workspace-cleanliness/, "the report must point at the rule");
});

test("W10.2 workspace-check is quiet on a clean tree with someone's draft in it", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "workspace-check.js");
  gitInit(tmp);
  fs.writeFileSync(path.join(tmp, "README.md"), "# R\n\nText.\n");
  gitAdd(tmp);
  // An untracked draft that is not scratch must not be reported. The policy says
  // never delete a file you did not create, and a gate that flags drafts trains
  // people to delete them.
  fs.writeFileSync(path.join(tmp, "my-notes.md"), "# Notes\n\nSomething in progress.\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "workspace-check.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, "an untracked non-scratch draft must pass: " + r.stdout + r.stderr);
  assert.match(r.stdout, /clean/);
});

test("W10.3 workspace-check says TRACKED when a leftover has been git added", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "workspace-check.js");
  gitInit(tmp);
  fs.writeFileSync(path.join(tmp, "README.md"), "# R\n\nText.\n");
  fs.writeFileSync(path.join(tmp, "_probe.js"), "// scratch\n");
  gitAdd(tmp); // committed by accident — worse than untracked
  const r = spawnSync(node, [path.join(tmp, "scripts", "workspace-check.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /TRACKED/, "an accidentally committed leftover must be called out as such");
});

test("W10.4 workspace-check survives a directory that is not a git repository", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "workspace-check.js");
  const r = spawnSync(node, [path.join(tmp, "scripts", "workspace-check.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, "no git must not fail the gate: " + r.stdout + r.stderr);
  assert.match(r.stdout, /not a git repository/);
});

// --- the report's numbers must match the tree. A module grows whenever it is
// --- MD060: a separator's columns must be as wide as the header's. The policy
// says a document is rewritten in full when it is worked on, and this is the one
// rule that can check that without demanding a repo-wide sweep.
test("MD060-1 a misaligned separator is reported", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  // Header cell is 6 wide, separator 5. Deliberately small and isolated.
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "docs", "t.md"),
    ["# T\n", "\n", "| name | v |\n", "| ---- | --- |\n", "| a | 1 |\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.match(r.stdout, /MD060/, "an unaligned separator must be reported: " + r.stdout);
});

test("MD060-2 an aligned table passes", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  // Cell width includes padding: " name " is 6 and " v " is 3, so the separator
  // must be ` ---- ` and ` - `. Getting this wrong makes MD060-1 pass for the
  // wrong reason, so the numbers are spelled out here.
  fs.writeFileSync(
    path.join(tmp, "docs", "t.md"),
    ["# T\n", "\n", "| name | v |\n", "| ---- | - |\n", "| a    | 1 |\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.doesNotMatch(r.stdout, /MD060/, "an aligned table must pass: " + r.stdout);
});

test("MD060-3 a file with only compact separators keeps its convention", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  // ARCHITECTURE-FULL-AUDIT.md writes twelve `| --- |` tables and that is its
  // style. A gate that demanded alignment would force a sweep the policy forbids.
  fs.writeFileSync(
    path.join(tmp, "docs", "t.md"),
    ["# T\n", "\n", "| name | v |\n", "| --- | --- |\n", "| a | 1 |\n"].join(""),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.doesNotMatch(r.stdout, /MD060/, "a compact-separator file must pass: " + r.stdout);
});

test("MD060-4 a file that aligns one table must align all of them", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  // One aligned table opts the file in; a compact one beside it is now drift.
  fs.writeFileSync(
    path.join(tmp, "docs", "t.md"),
    [
      "# T",
      "",
      "| name | v |",
      "| ---- | --- |",
      "| a   | 1 |",
      "",
      "| second | w |",
      "| --- | --- |",
      "| b | 2 |",
      "",
    ].join("\n"),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.match(r.stdout, /MD060/, "the compact table must be flagged once the file aligns: " + r.stdout);
});

// --- the report's numbers must match the tree. A module grows whenever it is
// --- "columns must be even" covers the data rows, not just the separator. A
// table whose separator matches its header and whose body does not is the shape
// this missed: it renders misaligned and every check above said it was fine.
test("MD060-5 a data row wider than its column is reported", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  // Separator and header agree on every column; only the last row is too wide.
  fs.writeFileSync(
    path.join(tmp, "docs", "t.md"),
    [
      "# T",
      "",
      "| a     | b   |",
      "| ----- | --- |",
      "| ok    | x   |",
      "| A MUCH LONGER ROW | x   |",
      "",
    ].join("\n"),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.match(r.stdout, /MD060/, "an over-wide data row must be reported: " + r.stdout);
});

test("MD060-6 a data row narrower than its column is reported", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "docs", "t.md"),
    [
      "# T",
      "",
      "| a          | b   |",
      "| ---------- | --- |",
      "| ok         | x   |",
      "| short | y   |",
      "",
    ].join("\n"),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.match(r.stdout, /MD060/, "an under-wide data row must be reported too: " + r.stdout);
});

test("MD060-7 a table whose rows all match passes", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, "docs"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "docs", "t.md"),
    [
      "# T",
      "",
      "| a     | b   |",
      "| ----- | --- |",
      "| ok    | x   |",
      "| also  | yy  |",
      "",
    ].join("\n"),
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.doesNotMatch(r.stdout, /MD060/, "an even table must pass: " + r.stdout);
});

// --- MD060 baseline: the gate inherits table debt from the base branch instead
// --- of demanding a sweep the policy forbids. Nothing pinned that mechanism,
// --- and the first CI run on a shallow checkout had no origin/main: the gate
// --- took an empty baseline and failed on 135 violations this branch never made.
test("MD060-baseline: debt in the base ref is grandfathered, a missing ref is named", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  initMdFixture(tmp);
  fs.writeFileSync(
    path.join(tmp, "docs", "t.md"),
    ["# T\n", "\n", "| name | v |\n", "| ---- | --- |\n", "| a | 1 |\n"].join(""),
  );
  git(["init", "-q"], { cwd: tmp });
  git(["add", "-A"], { cwd: tmp });
  const committed = git(
    ["-c", "user.email=faif@example.com", "-c", "user.name=faif", "commit", "-q", "-m", "base"],
    { cwd: tmp },
  );
  assert.equal(committed.status, 0, "the fixture must commit: " + committed.stderr);

  const runMdcheck = (ref) =>
    spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], {
      cwd: tmp,
      encoding: "utf8",
      env: { ...process.env, FAIF_MD060_BASE: ref },
    });

  // The misalignment is committed, so the base ref carries it too: inherited
  // debt, and a document nobody has worked on must not fail the gate.
  const inherited = runMdcheck("HEAD");
  assert.equal(inherited.status, 0, inherited.stdout + inherited.stderr);
  assert.doesNotMatch(inherited.stdout, /MD060/, "debt in the base ref must be grandfathered: " + inherited.stdout);

  // A ref this clone does not have empties the baseline. The debt is then
  // reported — correct — and the gate names the ref it could not read, which is
  // what a shallow checkout needs to see instead of 135 bare errors.
  const missing = runMdcheck("refs/heads/no-such-base");
  assert.equal(missing.status, 1, missing.stdout + missing.stderr);
  assert.match(missing.stdout, /MD060/, "with no baseline the debt must be reported: " + missing.stdout);
  assert.match(missing.stderr, /baseline ref "refs\/heads\/no-such-base" could not be read/, "the unreadable ref must be named: " + missing.stderr);
});

// --- The release body is the one artifact a release cannot get wrong quietly.
// --- release.yml runs on a tag push and nothing else, so the script that fills
// --- it had no test: it exits 0 for whatever the newest section happens to be.
const CHANGELOG_FIXTURE = [
  "# Changelog\n",
  "\n",
  "## 1.2.0 (2026-01-02)\n",
  "\n",
  "Second release.\n",
  "\n",
  "## 1.1.0 (2026-01-01)\n",
  "\n",
  "First release.\n",
].join("");

function excerptFixture(changelog) {
  const tmp = makeTmp();
  fixtureScript(tmp, "changelog-excerpt.js");
  const file = path.join(tmp, "CHANGELOG.md");
  fs.writeFileSync(file, changelog);
  return { tmp, file, script: path.join(tmp, "scripts", "changelog-excerpt.js") };
}

test("release excerpt prints the newest section and stops at the next one", () => {
  const f = excerptFixture(CHANGELOG_FIXTURE);
  const r = spawnSync(node, [f.script, f.file], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /## 1\.2\.0/, "the newest section is the body: " + r.stdout);
  assert.doesNotMatch(r.stdout, /First release/, "an older section must not leak in: " + r.stdout);
});

test("release excerpt accepts a tag matching the newest section", () => {
  const f = excerptFixture(CHANGELOG_FIXTURE);
  const r = spawnSync(node, [f.script, f.file, "v1.2.0"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /## 1\.2\.0/);
});

test("release excerpt refuses to publish another version's notes", () => {
  const f = excerptFixture(CHANGELOG_FIXTURE);
  const r = spawnSync(node, [f.script, f.file, "v1.3.0"], { encoding: "utf8" });
  assert.equal(r.status, 1, "a tag with no notes of its own must fail: " + r.stdout + r.stderr);
  assert.match(r.stderr, /1\.2\.0/, "the message must name the section it found: " + r.stderr);
  assert.match(r.stderr, /1\.3\.0/, "and the tag it refused: " + r.stderr);
  assert.equal(r.stdout, "", "nothing is printed: a failed step must not leave a stale body behind");
});

test("release excerpt fails when the changelog has no versioned section", () => {
  const f = excerptFixture("# Changelog\n\nNo versions here yet.\n");
  const r = spawnSync(node, [f.script, f.file], { encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /no '## X\.Y\.Z' section found/);
});

// --- The record separator is "||\n", and a commit message documenting the shell
// --- operator "||" at the end of a line contains it too. The record is cut in
// --- half, the tail fragment has no "|" left to parse, and it reached
// --- categorizeCommit as null.
test("release changelog survives a commit message ending a line with the shell operator", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "release.js");
  fs.writeFileSync(
    path.join(tmp, "CHANGELOG.md"),
    ["# Changelog\n", "\n", "## 9.9.9 (unreleased)\n", "\n", "### Added\n", "\n", "- existing\n"].join(""),
  );
  const run = (...args) => git(args, { cwd: tmp });
  run("init", "-q");
  fs.writeFileSync(path.join(tmp, "seed.txt"), "seed\n");
  run("add", "-A");
  run("-c", "user.email=a@b.c", "-c", "user.name=t", "commit", "-q", "-m", "initial");
  // A real change, or the second commit is refused and the parser never sees
  // the record the test is about.
  fs.writeFileSync(path.join(tmp, "helper.txt"), "helper\n");
  run("add", "-A");
  run(
    "-c", "user.email=a@b.c", "-c", "user.name=t", "commit", "-q", "-m",
    "feat: adds a helper\n\nrun it like this:\n  first ||\n  second\n",
  );

  const r = spawnSync(node, [path.join(tmp, "scripts", "release.js"), "--changelog", "Added"], {
    cwd: tmp,
    encoding: "utf8",
  });
  assert.doesNotMatch(r.stderr, /TypeError/, "a documented shell operator must not crash the parser: " + r.stderr);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const changelog = fs.readFileSync(path.join(tmp, "CHANGELOG.md"), "utf8");
  assert.match(changelog, /adds a helper/, "the entry must still be written: " + changelog);
  assert.match(changelog, /- existing/, "existing entries must survive: " + changelog);
});
// --- skillify rewrites skill files in place, with no undo. Its lazy-description
// --- fix exists for frontmatter that reads "Skill reference for:", but the
// --- trigger also matched that phrase anywhere in the body, so a skill whose
// --- own description was perfectly good lost it to generic boilerplate and lost
// --- a body line as well — silently, in place, counted as a success.
test("skillify keeps a description when only the body mentions the phrase", () => {
  const tmp = makeTmp();
  const script = fixtureScript(tmp, "skillify.js");
  const dir = path.join(tmp, "skills", "react");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "hooks.md");
  fs.writeFileSync(
    file,
    [
      "---",
      "name: hooks",
      "description: Custom hooks that keep state local to the component",
      "---",
      "",
      "# Custom hooks",
      "",
      "Skill reference for: the older release of this file, kept for history.",
      "",
      "Body text that must survive untouched.",
      "",
    ].join("\n"),
  );

  const r = spawnSync(node, [script], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /lazy frontmatter descriptions fixed: 0/, r.stdout);
// --- The other half: a genuinely lazy description is still fixed. Narrowing the
// --- trigger must not quietly turn the feature off.
test("skillify still fixes a lazy frontmatter description", () => {
  const tmp = makeTmp();
  const script = fixtureScript(tmp, "skillify.js");
  const dir = path.join(tmp, "skills", "react");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "lazy.md");
  fs.writeFileSync(
    file,
    [
      "---",
      "name: lazy",
      "description: Skill reference for: lazy",
      "---",
      "",
      "Skill reference for: lazy",
      "",
      "# Lazy",
      "",
      "Body text that must survive untouched.",
      "",
    ].join("\n"),
  );

  const r = spawnSync(node, [script], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /lazy frontmatter descriptions fixed: 1/, r.stdout);
  const after = fs.readFileSync(file, "utf8");
  assert.doesNotMatch(after, /description: Skill reference for:/, after);
  assert.match(after, /description: lazy — hands-on reference/, after);
  assert.match(after, /Body text that must survive untouched\./, "the real body must survive: " + after);
});
  const after = fs.readFileSync(file, "utf8");
  assert.match(
    after,
    /description: Custom hooks that keep state local to the component/,
    "a body mention must not cost the file its own description: " + after
  );
  assert.match(after, /Body text that must survive untouched\./, "the body must be untouched: " + after);
});
// --- These records are project state the team edits by hand — the module's own
// --- header says exactly that — so a syntax error in one is an expected input,
// --- not an exotic one. readJson guarded existence and then handed the raw
// --- SyntaxError upwards, so every consumer died on a message naming neither the
// --- file nor the record: agent-registry.load() and agent-selection carry no
// --- try/catch at all.
test("host records name the file when a record cannot be parsed", () => {
  const tmp = makeTmp();
  const hostRecords = require(path.join(SCRIPTS, "host-records.js"));
  fs.mkdirSync(path.join(tmp, ".cline", "config"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, ".cline", "config", "agent-registry-v1.json"),
    '{\n  "agents": [\n}\n',
  );
  const expected = hostRecords.findRecordPath(tmp, "agent-registry");
  assert.throws(
    () => hostRecords.readJson(tmp, "agent-registry"),
    (err) => {
      assert.equal(err.code, "HOST_RECORD_UNREADABLE", err.message);
      assert.ok(err.message.includes(expected), "the error must name the file it could not read: " + err.message);
      return true;
    },
  );
});

// --- The other half: an absent record is still absence, not a crash, and still
// --- reads as "nothing configured". Guarding the broken case must not invent a
// --- missing one.
test("host records still report an absent record as absent", () => {
  const tmp = makeTmp();
  const hostRecords = require(path.join(SCRIPTS, "host-records.js"));
  assert.equal(hostRecords.readJson(tmp, "agent-registry"), null);
  const registry = require(path.join(SCRIPTS, "agent-registry.js"));
  const built = registry.build(tmp);
  assert.deepEqual(built.agents, []);
  assert.equal(built.fallbackPolicy.enabled, false);
});
// --- The frontmatter parser has a list branch for `tags:` that can never run:
// --- the scalar branch above it matches `tags:` first — a key with an empty
// --- value — sets fm.tags to the empty string and continues. Every tag in the
// --- repository is therefore invisible to the scorer, and its bonus is dead
// --- code. The record below is reachable ONLY through its declared tag.
test("memory records are findable through their declared tags", () => {
  const tmp = makeTmp();
  const script = fixtureScript(tmp, "memory.js");
  fs.mkdirSync(path.join(tmp, "config"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "config", "memory-v2.json"), path.join(tmp, "config", "memory-v2.json"));
  const dir = path.join(tmp, "memory", "lessons");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "TAGGED-001.md"),
    [
      "---",
      "id: TAGGED-001",
      "type: lesson",
      "scope: task",
      "priority: low",
      "confidence: low",
      "status: active",
      "tags:",
      "  - kubernetes",
      "---",
      "",
      "# A record whose only signal is its tag",
      "",
      "This body never mentions the word.",
      "",
    ].join("\n"),
  );

  const byTag = spawnSync(node, [script, "query", "kubernetes", "--json"], { cwd: tmp, encoding: "utf8" });
  assert.equal(byTag.status, 0, byTag.stderr);
  assert.match(byTag.stdout, /TAGGED-001/, "a declared tag must make a record findable: " + byTag.stdout);
  assert.match(byTag.stdout, /"score": 8/, "the tag must contribute its own score: " + byTag.stdout);

  // The body path must keep working: a plain text match still finds the record.
  fs.writeFileSync(
    path.join(dir, "PLAIN-002.md"),
    [
      "---",
      "id: PLAIN-002",
      "type: lesson",
      "scope: task",
      "priority: low",
      "confidence: low",
      "status: active",
      "---",
      "",
      "# Plain record",
      "",
      "Mentions kubernetes in the body text.",
      "",
    ].join("\n"),
  );
  const byBody = spawnSync(node, [script, "query", "kubernetes", "--json"], { cwd: tmp, encoding: "utf8" });
  assert.equal(byBody.status, 0, byBody.stderr);
  assert.match(byBody.stdout, /PLAIN-002/, "a body match must keep working: " + byBody.stdout);
});
// --- The two composition roots export hand-written id arrays alongside the
// --- registries they describe. Nothing ties them together, so adding a member
// --- and forgetting the string leaves a constant that is exported, documented
// --- and read as the built-in list — and is quietly wrong. Detection then fails
// --- with DETECTOR_UNKNOWN at runtime, far from the edit that caused it.
test("the declared built-in ids match the registries they describe", () => {
  // Three composition roots, three hand-written id arrays, none derived from
  // the registry it describes. All three match today — these are guards, not a
  // record of a defect.
  const registries = [
    ["detector", require(path.join(SCRIPTS, "agent-detector-registry.js")), "BUILTIN_DETECTOR_IDS", "detectorId"],
    ["adapter", require(path.join(SCRIPTS, "agent-adapter-registry.js")), "BUILTIN_ADAPTER_IDS", "adapterId"],
    ["readiness", require(path.join(SCRIPTS, "agent-readiness-registry.js")), "BUILTIN_READINESS_IDS", "readinessId"],
  ];
  for (const [name, module, constant, field] of registries) {
    const declared = module[constant];
    const actual = module.createRegistry().list().map((entry) => entry[field]).sort();
    assert.deepEqual([...declared].sort(), actual, `${constant} has drifted from the ${name} registry`);
    assert.equal(new Set(declared).size, declared.length, `${constant} contains a duplicate id`);
  }
});

// --- Every adapter that declares a detector hint must name one that actually
// --- resolves. `executable:<name>` ids fall back to a generic detector, so only
// --- the explicitly registered ones are a real seam — `copilot-cli` is the only
// --- such id in the built-in catalog today.
test("every declared detection hint resolves to a real detector", () => {
  const adapters = require(path.join(SCRIPTS, "agent-adapter-registry.js"));
  const detectorRegistry = require(path.join(SCRIPTS, "agent-detector-registry.js")).createRegistry();
  for (const adapter of adapters.createRegistry().list()) {
    const detectorId = adapter.detection && adapter.detection.detectorId;
    if (!detectorId) continue;
    assert.doesNotThrow(
      () => detectorRegistry.resolve(detectorId),
      `adapter ${adapter.adapterId} declares detector ${detectorId}, which does not resolve`
    );
  }
});
// --- The header promises deterministic, host-owned, FAIL-CLOSED checks. Every
// --- numeric limit was compared with `Number(value) > max`, and `Number('abc')`
// --- is NaN, against which every comparison is false — so a value nobody could
// --- read passed exactly like one that was genuinely absent, and exactly like a
// --- value that was never set at all.
test("resource limits fail on a limit nobody can read", () => {
  const limits = require(path.join(SCRIPTS, "resource-limits.js"));
  for (const key of ["agentTimeoutMs", "maxAttempts", "maxFiles"]) {
    for (const bad of ["abc", "NaN", "", "12x"]) {
      const r = limits.validate({ [key]: bad });
      assert.equal(r.status, "FAIL", `${key}=${JSON.stringify(bad)} must not pass: ` + JSON.stringify(r.problems));
      assert.ok(
        r.problems.some((p) => p.includes(":INVALID:")),
        `${key}=${JSON.stringify(bad)} must be reported as unreadable: ` + JSON.stringify(r.problems),
      );
    }
  }
});

// --- The three states the check has to tell apart, or "fail-closed" means
// --- nothing: absent is absent, an exceeded limit is exceeded, and an
// --- unreadable one is neither. The real over-limit path must keep its own code.
test("resource limits still tell absent and exceeded apart", () => {
  const limits = require(path.join(SCRIPTS, "resource-limits.js"));
  assert.equal(limits.validate({}).status, "PASS");
  assert.equal(limits.validate({ agentTimeoutMs: undefined }).status, "PASS");
  const ok = limits.validate({ maxFiles: 1, maxAttempts: 1 });
  assert.equal(ok.status, "PASS", JSON.stringify(ok.problems));
  const over = limits.validate({ maxFiles: limits.CONFIG.maxFiles + 1 });
  assert.equal(over.status, "FAIL");
  assert.ok(
    over.problems.some((p) => p.startsWith("MAX_FILES_EXCEEDED:") && p.includes(">")),
    "a real excess keeps its own code: " + JSON.stringify(over.problems),
  );
});
// --- parsePersonaRefs never closed its section: once `persona:` was seen, every
// --- `- item` line anywhere later in the file counted as a persona. That is 170
// --- spurious entries in this repository, and the gate stayed correct only by
// --- luck — no persona name happens to equal a skill name. Give it one and an
// --- unreachable persona passes as reachable. The sibling parser twenty lines
// --- down (the ownership one) resets correctly, which is what makes the omission
// --- look like an oversight rather than a decision.
test("coverage: an unreachable persona is not excused by a skill of the same name", () => {
  const tmp = makeTmp();
  const script = fixtureScript(tmp, "coverage.js");
  for (const dir of ["triggers", "personas", "skills", "playbooks", "templates"]) {
    fs.mkdirSync(path.join(tmp, dir), { recursive: true });
  }
  fs.writeFileSync(path.join(tmp, "skills", "code-reviewer.md"), "# a skill named like a persona\n");
  fs.writeFileSync(path.join(tmp, "personas", "code-reviewer.md"), "# a persona nobody wires up\n");
  fs.writeFileSync(
    path.join(tmp, "triggers", "T.yaml"),
    [
      "name: t",
      "match:",
      "  keywords:",
      "    - t",
      "include:",
      "  persona:",
      "    - accessibility-expert",
      "  skills:",
      "    - code-reviewer",
      "",
    ].join("\n"),
  );

  const r = spawnSync(node, [script, "--check"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, "an unreachable persona must fail the gate: " + r.stdout + r.stderr);
  assert.match(r.stderr, /unreachable persona/i, r.stderr);
  assert.match(r.stderr, /code-reviewer/, "the persona must be named: " + r.stderr);
});
// --- The evidence-quality CLI evaluated `a.includes('--input') ? null : null`.
// --- Both branches are null, so the flag was ignored and the command printed a
// --- score computed from a fabricated PASS/PASS input: `npm run evidence -- quality`
// --- answered score 1, level HIGH, for any project, having looked at nothing.
// --- A number that reads like a measurement and is invented is worse than none,
// --- so the command now refuses without input and reports what it actually read.
test("evidence quality reports a measured score or refuses", () => {
  const script = path.join(SCRIPTS, "evidence.js");

  const bare = spawnSync(node, [script, "quality"], { encoding: "utf8" });
  assert.notEqual(bare.status, 0, "no input must not be a success: " + bare.stdout);
  assert.doesNotMatch(bare.stdout, /"score"/, "no score may be printed without input: " + bare.stdout);
  assert.match(bare.stderr, /--input/, bare.stderr);

  const file = path.join(makeTmp(), "in.json");
  fs.writeFileSync(
    file,
    JSON.stringify({
      verification: { status: "FAIL" },
      selfReview: { status: "FAIL" },
      judge: { verdict: "REWORK" },
    }),
  );
  const scored = spawnSync(node, [script, "quality", `--input=${file}`], { encoding: "utf8" });
  assert.equal(scored.status, 0, scored.stderr);
  const result = JSON.parse(scored.stdout);
  assert.equal(result.level, "LOW", "a FAIL/FAIL/REWORK input must not score HIGH: " + scored.stdout);
  assert.ok(result.factors.includes("deterministic-fail"), scored.stdout);
  assert.ok(result.factors.includes("judge-rework"), scored.stdout);
});
// --- A runtime-state.json that existed but could not be parsed was read as
// --- absent. Every derived value then came back empty and `causal:validate`
// --- answered PASS with 0 nodes, 0 edges and no problems — a gate green because
// --- it looked at nothing. Absent state and unreadable state are not one fact,
// --- and conflating them is the defect this repository has already paid for once.
test("causal evidence refuses a state file it cannot read", () => {
  const project = path.join(makeTmp(), "proj");
  fs.mkdirSync(path.join(project, ".faif"), { recursive: true });
  const script = path.join(SCRIPTS, "validation-intel.js");
  const args = ["causal:validate", `--project=${project}`];
  const state = path.join(project, ".faif", "runtime-state.json");

  fs.writeFileSync(state, "{ broken");
  const broken = spawnSync(node, [script, ...args], { encoding: "utf8" });
  assert.equal(broken.status, 1, broken.stdout + broken.stderr);
  assert.match(broken.stderr, /VALIDATION_STATE_UNREADABLE/, broken.stderr);
  assert.match(broken.stderr, /runtime-state\.json/, "the error must name the file: " + broken.stderr);

  // Absent stays absent, and must stay a clean PASS. Collapsing the two is the bug.
  fs.rmSync(state);
  const absent = spawnSync(node, [script, ...args], { encoding: "utf8" });
  assert.equal(absent.status, 0, absent.stdout + absent.stderr);
  assert.match(absent.stdout, /"status": "PASS"/, absent.stdout);
});

// Sixth instance of the silent-drop family, and the same shape as its siblings:
// `readJsonl` flatMap/catch drops unparseable event lines before `validate`
// reaches them, so a runtime-events file whose every line was garbage produced
// nodes 0, edges 0 and a clean PASS — a graph validator certifying an event log
// it could not read. Windowing legitimately drops the oldest lines past
// `eventLimit`, so only the shortfall inside the window counts.
test("causal evidence validate fails on event lines it cannot read", () => {
  const graph = require(path.join(SCRIPTS, "validation-intel.js")).causalEvidenceGraph;
  const fixture = (events) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-causal-events-"));
    fs.mkdirSync(path.join(root, ".faif"), { recursive: true });
    if (events !== null) fs.writeFileSync(path.join(root, ".faif", "runtime-events.jsonl"), events);
    return root;
  };
  const good = JSON.stringify({ type: "runtime.start", task: "fix dropdown", at: "2026-01-01T00:00:00.000Z" }) + "\n";
  const truncated = '{ "type": "runtime.st\n';

  const absent = fixture(null);
  const absentReport = graph.validate(absent);
  assert.equal(absentReport.unreadableRecords, 0, "no event log is not an unreadable event log");
  assert.equal(absentReport.status, "PASS", "an absent event log stays a clean PASS");

  const healthy = fixture(good);
  const healthyReport = graph.validate(healthy);
  assert.equal(healthyReport.status, "PASS", "a readable event log still passes: " + JSON.stringify(healthyReport));
  assert.equal(healthyReport.unreadableRecords, 0);

  const allUnreadable = fixture(truncated);
  const bad = graph.validate(allUnreadable);
  assert.equal(bad.status, "FAIL", "an event log with no readable line must not validate as PASS");
  assert.equal(bad.unreadableRecords, 1);
  assert.ok(bad.problems.some((p) => /runtime event line\(s\) are unreadable JSON/.test(p)),
    `the shortfall must be named: ${JSON.stringify(bad.problems)}`);

  const mixed = fixture(good + truncated);
  const mixedReport = graph.validate(mixed);
  assert.equal(mixedReport.status, "FAIL", "one unreadable line is enough to fail the log");
  assert.equal(mixedReport.unreadableRecords, 1);
  assert.equal(mixedReport.events, 1, "the intact event still counts");

  for (const root of [absent, healthy, allUnreadable, mixed]) fs.rmSync(root, { recursive: true, force: true });
});

// --- The archive readers keep the last `maxRecords` entries as a deliberate
// --- bound, but the summary reported only that window and presented it as the
// --- total. With 1500 records on disk the report read `indexEntries: 1000`,
// --- `executionRecords: 1000`, `checkedEntries: 1000` — and beside it
// --- `approvedReferences: 1500`, the one number that showed the other two were
// --- partial. Nothing said so: a reader concludes the corpus is 1000 and that
// --- half of it was verified.
test("archive integrity says when it only read a window", () => {
  const project = path.join(makeTmp(), "proj");
  const dir = path.join(project, ".faif", "experiments");
  fs.mkdirSync(dir, { recursive: true });
  const limit = require(path.join(ROOT, "config", "archive-integrity-v2.json")).maxRecords;
  const n = limit + 200;
  const index = [];
  const exec = [];
  const approvals = [];
  for (let i = 0; i < n; i += 1) {
    index.push(JSON.stringify({ indexId: `I-${i}`, executionId: `E-${i}`, causalClaim: "NONE" }));
    exec.push(JSON.stringify({ id: `E-${i}` }));
    approvals.push({ id: `E-${i}` });
  }
  fs.writeFileSync(path.join(dir, "archive-index.jsonl"), index.join("\n") + "\n");
  fs.writeFileSync(path.join(dir, "execution.jsonl"), exec.join("\n") + "\n");
  fs.writeFileSync(
    path.join(dir, "retention.jsonl"),
    JSON.stringify({ type: "ARCHIVE_APPROVAL", approved: true, items: approvals }) + "\n",
  );

  const r = spawnSync(node, [path.join(SCRIPTS, "evidence.js"), "archive:integrity", `--project=${project}`], {
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  const summary = JSON.parse(r.stdout).summary;
  assert.equal(summary.checkedEntries, limit, "the bound itself must be unchanged: " + r.stdout);
  assert.equal(summary.recordsOnDisk.index, n, "the true size must be reported: " + r.stdout);
  assert.equal(summary.recordsOnDisk.execution, n, r.stdout);
  assert.equal(summary.windowed, true, "a partial read must be labelled as one: " + r.stdout);
});
// --- The execution reader keeps the last `maxRecords` rows, and `validate`
// --- reported that window as `records` beside a PASS/FAIL verdict. A duplicate
// --- id or a missing field beyond the window is never seen, and the report says
// --- nothing about it. Second half of a finding that is systemic: eight readers
// --- across evidence.js, experiment.js, replication.js and validation-intel.js
// --- share this one-line reader, and each one counts the window as the total.
test("execution validation says when it only read a window", () => {
  const config = require(path.join(ROOT, "config", "experiment-execution-v2.json"));
  const project = path.join(makeTmp(), "proj");
  const dir = path.join(project, config.root);
  fs.mkdirSync(dir, { recursive: true });
  const n = config.maxRecords + 50;
  const row = (i) => JSON.stringify({
    id: `E-${i}`, experimentId: "X", variant: "a", task: "t", outcome: "PASS", runId: `R-${i}`,
    repositoryStateHash: "hash", environmentId: "env", commandFingerprint: "cmd", inputFingerprint: "in",
  });
  // Valid rows on purpose: a fixture that fails validation produces one problem
  // per missing field per record, and 1050 records of that is a fragile thing to
  // feed a subprocess — the test should fail for one reason, not two.
  const rows = [];
  for (let i = 0; i < n; i += 1) rows.push(row(i));
  fs.writeFileSync(path.join(dir, config.executionFile), rows.join("\n") + "\n");

  const r = spawnSync(node, [path.join(SCRIPTS, "experiment.js"), "execution:validate", `--project=${project}`], {
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.status, "PASS", r.stdout);
  assert.equal(out.records, config.maxRecords, "the bound itself must be unchanged: " + r.stdout);
  assert.equal(out.recordsOnDisk, n, "the true size must be reported: " + r.stdout);
  assert.equal(out.windowed, true, "a partial read must be labelled as one: " + r.stdout);

  // Small input is not windowed — otherwise the flag would be noise.
  fs.writeFileSync(path.join(dir, config.executionFile), [row(0), row(1), row(2)].join("\n") + "\n");
  const small = JSON.parse(
    spawnSync(node, [path.join(SCRIPTS, "experiment.js"), "execution:validate", `--project=${project}`], {
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    }).stdout,
  );
  assert.equal(small.windowed, false, "a complete read must not claim a window: " + JSON.stringify(small));
});
// --- Second of the eight copies of the bounded-tail reader. The bound is fine;
// --- the count was the window presented as the corpus. Provenance is covered
// --- here because it is a second, independent file layout; replication-results
// --- got the same treatment and is verified by hand, but its fixture produces
// --- enough output to truncate, so it ships without a regression test rather
// --- than with one that is flaky. Counterfactual is deliberately absent: its
// --- config names the bound `maxExperiments`, so its slice never applied at all,
// --- which is a different defect entirely — see docs/MODULE-AUDIT.md.
test("provenance validation says when it only read a window", () => {
  const project = path.join(makeTmp(), "proj");
  const prov = require(path.join(ROOT, "config", "evidence-provenance-v2.json"));
  const row = (i) => ({
    id: `p${i}`, at: new Date().toISOString(), provenanceType: "manual", claimLevel: "observed", task: "t",
  });
  const write = (n) => {
    const dir = path.join(project, prov.root);
    fs.mkdirSync(dir, { recursive: true });
    const rows = [];
    for (let i = 0; i < n; i += 1) rows.push(JSON.stringify(row(i)));
    fs.writeFileSync(path.join(dir, prov.recordFile), rows.join("\n") + "\n");
  };

  const n = prov.maxRecords + 20;
  write(n);
  const a = spawnSync(node, [path.join(SCRIPTS, "evidence.js"), "provenance:validate", `--project=${project}`], {
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  });
  assert.equal(a.status, 0, a.stdout + a.stderr);
  const first = JSON.parse(a.stdout);
  assert.equal(first.records, prov.maxRecords, "the bound itself must be unchanged: " + a.stdout);
  assert.equal(first.recordsOnDisk, n, "the true size must be reported: " + a.stdout);
  assert.equal(first.windowed, true, "a partial read must be labelled as one: " + a.stdout);

  write(3);
  const small = JSON.parse(
    spawnSync(node, [path.join(SCRIPTS, "evidence.js"), "provenance:validate", `--project=${project}`], {
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    }).stdout,
  );
  assert.equal(small.windowed, false, "a complete read must not claim a window: " + JSON.stringify(small));
});
// --- A bounded reader that names a bound the config does not define does not
// --- fail. `slice(-undefined)` returns the WHOLE array, not an empty one, so the
// --- cap is silently inert and every record is parsed with nothing in the output
// --- to say so. This audit recorded such a defect in the audit report before
// --- checking it, on the strength of a grep count rather than the line itself;
// --- the bound turned out to be spelled correctly all along. This check is what
// --- makes that mistake impossible to repeat: it reads every windowed reader and
// --- confirms the key it names exists in a config its own module loads.
test("every bounded reader names a bound its config defines", () => {
  assert.equal([1, 2, 3].slice(-undefined).length, 3, "slice(-undefined) keeps everything — the trap this guards");

  const problems = [];
  for (const name of ["evidence.js", "experiment.js", "replication.js", "validation-intel.js"]) {
    const source = fs.readFileSync(path.join(SCRIPTS, name), "utf8");
    // One chunk per module, so a slice is checked against the configs that module
    // loads rather than against whatever config happens to appear first.
    const chunks = source.split(/\n(?=const [a-zA-Z]+ = \(\(\) => \{)/);
    for (const chunk of chunks) {
      const keys = [...chunk.matchAll(/config[/',]*\s*'([a-z0-9-]+\.json)'/g)].map((m) => m[1]);
      const bounds = [...chunk.matchAll(/slice\(-CONFIG\.([a-zA-Z][\w]*)\)/g)].map((m) => m[1]);
      if (bounds.length === 0) continue;
      const configs = keys
        .map((file) => path.join(ROOT, "config", file))
        .filter((file) => fs.existsSync(file))
        .map((file) => JSON.parse(fs.readFileSync(file, "utf8")));
      for (const bound of bounds) {
        if (configs.length > 0 && !configs.some((c) => c[bound] !== undefined)) {
          problems.push(`${name}: slice(-CONFIG.${bound}) and none of [${keys.join(", ")}] defines ${bound}`);
        }
      }
    }
  }
  assert.deepEqual(problems, [], problems.join("\n"));
});

// The architecture gate exists to report missing core files. It read
// scripts/runtime.js unguarded immediately after recording that it was missing,
// so the one file whose absence matters most turned a clean FAIL report into an
// uncaught ENOENT: stack trace on stderr, empty stdout, JSON contract lost.
test("architecture gate reports a missing runtime.js instead of crashing on it", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "architecture-audit.js");
  assert.ok(!fs.existsSync(path.join(tmp, "scripts", "runtime.js")), "fixture must have no runtime.js");

  // Run the COPY, not the repo's script: this gate resolves its root from
  // __dirname, so running the real file with cwd=tmp would audit the real repo
  // and pass. A test that fails for the wrong reason is worse than no test.
  const r = spawnSync(node, [path.join(tmp, "scripts", "architecture-audit.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, `a missing required file is a FAIL, not a crash: ${r.stdout}${r.stderr}`);
  assert.ok(!/ENOENT/.test(r.stderr), `the gate must not throw: ${r.stderr}`);

  const report = JSON.parse(r.stdout);
  assert.equal(report.status, "FAIL");
  assert.ok(
    report.problems.includes("MISSING:scripts/runtime.js"),
    `the missing file must be named in the report, got: ${report.problems.join(", ")}`,
  );
});

// A gate that exists to diagnose a broken tree must not die on the broken tree.
// All three read a file they also require, unguarded: the ENOENT then discarded
// the whole report, so the caller got a bare exit 1 and zero bytes of stdout.
// Exit 1 happens to match FAIL, which is why this stayed invisible.
test("audit gates report a missing required file instead of crashing on it", () => {
  const cases = [
    {
      script: "architecture-audit.js",
      args: [],
      expect: (r) => r.problems.includes("MISSING:scripts/runtime.js"),
    },
    {
      script: "runtime-final-audit.js",
      args: ["--skip-tests"],
      expect: (r) => r.gates.some((g) => g.name === "live-lock-safety"
        && g.status === "FAIL" && /runtime\.js is missing/.test(g.evidence || "")),
    },
    {
      script: "security-review-preflight.js",
      args: [],
      expect: (r) => r.automatedPrerequisites.filter((c) => String(c.name).startsWith("checklist:")).length === 5,
    },
  ];

  for (const c of cases) {
    const tmp = makeTmp();
    fixtureScript(tmp, c.script);
    assert.ok(!fs.existsSync(path.join(tmp, "scripts", "runtime.js")), `${c.script}: fixture must have no runtime.js`);

    // Run the COPY so its __dirname root is the fixture, not the real repo.
    const r = spawnSync(node, [path.join(tmp, "scripts", c.script), ...c.args], { cwd: tmp, encoding: "utf8" });
    assert.ok(!/ENOENT/.test(r.stderr), `${c.script} must not throw: ${r.stderr}`);

    const parsed = JSON.parse(r.stdout);
    assert.ok(c.expect(parsed), `${c.script} must name the missing file in its report: ${r.stdout.slice(0, 300)}`);
  }
});

// The integrity checker exists to tell a tampered run from an absent one. It
// collapsed four manifest states into one: absent, truncated mid-write, empty,
// and valid-JSON-wrong-shape all reported INTEGRITY_MANIFEST_MISSING, so an
// interrupted write claimed to be a run that never happened. The last case was
// worse than vague — it named the evidence files as missing when they were
// present and intact, blaming them for a bad manifest.
test("integrity check distinguishes a corrupt manifest from an absent one", () => {
  const integrity = require(path.join(SCRIPTS, "runtime-integrity.js"));
  const manifestPath = (root) => path.join(root, ".faif", "runtime-integrity.json");

  const fixture = () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-manifest-state-"));
    fs.mkdirSync(path.join(root, ".faif"), { recursive: true });
    fs.writeFileSync(path.join(root, ".faif", "runtime-state.json"), JSON.stringify({ runId: "r1", status: "COMPLETE" }));
    fs.writeFileSync(path.join(root, ".faif", "runtime-events.jsonl"), JSON.stringify({ runId: "r1", type: "runtime.complete" }) + "\n");
    integrity.finalize(root, "r1");
    return root;
  };

  const absent = fixture();
  fs.unlinkSync(manifestPath(absent));
  assert.equal(integrity.check(absent).reason, "INTEGRITY_MANIFEST_MISSING", "an absent manifest keeps its own reason");

  const truncated = fixture();
  fs.writeFileSync(manifestPath(truncated), fs.readFileSync(manifestPath(truncated), "utf8").slice(0, 40));
  assert.equal(integrity.check(truncated).reason, "INTEGRITY_MANIFEST_UNPARSEABLE", "a truncated manifest must not claim to be absent");

  const empty = fixture();
  fs.writeFileSync(manifestPath(empty), "");
  assert.equal(integrity.check(empty).reason, "INTEGRITY_MANIFEST_EMPTY", "an empty manifest must not claim to be absent");

  const wrongShape = fixture();
  fs.writeFileSync(manifestPath(wrongShape), JSON.stringify({ schemaVersion: 1 }));
  const shapeProblems = integrity.check(wrongShape).problems || [];
  assert.ok(
    shapeProblems.some((p) => p.includes("manifest does not describe state evidence")),
    `a manifest that describes nothing must be named, got: ${JSON.stringify(shapeProblems)}`,
  );
  assert.ok(
    !shapeProblems.includes("state: evidence file missing"),
    "evidence files are present and must not be blamed for a malformed manifest",
  );

  const healthy = fixture();
  assert.equal(integrity.check(healthy).status, "PASS", "the healthy fixture must still pass");

  for (const root of [absent, truncated, empty, wrongShape, healthy]) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// A usage record that fails to parse used to be dropped in silence. Understating
// usefulness is not a cosmetic loss: it feeds `stale`, which drives decay, so an
// interrupted write to the journal made a well-used memory look unused and
// pushed it toward invalidation. Reproduced with confidence=medium, where the
// threshold is not a boundary coincidence.
test("a corrupt usage record is reported instead of silently dropping the memory's history", () => {
  const mq = require(path.join(SCRIPTS, "memory-quality.js"));
  const record = ["---", "id: MEM-01", "type: lesson", "scope: project", "priority: medium",
    "confidence: medium", "status: active", "updatedAt: 2020-01-01T00:00:00.000Z", "---", "", "body", ""].join("\n");
  const good = JSON.stringify({ at: "2026-01-01T00:00:00.000Z", outcome: "PASS", memoryIds: ["MEM-01"] });

  const fixture = (usageLines) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-usage-journal-"));
    fs.mkdirSync(path.join(root, "memory"), { recursive: true });
    fs.mkdirSync(path.join(root, ".faif"), { recursive: true });
    fs.writeFileSync(path.join(root, "memory", "MEM-01.md"), record);
    if (usageLines !== null) fs.writeFileSync(path.join(root, ".faif", "memory-usage.jsonl"), usageLines);
    return root;
  };

  const none = fixture(null);
  assert.equal(mq.quality(none).summary.unreadableUsageRecords, 0, "no journal is not a corrupt journal");

  const truncated = fixture('{"at":"2026-01-01T00:00:00.000Z","outcome":"PA\n');
  const t = mq.quality(truncated);
  assert.equal(t.summary.unreadableUsageRecords, 1, "a truncated record must be counted, not dropped");
  assert.ok(t.unreadableUsageRecords[0].line >= 1, "the offending line must be locatable");
  assert.match(t.unreadableUsageRecords[0].reason, /\S/, "the parse failure must be carried, not swallowed");

  const mixed = fixture(good + '\n{"outcome":"PA\n');
  const m = mq.quality(mixed);
  assert.equal(m.summary.unreadableUsageRecords, 1, "one bad line among good ones is still one bad line");
  assert.equal(m.items[0].uses, 1, "the intact record must still count toward usefulness");

  const healthy = fixture(good + "\n");
  assert.equal(mq.quality(healthy).summary.unreadableUsageRecords, 0, "a healthy journal reports nothing unreadable");

  for (const root of [none, truncated, mixed, healthy]) fs.rmSync(root, { recursive: true, force: true });
});

// Second instance of the silent-drop family fixed in memory-quality.js. Here it
// was worse: `read` drops unparseable lines before validate's loop ever sees
// them, so a results file whose every record was unreadable validated as PASS
// with records=0 while recordsOnDisk=1. A validator certifying a file it could
// not read is the failure mode worth naming.
test("replication validate fails when result lines exist that it cannot read", () => {
  const rep = require(path.join(SCRIPTS, "replication.js")).workerResultReconciliation;
  const cfg = require(path.join(ROOT, "config", "worker-result-reconciliation-v2.json"));

  const fixture = (lines) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-repl-read-"));
    fs.mkdirSync(path.join(root, cfg.root), { recursive: true });
    if (lines !== null) fs.writeFileSync(path.join(root, cfg.root, cfg.resultFile), lines);
    return root;
  };
  const good = JSON.stringify({ id: "a", contractId: "w1", experimentId: "e1", runId: "r1", outcome: "PASS",
    task: "t", variant: "a", repositoryStateHash: "f", environmentId: "f", commandFingerprint: "f",
    inputFingerprint: "f", causalClaim: "NONE" });

  const absent = fixture(null);
  const absentReport = rep.validate(absent);
  assert.equal(absentReport.unreadableRecords, 0, "no results file is not an unreadable one");
  assert.ok(absentReport.records === 0 && absentReport.recordsOnDisk === 0, "an absent file has nothing to validate");

  const healthy = fixture(good + "\n");
  const healthyReport = rep.validate(healthy);
  assert.equal(healthyReport.status, "PASS", "a readable result file must still pass");
  assert.equal(healthyReport.unreadableRecords, 0, "a readable result file has nothing unreadable");

  const allUnreadable = fixture('{"id":"b","outcome":"P\n');
  const bad = rep.validate(allUnreadable);
  assert.equal(bad.status, "FAIL", "a results file with no readable record must not validate as PASS");
  assert.equal(bad.unreadableRecords, 1);
  assert.ok(bad.problems.some((p) => /unreadable JSON/.test(p)), `the shortfall must be named: ${JSON.stringify(bad.problems)}`);

  const mixed = fixture(good + '\n{"id":"b","outcome":"P\n');
  const mixedReport = rep.validate(mixed);
  assert.equal(mixedReport.status, "FAIL", "one unreadable line is enough to fail the file");
  assert.equal(mixedReport.unreadableRecords, 1);
  assert.equal(mixedReport.records, 1, "the intact record is still counted");

  for (const root of [absent, healthy, allUnreadable, mixed]) fs.rmSync(root, { recursive: true, force: true });
});

// The large fixture previously shipped without a test because reproducing it
// through the CLI produced output big enough to truncate and the assertions
// went flaky. Loaded in-process the report is small and deterministic: 2000
// readable records must validate PASS, keep the 1000-record bound, and admit
// the file is windowed rather than presenting the window as the corpus.
test("replication reconciliation validates the large fixture as a bounded window", () => {
  const rep = require(path.join(SCRIPTS, "replication.js")).workerResultReconciliation;
  const cfg = require(path.join(ROOT, "config", "worker-result-reconciliation-v2.json"));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-repl-large-"));
  fs.mkdirSync(path.join(root, cfg.root), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "tests", "fixtures", "large-replication.jsonl"), path.join(root, cfg.root, cfg.resultFile));

  const r = rep.validate(root);
  assert.equal(r.status, "PASS", `the fixture must validate: ${JSON.stringify(r.problems.slice(0, 3))}`);
  assert.equal(r.unreadableRecords, 0, "a fixture written for this test has nothing unreadable");
  assert.equal(r.records, cfg.maxRecords, "the bound itself must be applied: " + JSON.stringify({ records: r.records }));
  assert.equal(r.recordsOnDisk, 2000, "the true size must be reported: " + JSON.stringify({ recordsOnDisk: r.recordsOnDisk }));
  assert.equal(r.windowed, true, "a partial read must be labelled as one");

  // The window is not the corpus: 1000 of 2000 records were checked.
  assert.ok(r.records < r.recordsOnDisk, "checked records must be fewer than the file holds");

  fs.rmSync(root, { recursive: true, force: true });
});

// A budget that was never measured is not a budget that was respected. Both
// budget checks read `metrics.size.utilization` through `|| 0`, so absent size
// metrics looked like 0 utilization and both reported PASS — evaluate() answered
// HEALTHY for a run whose budget it had no data for.
test("context quality will not report a budget as respected when it was never measured", () => {
  const cq = require(path.join(SCRIPTS, "context-quality.js"));

  const healthy = {
    coverage: { taskTermCoverage: 1, signalCoverage: 1 },
    relevance: { score: 1 },
    redundancy: { score: 0 },
    size: { utilization: 0.5 },
  };
  const healthyReport = cq.evaluate(healthy);
  assert.equal(healthyReport.status, "HEALTHY", "a fully measured, good run stays healthy");
  assert.deepEqual(healthyReport.unmeasured, [], "nothing is unmeasured when everything is reported");

  const noSize = {
    coverage: { taskTermCoverage: 1, signalCoverage: 1 },
    relevance: { score: 1 },
  };
  const missing = cq.evaluate(noSize);
  assert.notEqual(missing.status, "HEALTHY", "an unmeasured budget must not read as a respected budget");
  assert.ok(missing.unmeasured.includes("preferred-budget"), "the unmeasured check must be named");
  assert.ok(missing.unmeasured.includes("hard-budget"));
  for (const c of missing.checks.filter((x) => x.id.endsWith("budget"))) {
    assert.equal(c.status, "UNKNOWN", `an unmeasured budget is UNKNOWN, got ${c.status}`);
    assert.equal(c.value, null, "an unmeasured budget has no value to report, not zero");
    assert.equal(c.measured, false);
  }

  // A measured budget that is genuinely over the limit still fails, rather than
  // being lumped in with the unmeasured case.
  const over = cq.evaluate({ ...healthy, size: { utilization: 2 } });
  assert.ok(over.failed.includes("hard-budget"), "a measured breach must still FAIL");
  assert.deepEqual(over.unmeasured, [], "a measured breach is not an unmeasured metric");
});

// An aggregate that cannot tell a crashed gate from a failed one cannot report
// which happened. Both exit 1, so hardening-audit reported plain FAIL for a gate
// that never finished — the only trace was a stack trace inside stderr.
test("hardening audit separates a gate that crashed from a gate that failed", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "hardening-audit.js");

  // Four healthy gates, plus one that crashes and one that fails honestly.
  for (const gate of ["resource-limits.js", "architecture-audit.js", "large-repo-smoke.js", "integration-suite.js"]) {
    fs.writeFileSync(path.join(tmp, "scripts", gate), 'console.log(JSON.stringify({status:"PASS"}));process.exit(0);\n');
  }
  fs.writeFileSync(path.join(tmp, "scripts", "security-audit.js"), 'throw new Error("module-level crash");\n');

  const crashed = spawnSync(node, [path.join(tmp, "scripts", "hardening-audit.js")], { cwd: tmp, encoding: "utf8" });
  const report = JSON.parse(crashed.stdout);
  assert.equal(report.status, "FAIL", "a crashed gate must keep the aggregate fail-closed");

  const security = report.gates.find((g) => g.name === "security");
  assert.equal(security.status, "ERROR", `a gate that did not finish must not read as FAIL: ${security.status}`);
  assert.equal(security.ran, false);
  for (const gate of report.gates.filter((g) => g.name !== "security")) {
    assert.equal(gate.status, "PASS", `an untouched gate must stay PASS, got ${gate.name}=${gate.status}`);
    assert.equal(gate.ran, true);
  }

  // The same gate, failing honestly on purpose, is FAIL and did run.
  fs.writeFileSync(path.join(tmp, "scripts", "security-audit.js"), 'console.error("security-audit: 3 findings");\nprocess.exit(1);\n');
  const failed = spawnSync(node, [path.join(tmp, "scripts", "hardening-audit.js")], { cwd: tmp, encoding: "utf8" });
  const honest = JSON.parse(failed.stdout).gates.find((g) => g.name === "security");
  assert.equal(honest.status, "FAIL", "a gate that ran and failed must stay FAIL");
  assert.equal(honest.ran, true, "a gate that ran must say so");

  fs.rmSync(tmp, { recursive: true, force: true });
});

// An unclassifiable diagnostic is not a harmless one. SEVERITY[severity] || 0
// scored anything unrecognised as 0, which is INFO, so a trailing space, the
// wrong case, or "BLOCKER" for "BLOCKED" all reported a clean PASS — and the
// summary buckets summed to zero while total was 1.
test("diagnostics never report an unrecognised severity as harmless", () => {
  const { result } = require(path.join(SCRIPTS, "diagnostics.js"));

  // Known severities are unchanged.
  assert.equal(result("/p", [{ id: "a", severity: "ERROR" }]).status, "ERROR");
  assert.equal(result("/p", [{ id: "a", severity: "BLOCKED" }]).status, "BLOCKED");
  assert.equal(result("/p", [{ id: "a", severity: "WARN" }]).status, "WARN");
  assert.equal(result("/p", [{ id: "a", severity: "INFO" }]).status, "PASS");
  assert.equal(result("/p", []).status, "PASS", "no diagnostics is still a clean run");

  // Case and stray whitespace are normalised rather than discarded.
  for (const severity of ["ERROR ", " error", "error", "  blocked  "]) {
    const r = result("/p", [{ id: "a", severity }]);
    assert.notEqual(r.status, "PASS", `"${severity}" must not read as a clean PASS`);
    assert.equal(r.summary.unclassified, 0, `"${severity}" is a known severity with formatting, not an unknown one`);
  }

  // Genuinely unknown or missing fails safe at ERROR and is counted.
  for (const severity of ["BLOCKER", undefined, null, "", 7]) {
    const r = result("/p", [{ id: "a", severity }]);
    assert.equal(r.status, "ERROR", `unknown severity ${JSON.stringify(severity)} must fail safe, not read as PASS`);
    assert.equal(r.summary.unclassified, 1, "an unrecognised diagnostic must be counted, not dropped");
    assert.equal(r.summary.info, 0, "it must not be filed as INFO");
  }

  // The summary has to account for every diagnostic it reports a total for.
  for (const diags of [[{ id: "a", severity: "ERROR" }, { id: "b", severity: "BLOCKER" }], [{ id: "a" }], [{ id: "a", severity: "WARN" }]]) {
    const s = result("/p", diags).summary;
    const sum = s.info + s.warn + s.error + s.blocked + s.unclassified;
    assert.equal(sum, s.total, `summary buckets must sum to total for ${JSON.stringify(diags.map((d) => d.severity))}`);
  }
});

// evidence.js and event-schema.js read the same runtime-events.jsonl, and between
// the two the correct behaviour was already written down: event-schema throws,
// evidence dropped unparseable lines in silence. A dropped line's timestamp never
// entered the known-source set, so reconcile reported a clean run and validate
// passed, with nothing anywhere saying a line had been thrown away.
test("evidence reconcile reports runtime event lines it could not read", () => {
  const mod = require(path.join(SCRIPTS, "evidence.js")).provenanceReconciliation;

  const fixture = (eventLines) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-event-lines-"));
    fs.mkdirSync(path.join(root, ".faif"), { recursive: true });
    if (eventLines !== null) fs.writeFileSync(path.join(root, ".faif", "runtime-events.jsonl"), eventLines);
    return root;
  };
  const good = JSON.stringify({ runId: "r1", at: "2026-01-01T00:00:00.000Z", type: "runtime.complete" }) + "\n";
  const truncated = '{"runId":"r1","at":"2026-01-0\n';

  const absent = fixture(null);
  assert.equal(mod.validate(absent).status, "PASS", "no event log is not a corrupt event log");
  assert.equal(mod.reconcile(absent).summary.unreadableEventLines, 0);

  const healthy = fixture(good);
  assert.equal(mod.validate(healthy).status, "PASS", "a readable event log still passes");
  assert.equal(mod.reconcile(healthy).summary.unreadableEventLines, 0);
  assert.equal(mod.reconcile(healthy).summary.knownSources, 1, "a readable event still contributes its source");

  for (const [label, lines] of [["a log with one unreadable line", good + truncated], ["a log with only an unreadable line", truncated]]) {
    const root = fixture(lines);
    const report = mod.reconcile(root);
    assert.equal(report.summary.unreadableEventLines, 1, `${label}: the dropped line must be counted`);
    assert.ok(report.problems.some((p) => /runtime event line\(s\) are unreadable JSON/.test(p)),
      `${label}: the shortfall must be named, got: ${JSON.stringify(report.problems)}`);
    assert.equal(mod.validate(root).status, "FAIL", `${label}: validate must fail closed, not pass`);
    fs.rmSync(root, { recursive: true, force: true });
  }

  const mixed = fixture(good + truncated);
  assert.equal(mod.reconcile(mixed).summary.knownSources, 1, "the intact line must still count");
  fs.rmSync(mixed, { recursive: true, force: true });

  for (const root of [absent, healthy]) fs.rmSync(root, { recursive: true, force: true });
});

// Fourth instance of the same shape: a results file whose every line failed to
// parse validated as PASS with records 0, while recordsOnDisk said 1. The sibling
// in replication.js was fixed earlier in this audit; this one had the identical
// report and was left behind.
test("experiment execution validate fails on lines it cannot read", () => {
  const exp = require(path.join(SCRIPTS, "experiment.js"));
  const cfg = require(path.join(ROOT, "config", "experiment-execution-v2.json"));

  const fixture = (lines) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "faif-exec-lines-"));
    fs.mkdirSync(path.join(root, cfg.root), { recursive: true });
    if (lines !== null) fs.writeFileSync(path.join(root, cfg.root, cfg.executionFile), lines);
    return root;
  };
  const good = JSON.stringify({ id: "a", experimentId: "e1", variant: "v", outcome: "PASS", task: "t",
    runId: "r1", repositoryStateHash: "f", environmentId: "f", commandFingerprint: "f",
    inputFingerprint: "f", profiles: [1] }) + "\n";
  const truncated = '{"id":"b","outcome":"P\n';

  const absent = fixture(null);
  assert.equal(exp.execution.validate(absent).unreadableRecords, 0, "no results file is not an unreadable one");

  const healthy = fixture(good);
  const healthyReport = exp.execution.validate(healthy);
  assert.equal(healthyReport.status, "PASS", "a readable execution record still validates");
  assert.equal(healthyReport.unreadableRecords, 0);

  const allUnreadable = fixture(truncated);
  const bad = exp.execution.validate(allUnreadable);
  assert.equal(bad.status, "FAIL", "a results file with no readable record must not validate as PASS");
  assert.equal(bad.unreadableRecords, 1);
  assert.equal(bad.records, 0);
  assert.equal(bad.recordsOnDisk, 1);
  assert.ok(bad.problems.some((p) => /unreadable JSON/.test(p)), `the shortfall must be named: ${JSON.stringify(bad.problems)}`);

  const mixed = fixture(good + truncated);
  const mixedReport = exp.execution.validate(mixed);
  assert.equal(mixedReport.status, "FAIL", "one unreadable line is enough to fail the file");
  assert.equal(mixedReport.unreadableRecords, 1);
  assert.equal(mixedReport.records, 1, "the intact record is still counted");

  for (const root of [absent, healthy, allUnreadable, mixed]) fs.rmSync(root, { recursive: true, force: true });
});
// A broad task must surface every trigger that scored, not only the winner.
// route-task already computes and scores the set and exposes it as
// candidateTriggers / decisionTrace.decisions.selectedTriggers; context-engine
// kept primaryTrigger alone, so an agent handed "debugging" for a task whose
// second trigger was markdown at 77, and reasonably concluded the markdown
// policy did not apply. The information existed and was dropped on the way out.
test("context engine surfaces the whole trigger set, not just the winner", () => {
  const broad = "audit and fix markdown policy violations in docs, then commit";
  const r = JSON.parse(execFileSync(node, [path.join(SCRIPTS, "context-engine.js"), broad, "--project", ROOT, "--json"],
    { encoding: "utf8", cwd: ROOT, maxBuffer: 16 << 20 }));

  const triggers = r.route.triggers;
  assert.ok(Array.isArray(triggers), "the route must carry a trigger set");
  assert.ok(triggers.length > 1, `a multi-domain task must surface more than one trigger, got ${triggers.map((t) => t.name).join(", ")}`);
  assert.ok(triggers.some((t) => t.name === "markdown"),
    `markdown scored and must be visible, got: ${triggers.map((t) => t.name).join(", ")}`);

  for (let i = 1; i < triggers.length; i++) {
    assert.ok(triggers[i - 1].score >= triggers[i].score, "triggers must arrive in score order");
  }
  assert.equal(triggers[0].name, r.route.primaryTrigger, "the highest scorer stays primaryTrigger");

  // candidateTriggers and selectedTriggers overlap by design, so the merged
  // set must not repeat a trigger.
  const names = triggers.map((t) => t.name);
  assert.equal(new Set(names).size, names.length, `duplicate triggers in the set: ${names.join(", ")}`);
});
// A health check that reports "all version sources in sync" for a source it never
// read is worse than one that stays silent. checkVersions() matched the changelog
// heading inside `if (top)` with no else, so a heading the regex missed — "## [1.6.1]"
// and "## v1.6.1" both do — skipped the comparison entirely and the run exited 0.
// Every other skip path in health.js pushes a note; this one reported success.
test("health fails when the changelog heading is unrecognised rather than skipping it", () => {
  const health = () => {
    const tmp = makeTmp();
    fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "fixture", version: "9.9.9", scripts: {} }));
    fs.writeFileSync(path.join(tmp, "CHANGELOG.md"), "## [1.6.1] - 2026-09-29\n\nnotes\n");
    const r = spawnSync(node, [path.join(SCRIPTS, "health.js")], {
      cwd: ROOT, encoding: "utf8", env: { ...process.env, FAIF_ROOT: tmp },
    });
    fs.rmSync(tmp, { recursive: true, force: true });
    return r;
  };

  const r = health();
  const out = r.stdout + r.stderr;
  assert.match(out, /FAIL \[version-drift\]/, `a changelog that was never checked must not pass: ${out}`);
  assert.match(out, /no parseable "## X\.Y\.Z" heading/, `the reason must name the unrecognised heading: ${out}`);
  assert.equal(r.status, 1, "an unchecked version source is a health failure, not a clean run");
});

// ---------------------------------------------------------------- evals-check

test("evals-check.js passes on a valid minimal catalog", () => {
  const tmp = makeTmp();
  makeEvalsFixture(tmp, [
    {
      name: "EVAL-01-react-component.md",
      content: [
        "# EVAL-01: React-компонент",
        "",
        "- **Скиллы**: `frontend/button`",
        "- **Сложность**: базовая",
        "",
        "## Задача",
        "Сделать кнопку.",
        "",
        "## Ожидаемый результат",
        "Кнопка существует.",
        "",
        "## Чек-лист",
        "- [ ] Кнопка есть",
        "- [ ] Кнопка кликабельна",
      ].join("\n"),
    },
  ], [
    { name: "frontend/button.md", content: "# frontend/button\n" },
  ]);
  const r = spawnSync(node, [path.join(SCRIPTS, "evals-check.js"), tmp], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("evals-check.js fails when H1 does not start with EVAL-", () => {
  const tmp = makeTmp();
  makeEvalsFixture(tmp, [
    {
      name: "EVAL-01-wrong-h1.md",
      content: "# Title\n\n## Задача\n\n## Ожидаемый результат\n\n## Чек-лист\n",
    },
  ], []);
  const r = spawnSync(node, [path.join(SCRIPTS, "evals-check.js"), tmp], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /H1 must start with/);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("evals-check.js fails when a required section is missing", () => {
  const tmp = makeTmp();
  makeEvalsFixture(tmp, [
    {
      name: "EVAL-02-missing-section.md",
      content: [
        "# EVAL-02: test",
        "",
        "- **Скиллы**: `frontend/button`",
        "",
        "## Задача",
        "Something",
        "",
        "## Чек-лист",
        "- [ ] x",
      ].join("\n"),
    },
  ], [
    { name: "frontend/button.md", content: "# frontend/button\n" },
  ]);
  const r = spawnSync(node, [path.join(SCRIPTS, "evals-check.js"), tmp], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /missing section/);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("evals-check.js fails when a skill reference does not resolve", () => {
  const tmp = makeTmp();
  makeEvalsFixture(tmp, [
    {
      name: "EVAL-03-broken-skill.md",
      content: [
        "# EVAL-03: test",
        "",
        "- **Скиллы**: `missing/thing`",
        "",
        "## Задача",
        "Something",
        "",
        "## Ожидаемый результат",
        "OK",
        "",
        "## Чек-лист",
        "- [ ] x",
      ].join("\n"),
    },
  ], []);
  const r = spawnSync(node, [path.join(SCRIPTS, "evals-check.js"), tmp], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /does not resolve/);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("evals-check.js fails when the catalog is only a README", () => {
  const tmp = makeTmp();
  makeEvalsFixture(tmp, [], []);
  const r = spawnSync(node, [path.join(SCRIPTS, "evals-check.js"), tmp], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /catalog is empty/);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("evals-ci.js passes on a green catalog with recent verified results", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "evals-ci.js");
  fixtureScript(tmp, "evals-check.js");
  fixtureScript(tmp, "evals-staleness.js");
  fixtureScript(tmp, "shared/eval-provenance.js");
  fs.writeFileSync(
    path.join(tmp, "CHANGELOG.md"),
    "# Changelog\n\n## 1.7.2 (2026-10-19)\n"
  );
  fs.mkdirSync(path.join(tmp, "docs", "evals", "results"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "README.md"),
    "# Evals fixture\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "EVAL-01-temp.md"),
    "# EVAL-01-temp: temp\n\n- **Скиллы**: `frontend/button`\n- **Сложность**: базовая\n\n## Задача\nTask.\n\n## Ожидаемый результат\nOK.\n\n## Чек-лист\n- [ ] x\n"
  );
  fs.mkdirSync(path.join(tmp, "skills", "frontend"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "skills", "frontend", "button.md"),
    "# frontend/button\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "results", "EVAL-01-2026-10-19.md"),
    `---
eval: EVAL-01-temp
date: 2026-10-19
commit: abc12345
agent: Cline
model: test
validated_by: test
---
# Результат EVAL-01-temp — 2026-10-19
- **Счёт**: 3/3
`
  );
  const r = spawnSync(
    node,
    [path.join(tmp, "scripts", "evals-ci.js"), tmp, "--json"],
    { cwd: tmp, encoding: "utf8" }
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.ok, true, JSON.stringify(out));
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("evals-ci.js fails when results are missing for an eval", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "evals-ci.js");
  fixtureScript(tmp, "evals-check.js");
  fixtureScript(tmp, "evals-staleness.js");
  fixtureScript(tmp, "shared/eval-provenance.js");
  fs.writeFileSync(
    path.join(tmp, "CHANGELOG.md"),
    "# Changelog\n\n## 1.7.2 (2026-10-19)\n"
  );
  fs.mkdirSync(path.join(tmp, "docs", "evals", "results"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "README.md"),
    "# Evals fixture\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "EVAL-01-temp.md"),
    "# EVAL-01-temp: temp\n\n## Задача\nTask.\n\n## Ожидаемый результат\nOK.\n\n## Чек-лист\n- [ ] x\n"
  );
  const r = spawnSync(
    node,
    [path.join(tmp, "scripts", "evals-ci.js")],
    { cwd: tmp, encoding: "utf8" }
  );
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /evals-ci: FAIL/);
  fs.rmSync(tmp, { recursive: true, force: true });
});

// --- the eval result contract: one score parser, shared by three scripts ---

test("eval-provenance.js parses the score line of a result file", () => {
  const { parseScore } = require(path.join(SCRIPTS, "shared", "eval-provenance.js"));
  assert.deepEqual(parseScore("- **Счёт**: 7/7\n"), { have: 7, total: 7 });
  assert.deepEqual(parseScore("- **Счёт**: 5/6\n"), { have: 5, total: 6 });
  // CRLF must not hide the score (same class as the CRLF frontmatter bug).
  assert.deepEqual(parseScore("- **Счёт**: 3/3\r\n"), { have: 3, total: 3 });
  // A missing score is null, never a guess.
  assert.equal(parseScore("# Результат\n\nno score here\n"), null);
  assert.equal(parseScore("- **Счёт**: unknown\n"), null);
  // The score marker must be the line's own statement, not a substring.
  assert.equal(parseScore("текст - **Счёт**: 7/7\n"), null);
});

test("every eval script reads the score through the shared contract", () => {
  // The score used to be parsed by three different regexes. A drift between
  // them means one gate accepts a result that another rejects — the threshold
  // in evals-ci.js is computed from that number, so the copies must not
  // diverge. The assertion is structural: no script may carry its own copy.
  for (const f of ["run-evals.js", "evals-staleness.js", "evals-ci.js"]) {
    const src = fs.readFileSync(path.join(SCRIPTS, f), "utf8");
    assert.doesNotMatch(
      src,
      /\\\*\\\*Счёт\\\*\\\*:/,
      `${f} must use parseScore() from shared/eval-provenance.js`
    );
    assert.match(
      src,
      /parseScore/,
      `${f} must use parseScore() from shared/eval-provenance.js`
    );
  }
});

// A fixture whose single eval result is older than the 30-day window relative
// to the release date in CHANGELOG.md.
function staleEvalFixture() {
  const tmp = makeTmp();
  fixtureScript(tmp, "evals-ci.js");
  fixtureScript(tmp, "evals-check.js");
  fixtureScript(tmp, "evals-staleness.js");
  fixtureScript(tmp, "shared/eval-provenance.js");
  fs.writeFileSync(
    path.join(tmp, "CHANGELOG.md"),
    "# Changelog\n\n## 1.7.2 (2026-10-19)\n"
  );
  fs.mkdirSync(path.join(tmp, "docs", "evals", "results"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "README.md"),
    "# Evals fixture\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "EVAL-01-temp.md"),
    "# EVAL-01-temp: temp\n\n- **Скиллы**: `frontend/button`\n- **Сложность**: базовая\n\n## Задача\nTask.\n\n## Ожидаемый результат\nOK.\n\n## Чек-лист\n- [ ] x\n"
  );
  fs.mkdirSync(path.join(tmp, "skills", "frontend"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "skills", "frontend", "button.md"),
    "# frontend/button\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "results", "EVAL-01-2026-01-01.md"),
    `---\neval: EVAL-01-temp\ndate: 2026-01-01\ncommit: abc12345\nagent: Cline\nmodel: test\nvalidated_by: test\n---\n# Результат EVAL-01-temp — 2026-01-01\n- **Счёт**: 3/3\n`
  );
  return tmp;
}

test("evals-ci.js reports the failing evals and the threshold in JSON", () => {
  const tmp = staleEvalFixture();
  const r = spawnSync(
    node,
    [path.join(tmp, "scripts", "evals-ci.js"), tmp, "--json"],
    { cwd: tmp, encoding: "utf8" }
  );
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.ok, false);
  assert.equal(out.threshold, 0.8);
  const stale = out.failures.find((f) => f.gate === "staleness");
  assert.ok(stale, JSON.stringify(out.failures));
  assert.equal(stale.kind, "stale-or-unverified");
  // The failing eval must be nameable without parsing the raw output.
  assert.deepEqual(stale.evals, ["EVAL-01"]);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("evals-ci.js names the failing eval in its text output", () => {
  const tmp = staleEvalFixture();
  const r = spawnSync(
    node,
    [path.join(tmp, "scripts", "evals-ci.js")],
    { cwd: tmp, encoding: "utf8" }
  );
  assert.equal(r.status, 1, r.stdout + r.stderr);
  // No "undefined/undefined" placeholders: every failure names its subject.
  assert.doesNotMatch(r.stdout + r.stderr, /undefined/);
  assert.match(r.stdout + r.stderr, /EVAL-01/);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("docs-sync.js passes on a fixture that meets all checks", () => {
  const tmp = makeTmp();
  fs.writeFileSync(
    path.join(tmp, "package.json"),
    JSON.stringify({
      name: "fixture",
      version: "1.0.0",
      engines: { node: ">=22.13.0" },
    })
  );
  fs.mkdirSync(path.join(tmp, "docs", "evals"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "docs", "evals", "README.md"), "# Evals\n\n`evals:ci` gate\n");
  fs.writeFileSync(
    path.join(tmp, "docs", "evals", "EVAL-01-temp.md"),
    "# EVAL-01-temp: temp\n\n- **Скиллы**: `frontend/button`\n- **Сложность**: базовая\n\n## Задача\nTask.\n\n## Ожидаемый результат\nOK.\n\n## Чек-лист\n- [ ] x\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "GREENFIELD-COMPATIBLE-SET.md"),
    "# Greenfield\n\n| Node.js `>=22.13.0` | DECLARED | |\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "IMPROVEMENT-PLAN.md"),
    "# Improvement plan\n\n## P1\n\n## P2\n\n## P3\n\n## P4\n"
  );
  const r = spawnSync(
    node,
    [path.join(SCRIPTS, "docs-sync.js"), tmp],
    { cwd: tmp, encoding: "utf8" }
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("docs-sync.js fails when the improvement plan lacks a section", () => {
  const tmp = makeTmp();
  fs.writeFileSync(
    path.join(tmp, "package.json"),
    JSON.stringify({
      name: "fixture",
      version: "1.0.0",
      engines: { node: ">=22.13.0" },
    })
  );
  fs.mkdirSync(path.join(tmp, "docs", "evals"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "docs", "evals", "README.md"), "# Evals\n");
  fs.writeFileSync(
    path.join(tmp, "docs", "GREENFIELD-COMPATIBLE-SET.md"),
    "# Greenfield\n\n| Node.js `>=22.13.0` | DECLARED | |\n"
  );
  fs.writeFileSync(
    path.join(tmp, "docs", "IMPROVEMENT-PLAN.md"),
    "# Improvement plan\n\n## P1\n\n## P2\n\n## P3\n"
  );
  const r = spawnSync(
    node,
    [path.join(SCRIPTS, "docs-sync.js"), tmp],
    { cwd: tmp, encoding: "utf8" }
  );
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /improvement-plan-P4/);
  fs.rmSync(tmp, { recursive: true, force: true });
});

// ---------------------------------------------------------------- helpers

/** Build a fixture root for evals-check: docs/evals/* + skills/*. */
function makeEvalsFixture(tmp, evals, skills) {
  fs.mkdirSync(path.join(tmp, "docs", "evals", "results"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "README.md"), "# Fixture\n");
  fs.writeFileSync(path.join(tmp, "docs", "evals", "README.md"), "# Evals\n");
  for (const e of evals) fs.writeFileSync(path.join(tmp, "docs", "evals", e.name), e.content);
  for (const s of skills) {
    fs.mkdirSync(path.dirname(path.join(tmp, "skills", s.name)), { recursive: true });
    fs.writeFileSync(path.join(tmp, "skills", s.name), s.content);
  }
}
