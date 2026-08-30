// scripts/test/run-tests.js — zero-dependency test suite for the scripts/ validators.
// Built on Node's built-in `node:test` (Node >= 18, nothing to install).
//
// Coverage:
//   1. every scripts/*.js parses (node --check);
//   2. every validator passes on the real repo (the same gates as `npm run validate`);
//   3. failure paths really fail: on temp fixtures the validators must exit 1
//      for bad frontmatter, broken markdown, stubs, duplicates, missing
//      trigger fields, unresolved includes, unknown layout and README/MANIFEST drift.
//
// Run: npm test

const { spawnSync } = require("node:child_process");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const ROOT = path.resolve(__dirname, "..", "..");
const SCRIPTS = path.join(ROOT, "scripts");
const node = process.execPath;

function run(script, args = [], opts = {}) {
  return spawnSync(node, [path.join(SCRIPTS, script), ...args], {
    cwd: opts.cwd || ROOT,
    encoding: "utf8",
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
  return dest;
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
  assert.match(r.stdout, /OK: all trigger includes resolve/);
});

test("refscheck cline layout expects an installed copy (unresolved on root)", () => {
  // The cline layout maps policies -> rules/policies and commands ->
  // prompts/commands, which only exist in an installed .cline copy. On the
  // framework root those paths are missing, so the run must report
  // unresolved refs and exit 1 rather than silently passing.
  const r = run("refscheck.js", [".", "cline"]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /UNRESOLVED \(\d+\)/);
});

test("simcheck passes on the repo", () => {
  const r = run("simcheck.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no stubs, lazy frontmatter, boilerplate or duplicates/);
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
  fs.writeFileSync(path.join(tmp, "README.md"), "# Fixture\n");
  fs.writeFileSync(path.join(tmp, "CHANGELOG.md"), "# Changelog\n");
  fs.mkdirSync(path.join(tmp, "docs"));
  fs.writeFileSync(path.join(tmp, "docs", "two-h1.md"), "# One\n\n# Two\n\nBody.\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /H1 count = 2/);
});

test("mdcheck exits 1 on an unbalanced code fence", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  fs.writeFileSync(path.join(tmp, "README.md"), "# Fixture\n");
  fs.writeFileSync(path.join(tmp, "CHANGELOG.md"), "# Changelog\n");
  fs.mkdirSync(path.join(tmp, "docs"));
  fs.writeFileSync(path.join(tmp, "docs", "leak.md"), "# Doc\n\n```js\nunclosed fence\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /unbalanced fence/);
});

// A one-line mdcheck fixture: valid README/CHANGELOG plus a single docs/ file.
function mdcheckFixture(content, name = "case.md") {
  const tmp = makeTmp();
  fixtureScript(tmp, "mdcheck.js");
  fs.writeFileSync(path.join(tmp, "README.md"), "# Fixture\n");
  fs.writeFileSync(path.join(tmp, "CHANGELOG.md"), "# Changelog\n");
  fs.mkdirSync(path.join(tmp, "docs"));
  fs.writeFileSync(path.join(tmp, "docs", name), content);
  return spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
}

test("mdcheck exits 1 on a heading deeper than H6 (guide §Headings)", () => {
  const r = mdcheckFixture("# Doc\n\n####### Seven levels\n");
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /invalid heading level \(max is H6\)/);
});

test("mdcheck exits 1 on an image without alt text (guide §Images)", () => {
  const r = mdcheckFixture("# Doc\n\n![](img.png)\n");
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /image without alt text/);
});

test("mdcheck exits 1 on an empty link text or target (guide §Links)", () => {
  const r = mdcheckFixture("# Doc\n\n[](https://x.com) and [text]()\n");
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /link without text/);
  assert.match(r.stdout, /link without target/);
});

test("mdcheck exits 1 on a malformed checklist item (guide §Task lists)", () => {
  const r = mdcheckFixture("# Doc\n\n- [x ] not a valid checkbox\n");
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /malformed checklist item/);
});

test("mdcheck exits 1 on a table row with the wrong column count (guide §Tables)", () => {
  const r = mdcheckFixture("# Doc\n\n| A | B |\n| --- | --- |\n| only-one |\n");
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /table column mismatch/);
});

test("mdcheck exits 1 on unbalanced paired HTML tags (guide §HTML)", () => {
  const r = mdcheckFixture("# Doc\n\n<kbd>Ctrl</kbd> and <div>left open\n");
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /unbalanced <div> tags/);
});

test("mdcheck passes on guide-syntax used correctly", () => {
  const md = [
    "# Doc",
    "",
    "- [x] done item",
    "- [ ] open item",
    "",
    "![Alt text](img.png)",
    "",
    "Real [link](https://x.com) and <kbd>Ctrl</kbd> + <a id=\"anchor\"></a>.",
    "",
    "| A | B |",
    "| --- | --- |",
    "| 1 | 2 |",
    "",
    "",
  ].join("\n");
  const r = mdcheckFixture(md);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("simcheck exits 1 on stub and duplicate content", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "simcheck.js");
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(path.join(tmp, "skills", "stub.md"), "# Stub\n\nOne lonely line.\n");
  const dup = Array.from({ length: 12 }, (_, i) => `Sentence number ${i} about genuinely shared content.`).join(" ");
  fs.writeFileSync(path.join(tmp, "skills", "dup-a.md"), `# A\n\n${dup}\n`);
  fs.writeFileSync(path.join(tmp, "skills", "dup-b.md"), `# B\n\n${dup}\n`);
  const r = spawnSync(node, [path.join(tmp, "scripts", "simcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /stub \(only \d+ content lines\)/);
  assert.match(r.stdout, /duplicate content \(2\)/);
});

test("simcheck passes on a clean fixture", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "simcheck.js");
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(
    path.join(tmp, "skills", "real.md"),
    "# Real\n\nFirst distinct paragraph with enough real content lines to pass the stub threshold.\nSecond line of the first paragraph keeps the content-line count up.\n\nSecond paragraph keeps going with more meaningful substance so the file is clearly not a stub.\nIts second line adds more real substance.\n\nThird paragraph seals it.\n",
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "simcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("yamlcheck exits 1 on a trigger missing required fields", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "yamlcheck.js");
  fs.mkdirSync(path.join(tmp, "triggers"));
  fs.writeFileSync(path.join(tmp, "triggers", "bad.yaml"), "name: bad\nmatch:\n  keywords: []\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "yamlcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /MISSING in bad\.yaml/);
});

test("refscheck exits 1 on an unknown layout", () => {
  const r = run("refscheck.js", [".", "nope"]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /unknown layout/);
});

test("refscheck exits 1 on an unresolved include", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "refscheck.js");
  fs.mkdirSync(path.join(tmp, "triggers"));
  fs.writeFileSync(
    path.join(tmp, "triggers", "broken.yaml"),
    "name: broken\nmatch:\n  keywords: []\ninclude:\n  skills:\n    - does/not/exist\n",
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "refscheck.js"), ".", "root"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /UNRESOLVED \(1\)/);
});

test("count.js --check exits 1 when README inventory drifts from disk", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "count.js");
  fs.writeFileSync(path.join(tmp, "MANIFEST.json"), JSON.stringify({ name: "fixture", content: { skills: 5 } }, null, 2));
  fs.writeFileSync(
    path.join(tmp, "README.md"),
    "# Fixture\n\n| Layer       | Purpose | Count   |\n| ----------- | ------- | ------- |\n| skills/     | test    | 5 files |\n",
  );
  // No skills/ files exist on disk -> real count is 0, MANIFEST and README claim 5.
  const r = spawnSync(node, [path.join(tmp, "scripts", "count.js"), "--check"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /drift detected/);
});

test("count.js --check exits 1 when README is missing an inventory row", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "count.js");
  fs.writeFileSync(path.join(tmp, "MANIFEST.json"), JSON.stringify({ name: "fixture", content: { skills: 0 } }, null, 2));
  fs.writeFileSync(path.join(tmp, "README.md"), "# Fixture with no inventory table\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "count.js"), "--check"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /README missing inventory row for skills\//);
});

test("coverage --check passes when every skill is wired", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "coverage.js");
  fs.mkdirSync(path.join(tmp, "triggers"));
  fs.mkdirSync(path.join(tmp, "skills", "react"), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, "skills", "react", "create-component.md"),
    "---\nname: X\ndescription: A genuinely long description with plenty of words.\n---\n\n# X\n\nReal content that keeps the skill out of stub territory entirely.\n",
  );
  fs.writeFileSync(
    path.join(tmp, "triggers", "react.yaml"),
    "name: react\nmatch:\n  keywords: [X]\ninclude:\n  skills:\n    - react/create-component\n",
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "coverage.js"), "--check"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /every skill is reachable/);
});

test("coverage --check exits 1 on an orphan skill", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "coverage.js");
  fs.mkdirSync(path.join(tmp, "triggers"));
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(path.join(tmp, "triggers", "a.yaml"), "name: a\nmatch: {}\ninclude:\n  skills: []\n");
  fs.writeFileSync(
    path.join(tmp, "skills", "unwired.md"),
    "---\nname: Unwired\ndescription: A perfectly good skill nobody can load.\n---\n\n# Unwired\n\nBody with enough lines to not be a stub.\n",
  );
  const r = spawnSync(node, [path.join(tmp, "scripts", "coverage.js"), "--check"], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /ORPHAN SKILLS/);
});

test("linkcheck exits 1 on a broken markdown link", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(path.join(tmp, "skills", "doc.md"), "# Doc\n\nSee [missing](./nope.md) here.\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /broken link target/);
});

test("linkcheck passes on clean docs and ignores inline-code placeholders", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(
    path.join(tmp, "skills", "doc.md"),
    "# Doc\n\nInline placeholder `[text](url)` is illustrative code, not a link.\n\nReal link: [exists](./real.md).\n",
  );
  fs.writeFileSync(path.join(tmp, "skills", "real.md"), "# Real\n\nContent.\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("linkcheck exits 1 on an unresolved heading anchor (guide §Anchor links)", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(path.join(tmp, "skills", "doc.md"), "# Doc\n\n[Broken](./other.md#nope).\n");
  fs.writeFileSync(path.join(tmp, "skills", "other.md"), "# Other\n\n## Real Title\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /unresolved anchor "nope"/);
});

test("linkcheck resolves heading slugs and explicit <a id> anchors", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "linkcheck.js");
  fs.mkdirSync(path.join(tmp, "skills"));
  fs.writeFileSync(
    path.join(tmp, "skills", "doc.md"),
    "# Doc\n\n[Slug](./other.md#real-title) and [explicit](./other.md#custom).\n",
  );
  fs.writeFileSync(path.join(tmp, "skills", "other.md"), "# Other\n\n## Real Title\n\n<a id=\"custom\"></a>\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "linkcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

// ------------------------------------------------------------ install/doctor

test("install-agent installs a cline copy with a stamp, doctor passes on it", () => {
  const tmp = makeTmp();
  const install = run("install-agent.js", ["cline", tmp]);
  assert.equal(install.status, 0, install.stdout + install.stderr);

  const dest = path.join(tmp, ".cline");
  assert.ok(fs.existsSync(path.join(dest, "rules", "policies")), "policies must land in rules/policies");
  assert.ok(fs.existsSync(path.join(dest, "prompts", "commands")), "commands must land in prompts/commands");
  const stamp = JSON.parse(fs.readFileSync(path.join(dest, "agent-version.json"), "utf8"));
  assert.equal(stamp.adapter, "cline");
  assert.ok(stamp.layers["skills"] > 0, "skills must be installed");

  const doctor = run("doctor.js", [dest]);
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /OK: install matches its stamp/);
});

test("doctor exits 1 when an installed file is deleted after install", () => {
  const tmp = makeTmp();
  const install = run("install-agent.js", ["cline", tmp]);
  assert.equal(install.status, 0, install.stdout + install.stderr);

  const skillsDir = path.join(tmp, ".cline", "skills");
  const victim = path.join(skillsDir, fs.readdirSync(skillsDir)[0]);
  fs.rmSync(victim, { recursive: true, force: true });

  const doctor = run("doctor.js", [path.join(tmp, ".cline")]);
  assert.equal(doctor.status, 1, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /DRIFT DETECTED/);
});

test("install-agent rejects an unknown adapter", () => {
  const r = run("install-agent.js", ["not-an-agent"]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /unknown adapter/);
});

test("doctor exits 1 when no stamp exists", () => {
  const tmp = makeTmp();
  const r = run("doctor.js", [tmp]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /no agent-version\.json found/);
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
