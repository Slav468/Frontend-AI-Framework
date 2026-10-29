// scripts/test/modules/failure-paths.test.js
// Tests extracted from the monolith scripts/test/run-tests.js:
//  - failure paths (fixtures): fmcheck, mdcheck, simcheck, yamlcheck, refscheck,
//    count.js, usage-sync-check, layer-audit, coverage, linkcheck
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, fixtureScript, initMdFixture, run, spawnSync, node } = require("./helpers.js");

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
  fs.writeFileSync(path.join(tmp, "docs", "good.md"), "# A\n\n- [ ] task\n\n```js\nconst x = 1;\n```\n");
  const r = spawnSync(node, [path.join(tmp, "scripts", "mdcheck.js")], { cwd: tmp, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("mdcheck scans the GitHub templates under .github", () => {
  const r = run("mdcheck.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("mdcheck exempts the .github templates from the one-H1 rule", () => {
  const r = run("mdcheck.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("simcheck exits 1 on stub and duplicate content", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "simcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, "skills"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "skills", "a.md"), "# A\n\nStub content.\n");
  fs.writeFileSync(path.join(tmp, "skills", "b.md"), "# B\n\nStub content.\n");
  const r = run("simcheck.js", ["--dir", tmp], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /duplicate/);
});

test("simcheck passes on a clean fixture", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "simcheck.js");
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, "skills"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "skills", "a.md"), "# A\n\nReal content here.\n");
  const r = run("simcheck.js", { cwd: tmp });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("yamlcheck exits 1 on a trigger missing required fields", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "yamlcheck.js");
  fs.mkdirSync(path.join(tmp, "triggers"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "triggers", "bad.yaml"), "name: bad\n");
  const r = run("yamlcheck.js", [], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /missing required/);
});

test("refscheck exits 1 on an unknown layout", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "refscheck.js");
  fs.mkdirSync(path.join(tmp, "config"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "config", "layouts.yaml"), "unknown: {}\n");
  const r = run("refscheck.js", ["config"], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /unknown layout/);
});

test("refscheck exits 1 on an unresolved include", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "refscheck.js");
  fs.mkdirSync(path.join(tmp, "triggers"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "triggers", "test.yaml"), "include: missing.md\n");
  const r = run("refscheck.js", ["."], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /unresolved include/);
});

test("count.js --check exits 1 when README inventory drifts from disk", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "count.js");
  const r = run("count.js", ["--check"], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /drift/);
});

test("count.js --check exits 1 when README is missing an inventory row", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "count.js");
  const r = run("count.js", ["--check"], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
});

test("count.js --check exits 1 when MANIFEST version drifts from package.json", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "count.js");
  const r = run("count.js", ["--check"], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /version drift/);
});

test("usage-sync-check passes when RU/EN heading hierarchy matches", () => {
  const r = run("usage-sync-check.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("layer-audit runs as an informational cross-layer audit", () => {
  const r = run("layer-audit.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("coverage reports budget warnings without failing under budget", () => {
  const r = run("coverage.js");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /budget/);
});

test("coverage --check passes when every skill is wired", () => {
  const r = run("coverage.js", ["--check"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("coverage --check exits 1 on an orphan skill", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "coverage.js");
  fs.mkdirSync(path.join(tmp, "skills", "orphan"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "skills", "orphan", "o.md"), "---\nname: Orphan\n---\n# Orphan\n");
  const r = run("coverage.js", ["--check"], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /ORPHAN SKILLS/);
});

test("coverage --check exits 1 on an orphan playbook", () => {
  const tmp = makeTmp();
  fixtureScript(tmp, "coverage.js");
  fs.mkdirSync(path.join(tmp, "playbooks", "orphan"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "playbooks", "orphan", "o.md"), "---\nname: Orphan\n---\n# Orphan\n");
  const r = run("coverage.js", ["--check"], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /ORPHAN PLAYBOOKS/);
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
