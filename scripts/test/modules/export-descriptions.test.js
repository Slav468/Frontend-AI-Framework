// scripts/test/modules/export-descriptions.test.js
// The per-agent exporters must write every skill's description in full:
// scripts/shared/frontmatter.js replaced the per-line parser each one had.
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, test, ROOT, SCRIPTS, node, spawnSync, fs, path, makeTmp } = require('./helpers.js');

const { parseFrontmatter } = require(path.join(SCRIPTS, 'shared', 'frontmatter.js'));

const SKILLS = path.join(ROOT, 'skills');

// Every skill the exporters read, with its parsed frontmatter.
function listSkills() {
  const skills = [];
  for (const cat of fs.readdirSync(SKILLS).sort()) {
    const catDir = path.join(SKILLS, cat);
    if (!fs.statSync(catDir).isDirectory() || cat === 'CONTRACT') continue;
    for (const file of fs.readdirSync(catDir).sort()) {
      if (!file.endsWith('.md') || file === 'README.md') continue;
      const fm = parseFrontmatter(fs.readFileSync(path.join(catDir, file), 'utf8'));
      skills.push({ name: file.replace(/\.md$/, ''), cat, fm });
    }
  }
  return skills;
}

function listSkillFiles(dir, rel = '', out = []) {
  for (const entry of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const child = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) listSkillFiles(dir, child, out);
    else if (entry.name === 'SKILL.md') out.push(path.join(dir, child));
  }
  return out;
}

// The frontmatter lines of an exported SKILL.md.
function frontmatterLines(file) {
  const match = fs.readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, `${file} starts with a frontmatter block`);
  return match[1].split('\n');
}

function descriptionOf(file) {
  const line = frontmatterLines(file).find((l) => l.startsWith('description:'));
  // JSON.parse throws when the description is not a JSON string.
  return JSON.parse(line.slice('description:'.length).trim());
}

function tagsOf(file) {
  const lines = frontmatterLines(file);
  const tags = [];
  for (let i = lines.indexOf('tags:') + 1; i < lines.length && lines[i].startsWith('  - '); i++) {
    tags.push(lines[i].slice('  - '.length));
  }
  return tags;
}

const unique = (values) => values.filter((value, index) => values.indexOf(value) === index);

const EXPORTERS = [
  {
    script: 'export-to-zcode.js',
    args: (tmp) => ['--target', path.join(tmp, 'skills')],
    env: () => ({}),
    out: (tmp) => path.join(tmp, 'skills'),
    // Flat layouts give every skill its own folder, duplicates included.
    oneFilePerSkill: true,
  },
  {
    script: 'export-to-cursor.js',
    args: (tmp) => ['--target', path.join(tmp, 'skills')],
    env: () => ({}),
    out: (tmp) => path.join(tmp, 'skills'),
    oneFilePerSkill: true,
  },
  {
    script: 'export-to-cline.js',
    // Cline reads skills only from its home, so the export goes there:
    // CLINE_HOME points it at the temp dir, never at the real ~/.cline.
    args: () => ['--global', '--tier', 'all'],
    env: (tmp) => ({ CLINE_HOME: path.join(tmp, 'home') }),
    out: (tmp) => path.join(tmp, 'home', 'skills'),
    oneFilePerSkill: false,
  },
];

for (const exporter of EXPORTERS) {
  test(`${exporter.script}: every skill is written with its full description`, () => {
    const skills = listSkills();
    const tmp = makeTmp();
    try {
      const out = exporter.out(tmp);
      const result = spawnSync(node, [path.join(SCRIPTS, exporter.script), ...exporter.args(tmp)], {
        cwd: ROOT,
        encoding: 'utf8',
        env: { ...process.env, ...exporter.env(tmp) },
      });
      assert.equal(result.status, 0, result.stdout + result.stderr);
      assert.match(result.stdout, new RegExp(`^written ${skills.length} `, 'm'));
      assert.doesNotMatch(result.stdout, /\bskipped\b/);

      const files = listSkillFiles(out);
      assert.ok(files.length > 0, `${out} holds SKILL.md files`);
      if (exporter.oneFilePerSkill) assert.equal(files.length, skills.length);
      for (const file of files) {
        const description = descriptionOf(file);
        assert.ok(description.trim().length > 0, `${file}: description is not empty`);
        assert.doesNotMatch(description, /^[>|][+-]?$/, `${file}: not a block indicator`);
      }

      if (exporter.script === 'export-to-cline.js') checkClineTags(out, skills);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
}

// Cline writes `<category> + tags:` and lays skills out flat, so same-named
// skills overwrite each other. The description tells which source won; its
// tags must be that source's category plus its own `tags:` list — and never
// an item of another key's list (`anti-patterns`, `globs`, `examples`).
function checkClineTags(out, skills) {
  const sources = {};
  for (const skill of skills) (sources[skill.name] = sources[skill.name] || []).push(skill);

  for (const file of listSkillFiles(out)) {
    const name = path.basename(path.dirname(file));
    const description = descriptionOf(file);
    const tags = tagsOf(file);
    const winners = (sources[name] || []).filter((skill) => skill.fm.description === description);
    assert.ok(winners.length > 0, `${file}: its description belongs to a skill named ${name}`);
    assert.ok(
      winners.some((skill) => {
        const expected = unique([
          skill.cat,
          ...(Array.isArray(skill.fm.tags) ? skill.fm.tags : []),
        ]);
        return JSON.stringify(expected) === JSON.stringify(tags);
      }),
      `${file}: tags ${JSON.stringify(tags)} are the winning skill's category and tags`,
    );
  }

  assert.match(descriptionOf(path.join(out, 'structure', 'SKILL.md')), /grows: one H1 title/);
  const impeccable = path.join(out, 'impeccable', 'SKILL.md');
  assert.match(descriptionOf(impeccable), /attention to detail: pixel-perfect/);
  assert.deepStrictEqual(tagsOf(impeccable), [
    'ui',
    'craft',
    'polish',
    'detail',
    'quality',
    'perfectionism',
  ]);
  // When scss/design-tokens is the one that won the `design-tokens` slot.
  const designTokens = path.join(out, 'design-tokens', 'SKILL.md');
  if (descriptionOf(designTokens).startsWith('Define and evolve the design token scale')) {
    assert.deepStrictEqual(tagsOf(designTokens), ['scss', 'design-system']);
  }
}
