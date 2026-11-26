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
    // The flat layout disambiguates duplicate names to <category>-<slug>,
    // so every skill gets its own folder here too.
    oneFilePerSkill: true,
    writesTags: true,
  },
  {
    // export-skills.js keeps its own output format (claude/agents targets);
    // cursor, cline and zcode are thin wrappers around the exporters above.
    script: 'export-skills.js',
    args: (tmp) => ['--target', 'claude', '--project', tmp, '--tier', 'all'],
    env: () => ({}),
    out: (tmp) => path.join(tmp, '.claude', 'skills'),
    oneFilePerSkill: true,
    writesTags: true,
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

      if (exporter.writesTags) checkWrittenTags(out, skills);
      if (exporter.script === 'export-to-cline.js') checkClineSpots(out);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
}

// Descriptions are unique across the corpus, so each written SKILL.md maps to
// exactly one source skill. A tags-writing exporter must output that skill's
// category plus its own `tags:` list — never an item of another key's list
// (`anti-patterns`, `globs`, `examples`).
function checkWrittenTags(out, skills) {
  assert.ok(
    unique(skills.map((skill) => skill.fm.description)).length === skills.length,
    'descriptions are unique across the corpus',
  );
  const byDescription = new Map(skills.map((skill) => [skill.fm.description, skill]));
  for (const file of listSkillFiles(out)) {
    const description = descriptionOf(file);
    const skill = byDescription.get(description);
    assert.ok(skill, `${file}: its description belongs to a source skill`);
    const expected = unique([
      skill.cat,
      ...(Array.isArray(skill.fm.tags) ? skill.fm.tags : [skill.fm.tags].filter(Boolean)),
    ]);
    assert.deepStrictEqual(tagsOf(file), expected, `${file}: tags are the source skill's`);
  }
}

// Spot checks on the flat Cline layout. The first sorted category keeps the
// plain slug, so react/design-tokens stays `design-tokens` and scss moves to
// `scss-design-tokens`.
function checkClineSpots(out) {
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
  const designTokens = descriptionOf(path.join(out, 'design-tokens', 'SKILL.md'));
  assert.match(designTokens, /Integrating design tokens with React/);
  assert.deepStrictEqual(tagsOf(path.join(out, 'design-tokens', 'SKILL.md')), ['react', 'scss']);
  assert.match(
    descriptionOf(path.join(out, 'scss-design-tokens', 'SKILL.md')),
    /Define and evolve the design token scale/,
  );
  assert.deepStrictEqual(tagsOf(path.join(out, 'scss-design-tokens', 'SKILL.md')), [
    'scss',
    'design-system',
  ]);
}
