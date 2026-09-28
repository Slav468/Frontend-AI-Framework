// scripts/test/feedback.test.js — Host → Framework feedback loop (A9).
//
// Covers: create, full record structure, unique sequential ids, no duplicate
// ids on rerun, local storage, export, framework unavailable (DEFERRED, no
// data loss), idempotent re-export, corrupt records, missing store directory,
// and the real E2E loop: install → report-gap → .faif/feedback → export →
// framework inbox → verify → re-export stays idempotent.
//
// All runs use temp stores / a temp framework fixture (FAIF_FEEDBACK_DIR,
// FAIF_HOME) so the real repo inbox is never touched by tests.
//
// Run: node --test scripts/test/feedback.test.js

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");

const ROOT = path.resolve(__dirname, "..", "..");
const SCRIPTS = path.join(ROOT, "scripts");
const node = process.execPath;
const REPORT = path.join(SCRIPTS, "report-gap.js");
const COMMAND = path.join(SCRIPTS, "feedback-command.js");
const INSTALL = path.join(SCRIPTS, "install-agent.js");
const store = require(path.join(SCRIPTS, "feedback-store.js"));

function tmpDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// Children never inherit ambient FAIF_* overrides from the outer runner.
function envFor(overrides) {
  const env = { ...process.env };
  delete env.FAIF_FEEDBACK_DIR;
  delete env.FAIF_HOME;
  delete env.FAIF_GAPS_FILE;
  return { ...env, ...(overrides || {}) };
}

// Default child cwd. Framework resolution walks env -> project config ->
// "a FAIF checkout next to the project" (agent-paths.discoverFrameworkNear),
// which scans the PARENT directory. Running children with cwd=ROOT therefore
// made the suite depend on the developer's disk: a stale sibling checkout
// (e.g. an older benchmark fixture left in the parent folder) was discovered
// as "the framework", so GAP ids continued from that inbox and the
// "framework unavailable" case silently exported instead of deferring.
//
// A dedicated temp dir whose parent we control removes that ambient input:
// discovery finds nothing, and the two cases that care about the framework
// (export/id-collision) pass FAIF_HOME explicitly anyway.
const ISOLATED = path.join(tmpDir("faif-fb-cwd-"), "project");
fs.mkdirSync(ISOLATED, { recursive: true });

function run(script, args, opts) {
  opts = opts || {};
  return spawnSync(node, [script, ...args], {
    cwd: opts.cwd || ISOLATED,
    encoding: "utf8",
    env: envFor(opts.env),
  });
}

function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
}

function freshStore() {
  return path.join(tmpDir("faif-fb-store-"), "feedback");
}

function addGap(storeRoot, label) {
  return run(REPORT, ["--add", label || "task under test", "missing piece", "some context", "expected fix"], {
    env: { FAIF_FEEDBACK_DIR: storeRoot },
  });
}

test("feedback: creates a GAP record in the local store", () => {
  const storeRoot = freshStore();
  const r = addGap(storeRoot, "install drops report-gap");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Recorded GAP-\d{8}-\d{3}/);
  assert.equal(fs.existsSync(path.join(storeRoot, "gaps", `GAP-${today()}-001.json`)), true);
});

test("feedback: GAP record carries the full required structure", () => {
  const storeRoot = freshStore();
  addGap(storeRoot, "structural check");
  const file = path.join(storeRoot, "gaps", `GAP-${today()}-001.json`);
  const entry = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const field of store.FIELDS) {
    assert.equal(typeof entry[field], "string", `field ${field} must be a string`);
    assert.notEqual(entry[field].trim(), "", `field ${field} must be non-empty`);
  }
  assert.equal(entry.schemaVersion, store.SCHEMA_VERSION);
  assert.match(entry.id, store.ID_RE);
  assert.equal(entry.type, "gap");
  assert.equal(entry.status, "open");
  assert.ok(store.SEVERITIES.includes(entry.severity));
  assert.ok(!Number.isNaN(Date.parse(entry.createdAt)));
  assert.equal(store.validateEntry(entry).length, 0);
});

test("feedback: ids are unique, sequential and type-prefixed", () => {
  const storeRoot = freshStore();
  addGap(storeRoot, "first gap");
  addGap(storeRoot, "second gap");
  addGap(storeRoot, "third gap");
  const lesson = run(REPORT, ["--add", "a lesson", "a lesson detail", "", "", "--type=lesson"], {
    env: { FAIF_FEEDBACK_DIR: storeRoot },
  });
  assert.equal(lesson.status, 0, lesson.stderr);
  const files = [
    ...fs.readdirSync(path.join(storeRoot, "gaps")),
    ...fs.readdirSync(path.join(storeRoot, "lessons")),
  ];
  assert.deepEqual(files.sort(), [
    `GAP-${today()}-001.json`,
    `GAP-${today()}-002.json`,
    `GAP-${today()}-003.json`,
    `LES-${today()}-001.json`,
  ].sort());
  assert.equal(new Set(files).size, files.length, "ids must never repeat");
});

test("feedback: rerunning create never reuses an id", () => {
  const storeRoot = freshStore();
  addGap(storeRoot, "rerun one");
  addGap(storeRoot, "rerun two");
  const { entries } = store.listEntries(storeRoot);
  const ids = entries.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 2);
});

test("feedback: records are stored locally under the project store only", () => {
  const storeRoot = freshStore();
  const r = addGap(storeRoot, "local only");
  assert.equal(r.status, 0, r.stderr);
  const rel = path.relative(storeRoot, path.join(storeRoot, "gaps", `GAP-${today()}-001.json`));
  assert.equal(rel.startsWith(".."), false, "record must live inside the store");
  // the framework repo inbox must be untouched by local creation
  assert.equal(r.stdout.includes(path.join(ROOT, "docs", "feedback")), false);
});

test("feedback: export delivers records to the framework inbox", () => {
  const storeRoot = freshStore();
  addGap(storeRoot, "export me");
  const fw = tmpDir("faif-fb-fw-");
  const r = run(COMMAND, ["export"], { env: { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /export: exported 1/);
  const inboxFile = path.join(fw, "docs", "feedback", "inbox", `GAP-${today()}-001.json`);
  assert.equal(fs.existsSync(inboxFile), true);
  const source = JSON.parse(fs.readFileSync(path.join(storeRoot, "gaps", `GAP-${today()}-001.json`), "utf8"));
  const delivered = JSON.parse(fs.readFileSync(inboxFile, "utf8"));
  assert.deepEqual(delivered, source);
});

test("feedback: export defers without data loss when framework is unavailable", () => {
  const storeRoot = freshStore();
  addGap(storeRoot, "deferred export");
  const r = run(COMMAND, ["export"], { env: { FAIF_FEEDBACK_DIR: storeRoot } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /DEFERRED/);
  assert.match(r.stdout, /records stay local/);
  assert.equal(fs.existsSync(path.join(storeRoot, "gaps", `GAP-${today()}-001.json`)), true, "local record must survive");
});

test("feedback: repeated export is idempotent", () => {
  const storeRoot = freshStore();
  addGap(storeRoot, "idempotent");
  const fw = tmpDir("faif-fb-fw-");
  const env = { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw };
  const first = run(COMMAND, ["export"], { env });
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /exported 1/);
  const second = run(COMMAND, ["export"], { env });
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /exported 0/);
  assert.match(second.stdout, /skipped 1/);
  const inbox = path.join(fw, "docs", "feedback", "inbox");
  assert.equal(fs.readdirSync(inbox).length, 1, "inbox must not accumulate duplicates");
});

test("feedback: corrupt records are reported and skipped, valid ones still export", () => {
  const storeRoot = freshStore();
  addGap(storeRoot, "valid record");
  fs.mkdirSync(path.join(storeRoot, "gaps"), { recursive: true });
  fs.writeFileSync(path.join(storeRoot, "gaps", "GARBAGE.json"), "{ this is not json", "utf8");
  const fw = tmpDir("faif-fb-fw-");
  const r = run(COMMAND, ["export"], { env: { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /corrupt record skipped/);
  assert.match(r.stdout, /corrupt 1/);
  assert.match(r.stdout, /exported 1/);
  const inbox = path.join(fw, "docs", "feedback", "inbox");
  assert.deepEqual(fs.readdirSync(inbox), [`GAP-${today()}-001.json`]);
});

test("feedback: missing store directory is handled without crashing", () => {
  const missing = path.join(tmpDir("faif-fb-none-"), "does-not-exist");
  const list = run(COMMAND, ["list"], { env: { FAIF_FEEDBACK_DIR: missing } });
  assert.equal(list.status, 0, list.stderr);
  assert.match(list.stdout, /No feedback store found/);
  const exp = run(COMMAND, ["export"], { env: { FAIF_FEEDBACK_DIR: missing } });
  assert.equal(exp.status, 0, exp.stderr);
  assert.match(exp.stdout, /NO_FEEDBACK/);
  assert.equal(fs.existsSync(missing), false, "no store may be created by a read-only command");
});

test("feedback: ids never collide with records already in the framework inbox", () => {
  const storeRoot = freshStore();
  const fw = tmpDir("faif-fb-fw-");
  const inbox = path.join(fw, "docs", "feedback", "inbox");
  fs.mkdirSync(inbox, { recursive: true });
  // Another host already reported GAP-<today>-001 into the shared inbox.
  fs.writeFileSync(
    path.join(inbox, `GAP-${today()}-001.json`),
    JSON.stringify({ id: `GAP-${today()}-001`, type: "gap" }, null, 2) + "\n",
    "utf8",
  );
  // The host resolves the framework from cwd (framework-location.json in a real
  // host; the FAIF_HOME fixture here), so numbering sees the shared inbox.
  const r = run(REPORT, ["--add", "second host report", "missing piece", "some context", "expected fix"], {
    env: { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw },
  });
  assert.equal(r.status, 0, r.stderr);
  // The local store must continue numbering instead of reissuing the id.
  assert.match(r.stdout, new RegExp(`Recorded GAP-${today()}-002`));
  const exported = run(COMMAND, ["export"], { env: { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw } });
  assert.equal(exported.status, 0, exported.stderr);
  assert.match(exported.stdout, /exported 1/);
  assert.match(exported.stdout, /conflicts 0/);
});

test("feedback E2E: install → report-gap → store → export → framework inbox", () => {
  const tmp = tmpDir("faif-fb-e2e-");
  const host = path.join(tmp, "host");
  fs.mkdirSync(host, { recursive: true });
  fs.writeFileSync(
    path.join(host, "package.json"),
    JSON.stringify({ name: "feedback-e2e-host", version: "0.0.0", private: true }, null, 2) + "\n",
    "utf8",
  );
  const fw = path.join(tmp, "framework-fixture");
  fs.mkdirSync(path.join(fw, "docs", "feedback"), { recursive: true });
  const env = envFor({
    FAIF_HOME: fw,
    CLINE_HOME: path.join(tmp, "cline-home"),
    CLAUDE_HOME: path.join(tmp, "claude-home"),
    CURSOR_HOME: path.join(tmp, "cursor-home"),
    CODEX_HOME: path.join(tmp, "codex-home"),
    GEMINI_HOME: path.join(tmp, "gemini-home"),
  });

  // 1. clean project install
  const install = spawnSync(node, [INSTALL, "cline", `--cwd=${host}`], { cwd: ROOT, encoding: "utf8", env });
  assert.equal(install.status, 0, install.stdout + install.stderr);

  // 2. everything needed for `npm run report-gap` exists in the host
  const pkg = JSON.parse(fs.readFileSync(path.join(host, "package.json"), "utf8"));
  assert.ok(pkg.scripts && pkg.scripts["report-gap"], "report-gap npm script must be added by the installer");
  assert.match(pkg.scripts["report-gap"], /^node\s+\S*runtime\/scripts\/report-gap\.js$/);
  for (const name of ["report-gap.js", "feedback-store.js", "feedback-command.js", "agent-paths.js"]) {
    assert.equal(fs.existsSync(path.join(host, ".cline", "runtime", "scripts", name)), true, name + " must be shipped");
  }
  for (const dir of ["gaps", "lessons", "incidents"]) {
    assert.equal(fs.existsSync(path.join(host, ".faif", "feedback", dir)), true, dir + " store must be provisioned");
  }
  // The framework target lives only in framework-location.json (one fact, one
  // place) and never as an absolute path — hosts stay portable.
  const fbConfig = JSON.parse(fs.readFileSync(path.join(host, ".faif", "config", "feedback.json"), "utf8"));
  assert.equal(fbConfig.frameworkRoot, undefined, "feedback.json must not carry the framework target");
  const location = JSON.parse(fs.readFileSync(path.join(host, ".faif", "config", "framework-location.json"), "utf8"));
  assert.equal(location.packageName, "frontend-ai-framework");
  assert.equal(location.version, JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version);
  assert.equal(
    location.root === null || !/[A-Za-z]:[\\/]/.test(location.root),
    true,
    "framework-location.json must not persist an absolute path",
  );

  // 3. create a GAP through the wired npm script command line
  const scriptPath = pkg.scripts["report-gap"].replace(/^node\s+/, "");
  const add = spawnSync(node, [scriptPath, "--add", "e2e task", "e2e missing", "e2e context", "e2e expected"], {
    cwd: host,
    encoding: "utf8",
    env,
  });
  assert.equal(add.status, 0, add.stderr);
  assert.match(add.stdout, /Recorded GAP-\d{8}-001/);
  const gapFiles = fs.readdirSync(path.join(host, ".faif", "feedback", "gaps"));
  assert.equal(gapFiles.length, 1);

  // 4. export from the host to the framework fixture inbox
  const exportCmd = path.join(host, ".cline", "runtime", "scripts", "feedback-command.js");
  const first = spawnSync(node, [exportCmd, "export"], { cwd: host, encoding: "utf8", env });
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /exported 1/);
  assert.equal(fs.existsSync(path.join(fw, "docs", "feedback", "inbox", gapFiles[0])), true);

  // 5. repeated export stays idempotent
  const second = spawnSync(node, [exportCmd, "export"], { cwd: host, encoding: "utf8", env });
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /exported 0/);
  assert.match(second.stdout, /skipped 1/);
  assert.equal(fs.readdirSync(path.join(fw, "docs", "feedback", "inbox")).length, 1);

  // 6. doctor reports the feedback capability (informational, still healthy)
  const doctor = spawnSync(node, [path.join(SCRIPTS, "doctor.js"), path.join(host, ".cline")], {
    cwd: host,
    encoding: "utf8",
    env,
  });
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /feedback storage: OK/);
  assert.match(doctor.stdout, /report-gap: OK/);
  assert.match(doctor.stdout, /export capability: OK/);
  assert.match(doctor.stdout, /framework source: OK/);
  assert.match(doctor.stdout, /runtime bootstrap: \d+\.\d+\.\d+/);
});
