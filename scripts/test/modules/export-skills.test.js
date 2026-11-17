// scripts/test/modules/export-skills.test.js
// Tests for scripts/export-skills.js.
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, test, ROOT, SCRIPTS, node, spawnSync, fs, path, makeTmp } = require('./helpers.js');

const EXPORT = path.join(SCRIPTS, 'export-skills.js');

function runExport(target, tmp, extraArgs = []) {
  return spawnSync(node, [EXPORT, '--target', target, '--project', tmp, ...extraArgs], {
    cwd: ROOT,
    encoding: 'utf8',
  });
}

test('export-skills: claude target writes SKILL.md files in .claude/skills', () => {
  const tmp = makeTmp();
  try {
    const r = runExport('claude', tmp);
    assert.equal(r.status, 0, `export should exit 0: ${r.stderr}`);
    const skillsDir = path.join(tmp, '.claude', 'skills');
    assert.ok(fs.existsSync(skillsDir), 'skills dir should be created');
    const cats = fs
      .readdirSync(skillsDir)
      .filter((d) => fs.statSync(path.join(skillsDir, d)).isDirectory());
    assert.ok(cats.length > 0, 'expected at least one category dir');
    let totalSkills = 0;
    for (const cat of cats) {
      const catDir = path.join(skillsDir, cat);
      for (const slug of fs.readdirSync(catDir)) {
        const p = path.join(catDir, slug, 'SKILL.md');
        if (fs.existsSync(p)) {
          const content = fs.readFileSync(p, 'utf8');
          assert.ok(content.includes('name:'), `SKILL.md should have name frontmatter: ${p}`);
          assert.ok(
            content.includes('description:'),
            `SKILL.md should have description frontmatter: ${p}`,
          );
          totalSkills++;
        }
      }
    }
    assert.ok(totalSkills > 0, 'expected at least one exported skill');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('export-skills: agents target writes SKILL.md files in .agents/skills', () => {
  const tmp = makeTmp();
  try {
    const r = runExport('agents', tmp);
    assert.equal(r.status, 0, `export should exit 0: ${r.stderr}`);
    const skillsDir = path.join(tmp, '.agents', 'skills');
    assert.ok(fs.existsSync(skillsDir), 'skills dir should be created');
    const cats = fs
      .readdirSync(skillsDir)
      .filter((d) => fs.statSync(path.join(skillsDir, d)).isDirectory());
    assert.ok(cats.length > 0, 'expected at least one category dir');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('export-skills: zcode target writes FLAT SKILL.md layout in .zcode/skills', () => {
  const tmp = makeTmp();
  try {
    const r = runExport('zcode', tmp);
    assert.equal(r.status, 0, `export should exit 0: ${r.stderr}`);
    const skillsDir = path.join(tmp, '.zcode', 'skills');
    assert.ok(fs.existsSync(skillsDir), 'skills dir should be created');
    // Flat layout: <skills>/<slug>/SKILL.md, no category nesting level.
    const entries = fs.readdirSync(skillsDir);
    const skillDirs = entries.filter((d) => fs.existsSync(path.join(skillsDir, d, 'SKILL.md')));
    assert.ok(skillDirs.length > 0, 'expected at least one exported skill dir');
    let totalSkills = 0;
    for (const slug of skillDirs) {
      const p = path.join(skillsDir, slug, 'SKILL.md');
      const content = fs.readFileSync(p, 'utf8');
      assert.ok(content.includes('name:'), `SKILL.md should have name frontmatter: ${p}`);
      assert.ok(
        content.includes('description:'),
        `SKILL.md should have description frontmatter: ${p}`,
      );
      assert.ok(
        content.includes('faif-export:'),
        `SKILL.md should carry the FAIF export marker: ${p}`,
      );
      assert.ok(
        !content.includes('faif-export: frontend-ai-framework (regenerate: npm run export:cursor'),
        'zcode export must not carry the cursor marker',
      );
      // Folder name equals the `name:` slug (agentskills.io rule).
      const nameMatch = content.match(/^name:\s*(.+)$/m);
      assert.equal(nameMatch[1].trim(), slug, `folder/slug mismatch: ${p}`);
      totalSkills++;
    }
    assert.ok(totalSkills > 0, 'expected at least one exported skill');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('export-skills: is idempotent — second run produces no diff', () => {
  const tmp = makeTmp();
  try {
    const r1 = runExport('claude', tmp);
    assert.equal(r1.status, 0, 'first export should exit 0');
    const snap1 = {};
    const skillsDir = path.join(tmp, '.claude', 'skills');
    for (const cat of fs.readdirSync(skillsDir)) {
      const catDir = path.join(skillsDir, cat);
      if (!fs.statSync(catDir).isDirectory()) continue;
      for (const slug of fs.readdirSync(catDir)) {
        const p = path.join(catDir, slug, 'SKILL.md');
        if (fs.existsSync(p)) snap1[path.join(cat, slug)] = fs.readFileSync(p, 'utf8');
      }
    }
    const r2 = runExport('claude', tmp);
    assert.equal(r2.status, 0, 'second export should exit 0');
    let diffs = 0;
    for (const [rel, content1] of Object.entries(snap1)) {
      // path.join yields "\" separators on Windows; accept both.
      const [cat, slug] = rel.split(/[\\/]/);
      const p = path.join(skillsDir, cat, slug, 'SKILL.md');
      const content2 = fs.readFileSync(p, 'utf8');
      if (content1 !== content2) diffs++;
    }
    assert.equal(diffs, 0, `expected no diffs between runs, got ${diffs}`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('export-skills: prune does not touch user-owned folders', () => {
  const tmp = makeTmp();
  try {
    // First export creates FAIF-marked skills
    const r1 = runExport('claude', tmp);
    assert.equal(r1.status, 0, 'first export should exit 0');
    // Add a user-owned folder that should NOT be pruned
    const userDir = path.join(tmp, '.claude', 'skills', 'user-skill');
    fs.mkdirSync(userDir, { recursive: true });
    fs.writeFileSync(
      path.join(userDir, 'SKILL.md'),
      '---\nname: user-skill\ndescription: a user skill\n---\n\n# User Skill\n',
    );
    // Re-export with --prune
    const r2 = runExport('claude', tmp, ['--prune']);
    assert.equal(r2.status, 0, 'export with prune should exit 0');
    assert.ok(
      fs.existsSync(path.join(userDir, 'SKILL.md')),
      'user-owned skill should survive prune',
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('export-skills: unknown target fails', () => {
  const tmp = makeTmp();
  try {
    const r = spawnSync(node, [EXPORT, '--target', 'unknown', '--project', tmp], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    assert.notEqual(r.status, 0, 'unknown target should fail');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('export-skills: --help works', () => {
  const r = spawnSync(node, [EXPORT, '--help'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, 'help should exit 0');
  assert.ok(r.stdout.includes('--target'), 'help should mention --target');
});
