// scripts/test/modules/skills-catalog.test.js
// Guards scripts/shared/skills-catalog.js: the two sides of "is the install's
// skills export still the framework's catalog?".
//
// The comparison is by name, using the exporters' own naming rules — a unit
// is `slugify(<file name>)`, disambiguated to `slugify(<category>-<file name>)`
// when two categories share a name — because a plain directory count cannot
// tell a skill that went missing from one that was renamed. A count-based
// check reported ten disambiguated units of the repository's own install as
// "no longer in the framework"; they were all present.
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp } = require('./helpers.js');
const catalog = require(path.join(SCRIPTS, 'shared', 'skills-catalog.js'));

function walkSkills(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) walkSkills(path.join(dir, e.name), out);
    else if (e.name.endsWith('.md') && e.name !== 'README.md') out.push(e.name);
  }
  return out;
}

test('the catalog has one entry per skills/<cat>/<name>.md, each with a tier', () => {
  const skills = catalog.listCanonicalSkills(ROOT);
  const files = walkSkills(path.join(ROOT, 'skills')).filter((f) => f !== 'CONTRACT.md');
  assert.equal(skills.length, files.length);
  assert.equal(new Set(skills.map((s) => s.id)).size, skills.length, 'ids must be unique');
  for (const s of skills) {
    assert.equal(s.id, `${s.cat}/${s.name}`);
    assert.ok(s.tier === 'core' || s.tier === 'extended', `${s.id}: tier "${s.tier}"`);
  }
  assert.ok(
    skills.some((s) => s.tier === 'core'),
    'the catalog must contain core skills',
  );
});

test('listExportedSkills finds marked units at any depth and skips unmarked ones', () => {
  const tmp = makeTmp();
  const marked = (dir) => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'SKILL.md'), '<!-- faif-export: x -->\n# x\n');
  };
  marked(path.join(tmp, 'flat-unit')); // ZCode / Cline layout
  marked(path.join(tmp, 'ui', 'nested-unit')); // Cursor groups by category
  fs.mkdirSync(path.join(tmp, 'my-own-skill'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'my-own-skill', 'SKILL.md'), '# mine\n');
  fs.mkdirSync(path.join(tmp, 'empty-dir'), { recursive: true });

  const units = catalog
    .listExportedSkills(tmp)
    .map((u) => u.unit)
    .sort();
  assert.deepEqual(units, ['flat-unit', 'nested-unit']);
  assert.deepEqual(catalog.listExportedSkills(path.join(tmp, 'absent')), []);
});

test('compareSkills reports a missing skill and a stale unit by the naming rules', () => {
  const canonical = [
    { id: 'javascript/error-handling', name: 'error-handling', cat: 'javascript', tier: 'core' },
    { id: 'scss/scss-review', name: 'scss-review', cat: 'scss', tier: 'extended' },
    { id: 'quality/scss-review', name: 'scss-review', cat: 'quality', tier: 'extended' },
  ];
  // The second category sharing a name is disambiguated by the exporter.
  const complete = [
    { unit: 'error-handling', name: 'error-handling' },
    { unit: 'scss-review', name: 'scss-review' },
    { unit: 'quality-scss-review', name: 'quality-scss-review' },
  ];
  assert.deepEqual(catalog.compareSkills(canonical, 'all', complete), {
    missing: [],
    stale: [],
  });

  const lostOne = complete.filter((u) => u.unit !== 'error-handling');
  assert.deepEqual(catalog.compareSkills(canonical, 'all', lostOne), {
    missing: ['javascript/error-handling'],
    stale: [],
  });
  assert.deepEqual(
    catalog.compareSkills(canonical, 'all', [...complete, { unit: 'old-name', name: 'old-name' }]),
    { missing: [], stale: ['old-name'] },
  );
});

test('compareSkills only expects the tier an install exports', () => {
  const canonical = [
    { id: 'a/core-skill', name: 'core-skill', cat: 'a', tier: 'core' },
    { id: 'a/extended-skill', name: 'extended-skill', cat: 'a', tier: 'extended' },
  ];
  const globalExport = [{ unit: 'core-skill', name: 'core-skill' }];
  assert.deepEqual(catalog.compareSkills(canonical, 'core', globalExport), {
    missing: [],
    stale: [],
  });
  assert.deepEqual(catalog.compareSkills(canonical, 'all', globalExport), {
    missing: ['a/extended-skill'],
    stale: [],
  });
});

test('every adapter the installer exports for is classified as marked or unmarked', () => {
  const install = fs.readFileSync(path.join(SCRIPTS, 'install-agent.js'), 'utf8');
  for (const adapter of ['cline', 'cursor', 'zcode']) {
    assert.ok(install.includes(`'${adapter}'`), `installer no longer names ${adapter}`);
    assert.ok(
      adapter in catalog.MARKED_EXPORT,
      `MARKED_EXPORT must say whether the ${adapter} export is marked`,
    );
  }
  assert.equal(catalog.MARKED_EXPORT.cline, false);
});
