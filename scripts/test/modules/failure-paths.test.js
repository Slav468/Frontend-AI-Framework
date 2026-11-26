// scripts/test/modules/failure-paths.test.js
// Tests extracted from the monolith scripts/test/run-tests.js:
//  - failure paths (fixtures): fmcheck, simcheck, yamlcheck, refscheck,
//    count.js, usage-sync-check, layer-audit, coverage, linkcheck
// Zero-dependency, built on Node's built-in `node:test`.

const {
  assert,
  fs,
  path,
  test,
  makeTmp,
  fixtureScript,
  initMdFixture,
  run,
  spawnSync,
  node,
} = require('./helpers.js');

// ---------------------------------------------- failure paths (fixtures)

test('fmcheck exits 1 and reports bad frontmatter', () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, 'skills'));
  fs.writeFileSync(
    path.join(tmp, 'skills', 'good.md'),
    '---\nname: Good\ndescription: Has both required keys.\n---\n\n# Good\n\nBody.\n',
  );
  fs.writeFileSync(
    path.join(tmp, 'skills', 'bad.md'),
    '---\nname: Bad\n---\n\n# Bad\n\nBody without a description.\n',
  );
  const r = run('fmcheck.js', [], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /bad fm: 1/);
});

test('fmcheck exits 1 on a description the shared parser cannot read', () => {
  const tmp = makeTmp();
  try {
    fs.mkdirSync(path.join(tmp, 'skills'));
    // A block scalar with no content, and a description that is a list.
    fs.writeFileSync(
      path.join(tmp, 'skills', 'empty-block.md'),
      '---\nname: Empty Block\ndescription: >-\ntier: core\n---\n\n# Empty Block\n',
    );
    fs.writeFileSync(
      path.join(tmp, 'skills', 'list.md'),
      '---\nname: List\ndescription:\n  - not\n  - a scalar\n---\n\n# List\n',
    );
    // The multi-line forms the parser does read keep passing.
    fs.writeFileSync(
      path.join(tmp, 'skills', 'good.md'),
      '---\nname: Good\ndescription:\n  Written on\n  the following lines.\n---\n\n# Good\n',
    );
    const r = run('fmcheck.js', [], { cwd: tmp });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /bad fm: 2/);
    assert.match(r.stdout, /skills checked: 3/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('fmcheck exits 1 when a description continues at column 0', () => {
  const tmp = makeTmp();
  try {
    fs.mkdirSync(path.join(tmp, 'skills'));
    // The tail sits at column 0: invalid YAML — every per-line parser reads
    // only the first line and the description silently loses its tail.
    fs.writeFileSync(
      path.join(tmp, 'skills', 'stray.md'),
      '---\nname: Stray\ndescription: Build a form that never\nloses user input.\n---\n\n# Stray\n',
    );
    fs.writeFileSync(
      path.join(tmp, 'skills', 'good.md'),
      '---\nname: Good\ndescription: A single-line description.\n---\n\n# Good\n',
    );
    const r = run('fmcheck.js', [], { cwd: tmp });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /bad fm: 1/);
    assert.match(r.stdout, /strayLine: true/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('simcheck exits 1 on stub and duplicate content', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'simcheck.js');
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, 'skills'), { recursive: true });
  // Create two files with identical short content - should be flagged as stubs
  fs.writeFileSync(path.join(tmp, 'skills', 'a.md'), '# A\n\nStub content.\n');
  fs.writeFileSync(path.join(tmp, 'skills', 'b.md'), '# B\n\nStub content.\n');
  const r = run('simcheck.js', ['--dir', tmp], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /stub/);
});

test('simcheck passes on a clean fixture', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'simcheck.js');
  initMdFixture(tmp);
  fs.mkdirSync(path.join(tmp, 'skills'), { recursive: true });
  // Need at least 4 content lines (STUB_THRESHOLD) to avoid stub detection
  fs.writeFileSync(
    path.join(tmp, 'skills', 'a.md'),
    '# A\n\nReal content here with enough lines.\nLine two.\nLine three.\nLine four.\n',
  );
  const r = run('simcheck.js', { cwd: tmp });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('yamlcheck exits 1 on a trigger missing required fields', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'yamlcheck.js');
  fs.mkdirSync(path.join(tmp, 'triggers'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'triggers', 'bad.yaml'), 'name: bad\n');
  const r = run('yamlcheck.js', [], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /MISSING/);
});

test('refscheck exits 1 on an unknown layout', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'refscheck.js');
  fs.mkdirSync(path.join(tmp, 'triggers'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'triggers', 'test.yaml'),
    'include:\n  rules:\n    - some-rule\n',
  );
  // Pass "unknown" as layout name (second argument)
  const r = run('refscheck.js', ['.', 'unknown'], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /unknown layout/);
});

test('refscheck exits 1 on an unresolved include', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'refscheck.js');
  fs.mkdirSync(path.join(tmp, 'triggers'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'triggers', 'test.yaml'),
    'include:\n  rules:\n    - missing.md\n',
  );
  const r = run('refscheck.js', ['.'], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /UNRESOLVED/);
});

test('count.js --check exits 1 when README inventory drifts from disk', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'count.js');
  // Create minimal fixture
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"name": "test", "version": "1.0.0"}');
  fs.writeFileSync(
    path.join(tmp, 'MANIFEST.json'),
    JSON.stringify(
      {
        name: 'Test',
        version: '1.0.0',
        content: {
          policies: 0,
          triggers: 0,
          context: 0,
          commands: 0,
          rules: 0,
          standards: 0,
          personas: 0,
          skills: 0,
          workflows: 0,
          playbooks: 0,
          templates: 0,
          snippets: 0,
          checklists: 0,
          examples: 0,
          prompts: 0,
          adapters: 0,
          docs: 0,
        },
      },
      null,
      2,
    ),
  );
  fs.writeFileSync(
    path.join(tmp, 'README.md'),
    '# Test\n\n## Layer inventory\n\n| Layer | Purpose | Count |\n|-------|---------|-------|\n| policies/ | test | 1 |\n',
  );
  // Create policies dir with 1 file to cause drift
  fs.mkdirSync(path.join(tmp, 'policies'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'policies', 'test.md'), '# Test\n');
  const r = run('count.js', ['--check'], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /drift/);
});

test('count.js --check exits 1 when README is missing an inventory row', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'count.js');
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"name": "test", "version": "1.0.0"}');
  fs.writeFileSync(
    path.join(tmp, 'MANIFEST.json'),
    JSON.stringify(
      {
        name: 'Test',
        version: '1.0.0',
        content: {
          policies: 0,
          triggers: 0,
          context: 0,
          commands: 0,
          rules: 0,
          standards: 0,
          personas: 0,
          skills: 0,
          workflows: 0,
          playbooks: 0,
          templates: 0,
          snippets: 0,
          checklists: 0,
          examples: 0,
          prompts: 0,
          adapters: 0,
          docs: 0,
        },
      },
      null,
      2,
    ),
  );
  // README missing policies row
  fs.writeFileSync(
    path.join(tmp, 'README.md'),
    '# Test\n\n## Layer inventory\n\n| Layer | Purpose | Count |\n|-------|---------|-------|\n| triggers/ | test | 0 |\n',
  );
  const r = run('count.js', ['--check'], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /missing inventory row/);
});

test('count.js --check exits 1 when MANIFEST version drifts from package.json', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'count.js');
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"name": "test", "version": "2.0.0"}');
  fs.writeFileSync(
    path.join(tmp, 'MANIFEST.json'),
    JSON.stringify(
      {
        name: 'Test',
        version: '1.0.0',
        content: {
          policies: 0,
          triggers: 0,
          context: 0,
          commands: 0,
          rules: 0,
          standards: 0,
          personas: 0,
          skills: 0,
          workflows: 0,
          playbooks: 0,
          templates: 0,
          snippets: 0,
          checklists: 0,
          examples: 0,
          prompts: 0,
          adapters: 0,
          docs: 0,
        },
      },
      null,
      2,
    ),
  );
  fs.writeFileSync(
    path.join(tmp, 'README.md'),
    '# Test\n\n## Layer inventory\n\n| Layer | Purpose | Count |\n|-------|---------|-------|\n',
  );
  const r = run('count.js', ['--check'], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /version/);
});

test('usage-sync-check passes when RU/EN heading hierarchy matches', () => {
  const r = run('usage-sync-check.js');
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('layer-audit runs as an informational cross-layer audit', () => {
  const r = run('layer-audit.js');
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('coverage reports budget warnings without failing under budget', () => {
  const r = run('coverage.js');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /budget/);
});

test('coverage --check passes when every skill is wired', () => {
  const r = run('coverage.js', ['--check']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('coverage --check exits 1 on an orphan skill', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'coverage.js');
  // Create minimal triggers dir with one trigger that references a skill
  fs.mkdirSync(path.join(tmp, 'triggers'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'triggers', 'test.yaml'),
    'name: test\ninclude:\n  skills:\n    - wired\n',
  );
  // Create the wired skill
  fs.mkdirSync(path.join(tmp, 'skills', 'wired'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'skills', 'wired', 'skill.md'),
    '---\nname: Wired\n---\n# Wired\n',
  );
  // Create orphan skill
  fs.mkdirSync(path.join(tmp, 'skills', 'orphan'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'skills', 'orphan', 'o.md'),
    '---\nname: Orphan\n---\n# Orphan\n',
  );
  const r = run('coverage.js', ['--check'], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /ORPHAN SKILLS/);
});

test('coverage --check exits 1 on an orphan playbook', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'coverage.js');
  // Create minimal triggers dir with one trigger that references a playbook
  fs.mkdirSync(path.join(tmp, 'triggers'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'triggers', 'test.yaml'),
    'name: test\ninclude:\n  playbooks:\n    - wired\n',
  );
  // Create the wired playbook
  fs.mkdirSync(path.join(tmp, 'playbooks', 'wired'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'playbooks', 'wired', 'skill.md'),
    '---\nname: Wired\n---\n# Wired\n',
  );
  // Create orphan playbook
  fs.mkdirSync(path.join(tmp, 'playbooks', 'orphan'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'playbooks', 'orphan', 'o.md'),
    '---\nname: Orphan\n---\n# Orphan\n',
  );
  const r = run('coverage.js', ['--check'], { cwd: tmp });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /ORPHAN PLAYBOOKS/);
});

test('coverage --check reports playbook reachability for the real repo', () => {
  const r = run('coverage.js', ['--check']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /playbook reachability: \d+\/\d+ playbooks wired to triggers/);
  assert.doesNotMatch(r.stdout, /ORPHAN PLAYBOOKS/);
});

test('coverage --check does not flag installer-wired templates as unreferenced', () => {
  const r = run('coverage.js', ['--check']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /UNREFERENCED TEMPLATES/);
  assert.match(r.stdout, /template references \(info\): (\d+)\/\1 templates/);
});

test('linkcheck exits 1 on a broken markdown link', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'linkcheck.js');
  fs.mkdirSync(path.join(tmp, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'docs', 'test.md'), '[broken](does-not-exist.md)\n');
  const r = spawnSync(node, [path.join(tmp, 'scripts', 'linkcheck.js')], {
    cwd: tmp,
    encoding: 'utf8',
  });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /broken link/);
});

test('linkcheck passes on clean docs and ignores inline-code placeholders', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'linkcheck.js');
  fs.mkdirSync(path.join(tmp, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'docs', 'readme.md'), '# Readme\n\nSee `file.md`.\n');
  const r = spawnSync(node, [path.join(tmp, 'scripts', 'linkcheck.js')], {
    cwd: tmp,
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no broken internal links/);
});

test('linkcheck exits 1 on an unresolved heading anchor (guide §Anchor links)', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'linkcheck.js');
  fs.mkdirSync(path.join(tmp, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'docs', 'a.md'), '# A\n\nSee [anchor](#nonexistent-heading).\n');
  const r = spawnSync(node, [path.join(tmp, 'scripts', 'linkcheck.js')], {
    cwd: tmp,
    encoding: 'utf8',
  });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /unresolved anchor/);
});

test('linkcheck resolves heading slugs and explicit <a id> anchors', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'linkcheck.js');
  fs.mkdirSync(path.join(tmp, 'docs'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'docs', 'b.md'),
    '# B\n\n<a id="custom-anchor"></a>\n\n## My Heading\n',
  );
  fs.writeFileSync(
    path.join(tmp, 'docs', 'a.md'),
    '# A\n\nSee [heading](b.md#my-heading) and [custom](b.md#custom-anchor).\n',
  );
  const r = spawnSync(node, [path.join(tmp, 'scripts', 'linkcheck.js')], {
    cwd: tmp,
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no broken internal links/);
});
