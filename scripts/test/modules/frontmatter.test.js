// scripts/test/modules/frontmatter.test.js
// Tests for scripts/shared/frontmatter.js — the one frontmatter reader shared
// by the skill exporters and fmcheck.js.
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, test, ROOT, SCRIPTS, fs, path } = require('./helpers.js');

const { parseFrontmatter } = require(path.join(SCRIPTS, 'shared', 'frontmatter.js'));

const SKILLS = path.join(ROOT, 'skills');

const block = (...lines) => `---\n${lines.join('\n')}\n---\n\n# Body\n`;

test('frontmatter.js: key: value, surrounding quotes, CRLF and no block', () => {
  const lf = block('name: A', 'description: "Do: x"', "summary: 'Single quoted'");
  const expected = { name: 'A', description: 'Do: x', summary: 'Single quoted' };
  assert.deepStrictEqual(parseFrontmatter(lf), expected);
  assert.deepStrictEqual(parseFrontmatter(lf.replace(/\n/g, '\r\n')), expected);
  assert.deepStrictEqual(parseFrontmatter('# No frontmatter\n\ntext\n'), {});
});

test('frontmatter.js: description on the following lines, then a list and a key', () => {
  const fm = parseFrontmatter(
    block(
      'name: Animations',
      'description:',
      '  Find and fix things — a, b,',
      '  reduced motion.',
      'tags:',
      '  - scss',
      'tier: extended',
    ),
  );
  assert.deepStrictEqual(fm, {
    name: 'Animations',
    description: 'Find and fix things — a, b, reduced motion.',
    tags: ['scss'],
    tier: 'extended',
  });
});

test('frontmatter.js: block scalars fold into one line', () => {
  const fold = (indicator, lines) =>
    parseFrontmatter(block(`description: ${indicator}`, ...lines.map((line) => `  ${line}`)))
      .description;
  // `>-` (One two / three.) → 'One two three.'; `|-` (One / two) → 'One two';
  // `>` (A, empty line, B) → 'A B'. The other indicators fold the same way.
  assert.equal(fold('>-', ['One two', 'three.']), 'One two three.');
  assert.equal(fold('|-', ['One', 'two']), 'One two');
  assert.equal(fold('>', ['A', '', 'B']), 'A B');
  assert.equal(fold('>', ['One two', 'three.']), 'One two three.');
  assert.equal(fold('|', ['One', 'two']), 'One two');
  assert.equal(fold('>+', ['A', '', 'B']), 'A B');
  assert.equal(fold('|+', ['A', '', 'B']), 'A B');
});

test('frontmatter.js: list values — inline and one per line', () => {
  assert.deepStrictEqual(parseFrontmatter(block('tags: [a, "b c"]')).tags, ['a', 'b c']);
  assert.deepStrictEqual(parseFrontmatter(block('tags:', '  - scss', '  - design-system')).tags, [
    'scss',
    'design-system',
  ]);
});

test('frontmatter.js: scss/design-tokens — other lists stay out of tags', () => {
  const fm = parseFrontmatter(
    fs.readFileSync(path.join(SKILLS, 'scss', 'design-tokens.md'), 'utf8'),
  );
  assert.equal(fm.name, 'Design Tokens');
  assert.equal(fm.tier, 'extended');
  assert.equal(fm.category, 'design-system');
  assert.deepStrictEqual(fm.tags, ['scss', 'design-system']);
  assert.equal(fm['anti-patterns'].length, 5);
});

test('frontmatter.js: a value continued on an indented line', () => {
  const fm = parseFrontmatter(block('description: First half,', '  second half.', 'tier: core'));
  assert.deepStrictEqual(fm, { description: 'First half, second half.', tier: 'core' });
});

test('frontmatter.js: only a whole line closes the block', () => {
  const fm = parseFrontmatter(
    block('name: A', 'description: Use a --- rule inside a value', 'tier: core'),
  );
  assert.deepStrictEqual(fm, {
    name: 'A',
    description: 'Use a --- rule inside a value',
    tier: 'core',
  });
});

test('frontmatter.js: every skill carries a real description', () => {
  const descriptions = {};
  for (const cat of fs.readdirSync(SKILLS).sort()) {
    const catDir = path.join(SKILLS, cat);
    if (!fs.statSync(catDir).isDirectory() || cat === 'CONTRACT') continue;
    for (const file of fs.readdirSync(catDir).sort()) {
      if (!file.endsWith('.md') || file === 'README.md') continue;
      const id = `${cat}/${file}`;
      const fm = parseFrontmatter(fs.readFileSync(path.join(catDir, file), 'utf8'));
      assert.equal(typeof fm.description, 'string', `${id}: description is a string`);
      assert.ok(fm.description.trim().length > 0, `${id}: description is not empty`);
      assert.doesNotMatch(fm.description, /^[>|][+-]?$/, `${id}: not a block indicator`);
      descriptions[id.replace(/\.md$/, '')] = fm.description;
    }
  }
  assert.ok(Object.keys(descriptions).length > 0, 'the skills corpus was read');

  // One exact value per multi-line form.
  assert.equal(
    descriptions['scss/animations'],
    'Find and fix animation performance problems — compositor-only properties, layout ' +
      'thrashing, scroll-linked motion, blur cost, will-change discipline, reduced motion.',
  );
  assert.equal(
    descriptions['markdown/docs'],
    'Write useful technical documentation — user guides, tutorials, API references, and ' +
      'READMEs — with clear audience, purpose, examples, prerequisites, and next steps. ' +
      'Pairs with skills/markdown/format-markdown.md (syntax) and ' +
      'skills/markdown/structure.md (document structure).',
  );
  assert.equal(
    descriptions['api/caching'],
    'Cache API responses with correct keys, TTLs, and invalidation so repeat views are ' +
      'instant without serving stale data.',
  );
});
