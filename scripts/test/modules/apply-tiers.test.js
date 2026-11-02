// scripts/test/modules/apply-tiers.test.js
// Guards scripts/apply-tiers.js against the regression that wiped the
// frontmatter of 222 skills: the script may only ever touch `tier:` / `pack:`,
// and it must report "0 updated" when the committed metadata already matches
// scripts/tiers.json. Both properties are asserted here — the line-level one on
// fixtures, the repo-level one on the real skills.
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, fs, path, test, ROOT, makeTmp, fixtureScript, run } = require('./helpers.js');

const applyTiers = require(path.join(ROOT, 'scripts', 'apply-tiers.js'));
const TIERS = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'tiers.json'), 'utf8'));

const RICH_SKILL = [
    '---',
    'name: Accessibility Implementation',
    'description: >-',
    '  Build accessible UI from markup up — semantic HTML, ARIA only as a patch,',
    '  keyboard focus and contrast verified against WCAG.',
    'tier: core',
    'tags:',
    '  - accessibility',
    'category: accessibility',
    'allowed-tools: [browser-use, cline]',
    '---',
    '',
    '# Accessibility Implementation',
    '',
    'Body text that must survive untouched.',
    '',
].join('\n');

test('apply-tiers keeps every frontmatter line it does not own', () => {
    const result = applyTiers.planContent(RICH_SKILL, 'extended', undefined);
    assert.deepEqual(result.changes, ['tier=extended']);
    assert.equal(result.content, RICH_SKILL.replace('tier: core', 'tier: extended'));
    for (const kept of ['name:', 'description: >-', 'tags:', 'category:', 'allowed-tools:']) {
        assert.ok(result.content.includes(kept), `dropped ${kept}`);
    }
});

test('apply-tiers adds a missing tier without disturbing folded values or the body', () => {
    const src = RICH_SKILL.replace('tier: core\n', '');
    const result = applyTiers.planContent(src, 'extended', undefined);
    assert.deepEqual(result.changes, ['tier=extended']);
    assert.equal(
        result.content,
        src.replace(
            'allowed-tools: [browser-use, cline]',
            'allowed-tools: [browser-use, cline]\ntier: extended',
        ),
    );
});

test('apply-tiers is idempotent — a second pass reports no change', () => {
    const first = applyTiers.planContent(RICH_SKILL, 'extended', 'marketing');
    assert.deepEqual(first.changes, ['tier=extended', 'pack=marketing']);
    const second = applyTiers.planContent(first.content, 'extended', 'marketing');
    assert.deepEqual(second.changes, []);
    assert.equal(second.content, undefined);
});

test('apply-tiers writes a pack only when tiers.json lists one and drops a stale pack', () => {
    const withPack = applyTiers.planContent(RICH_SKILL, 'core', 'marketing');
    assert.match(withPack.content, /^pack: marketing$/m);
    const dropped = applyTiers.planContent(withPack.content, 'core', undefined);
    assert.deepEqual(dropped.changes, ['pack removed']);
    assert.doesNotMatch(dropped.content, /^pack:/m);
});

test('apply-tiers keeps the quoting style of the value it rewrites', () => {
    const quoted = RICH_SKILL.replace('tier: core', 'tier: "core"');
    const result = applyTiers.planContent(quoted, 'extended', undefined);
    assert.equal(result.content, quoted.replace('tier: "core"', 'tier: "extended"'));
});

test('apply-tiers reports a skill without frontmatter instead of rewriting it', () => {
    const result = applyTiers.planContent('# No frontmatter here\n', 'core', undefined);
    assert.equal(result.error, 'no frontmatter block');
    assert.equal(result.content, undefined);
});

test('apply-tiers CLI: --dry-run reports, the real run writes, then nothing is left to do', () => {
    const tmp = makeTmp();
    fixtureScript(tmp, 'apply-tiers.js');
    fs.writeFileSync(
        path.join(tmp, 'scripts', 'tiers.json'),
        JSON.stringify({ core: ['demo/one'], extended: ['demo/two'], pack: {} }),
    );
    fs.mkdirSync(path.join(tmp, 'skills', 'demo'), { recursive: true });
    const stale = RICH_SKILL.replace('tier: core', 'tier: extended');
    const one = path.join(tmp, 'skills', 'demo', 'one.md');
    const two = path.join(tmp, 'skills', 'demo', 'two.md');
    fs.writeFileSync(one, stale);
    fs.writeFileSync(two, stale);

    const dry = run('apply-tiers.js', ['--dry-run'], { cwd: tmp });
    assert.equal(dry.status, 0, dry.stderr);
    assert.match(dry.stdout, /\[DRY\] demo\/one: tier=core/);
    assert.match(dry.stdout, /DRY RUN: 1 updated/);
    assert.equal(fs.readFileSync(one, 'utf8'), stale, 'dry run must not write');

    const real = run('apply-tiers.js', [], { cwd: tmp });
    assert.equal(real.status, 0, real.stderr);
    assert.match(real.stdout, /DONE: 1 updated/);
    const written = fs.readFileSync(one, 'utf8');
    assert.match(written, /^tier: core$/m);
    assert.match(written, /^name: Accessibility Implementation$/m);
    assert.match(written, /^  - accessibility$/m);
    assert.match(written, /Body text that must survive untouched\./);

    const again = run('apply-tiers.js', ['--dry-run'], { cwd: tmp });
    assert.equal(again.status, 0, again.stderr);
    assert.match(again.stdout, /DRY RUN: 0 updated/);
});

test('apply-tiers: every skill in tiers.json still carries name and description', () => {
    // The exact damage 5d7dea0 did: the block survived with `tier` alone.
    const bare = TIERS.core.concat(TIERS.extended).filter((ref) => {
        const file = path.join(ROOT, 'skills', ref + '.md');
        if (!fs.existsSync(file)) return true;
        const fm = applyTiers.readFrontmatter(fs.readFileSync(file, 'utf8'));
        if (!fm) return true;
        const lines = fm.lines.slice(1, fm.endIndex);
        return ['name', 'description', 'tier'].some(
            (key) => applyTiers.keyLineIndex(lines, key) === -1,
        );
    });
    assert.deepEqual(bare, [], 'skills missing frontmatter keys: ' + bare.join(', '));
});

test('apply-tiers: committed tier metadata matches tiers.json (dry run is a no-op)', () => {
    // Fails the day the parser stops matching keys (it then rewrites all 222)
    // and the day someone edits tiers.json without re-running the script.
    const dry = run('apply-tiers.js', ['--dry-run']);
    assert.equal(dry.status, 0, dry.stderr);
    assert.equal(dry.stdout.trim().split('\n').pop(), 'DRY RUN: 0 updated', dry.stdout);
});
