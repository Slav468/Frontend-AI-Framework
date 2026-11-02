// scripts/test/modules/release.test.js
// Tests extracted from the monolith scripts/test/run-tests.js:
//  - release.js: stamping, bumping, --dry-run, error cases, --changelog
// Zero-dependency, built on Node's built-in `node:test`.

const {
    assert,
    fs,
    path,
    test,
    ROOT,
    SCRIPTS,
    makeTmp,
    fixtureScript,
    spawnSync,
    node,
    git,
    run,
} = require('./helpers.js');

function releaseFixture(unreleasedHeadings) {
    const tmp = makeTmp();
    fixtureScript(tmp, 'release.js');
    const headings = unreleasedHeadings.length ? '\n' + unreleasedHeadings.join('\n') + '\n' : '\n';
    fs.writeFileSync(
        path.join(tmp, 'CHANGELOG.md'),
        '# Changelog\n' + headings + '## 1.0.0\n\nOld content.\n',
    );
    fs.writeFileSync(
        path.join(tmp, 'package.json'),
        JSON.stringify({ name: 'fixture', version: '1.2.0' }, null, 2),
    );
    return tmp;
}

test('release.js stamps all pending sections, bumps package.json (no git -> notice)', () => {
    const tmp = releaseFixture([
        '## 1.4.0 (unreleased) — new stuff',
        '## 1.3.9 (unreleased) — pending fixes',
    ]);
    const r = spawnSync(node, [path.join(tmp, 'scripts', 'release.js')], {
        cwd: tmp,
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /releasing 1\.4\.0/);
    assert.match(r.stdout, /not a git repository — skipping commit and tag/);
    const cl = fs.readFileSync(path.join(tmp, 'CHANGELOG.md'), 'utf8');
    assert.ok(!/\(unreleased\)/.test(cl), 'all sections must be stamped');
    assert.match(cl, /## 1\.4\.0 \(\d{4}-\d{2}-\d{2}\)/);
    assert.match(cl, /## 1\.3\.9 \(\d{4}-\d{2}-\d{2}\)/);
    const pkg = JSON.parse(fs.readFileSync(path.join(tmp, 'package.json'), 'utf8'));
    assert.equal(pkg.version, '1.4.0');
});

test('release.js --dry-run writes nothing', () => {
    const tmp = releaseFixture(['## 1.4.0 (unreleased) — new stuff']);
    const before = fs.readFileSync(path.join(tmp, 'CHANGELOG.md'), 'utf8');
    const r = spawnSync(node, [path.join(tmp, 'scripts', 'release.js'), '--dry-run'], {
        cwd: tmp,
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /dry run: no files written/);
    assert.equal(fs.readFileSync(path.join(tmp, 'CHANGELOG.md'), 'utf8'), before);
    assert.equal(
        JSON.parse(fs.readFileSync(path.join(tmp, 'package.json'), 'utf8')).version,
        '1.2.0',
    );
});

test('release.js exits 1 when there is nothing unreleased', () => {
    const tmp = releaseFixture([]);
    const r = spawnSync(node, [path.join(tmp, 'scripts', 'release.js')], {
        cwd: tmp,
        encoding: 'utf8',
    });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /no "## X\.Y\.Z \(unreleased\)" sections found/);
});

test('release.js exits 1 when the topmost unreleased version is not ahead', () => {
    const tmp = releaseFixture(['## 1.2.0 (unreleased) — stale']);
    const r = spawnSync(node, [path.join(tmp, 'scripts', 'release.js')], {
        cwd: tmp,
        encoding: 'utf8',
    });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /is not ahead of package\.json/);
});

test('release.js exits 1 on non-descending unreleased versions', () => {
    const tmp = releaseFixture(['## 1.4.0 (unreleased) — new', '## 1.4.0 (unreleased) — dup']);
    const r = spawnSync(node, [path.join(tmp, 'scripts', 'release.js')], {
        cwd: tmp,
        encoding: 'utf8',
    });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /duplicate unreleased version/);
});

test('release.js --changelog Added prepends conventional commits to the Added section', () => {
    const tmp = makeTmp();
    fixtureScript(tmp, 'release.js');

    // Init git repo with an initial tagged commit
    git(['init'], { cwd: tmp });
    git(['config', 'user.email', 'test@test.com'], { cwd: tmp });
    git(['config', 'user.name', 'Test'], { cwd: tmp });
    const marker = path.join(tmp, 'marker.txt');
    fs.writeFileSync(marker, 'v1\n');
    git(['add', marker], { cwd: tmp });
    git(['commit', '-m', 'initial'], { cwd: tmp });
    git(['tag', 'v1.0.0'], { cwd: tmp });

    // Add commits after the tag
    fs.writeFileSync(marker, 'v2\n');
    fs.writeFileSync(path.join(tmp, 'feat-a.md'), '# Feature A\n');
    git(['add', marker, 'feat-a.md'], { cwd: tmp });
    git(['commit', '-m', 'feat(ui): add feature A'], { cwd: tmp });

    fs.writeFileSync(marker, 'v3\n');
    fs.writeFileSync(path.join(tmp, 'feat-b.md'), '# Feature B\n');
    git(['add', marker, 'feat-b.md'], { cwd: tmp });
    git(['commit', '-m', 'feat(api): add feature B'], { cwd: tmp });

    fs.writeFileSync(marker, 'v4\n');
    fs.writeFileSync(path.join(tmp, 'fix-c.md'), '# Fix C\n');
    git(['add', marker, 'fix-c.md'], { cwd: tmp });
    git(['commit', '-m', 'fix: fix c'], { cwd: tmp });

    // Write CHANGELOG with an unreleased section
    fs.writeFileSync(
        path.join(tmp, 'CHANGELOG.md'),
        '# Changelog\n\n## 1.1.0 (unreleased) — stuff\n\n### Added\n\n- existing entry\n\n### Fixed\n\n### Changed\n\n## 1.0.0\n\nOld.\n',
    );

    // Sync/verify point: the fixture repo really contains the commits and the
    // tag before release.js parses it (guards against fs/refs flush races
    // between `git commit` above and the spawned release process).
    const diagLog = git(['log', '--oneline'], { cwd: tmp });
    assert.equal(diagLog.status, 0, `git log failed: ${diagLog.stderr}`);
    assert.match(diagLog.stdout, /feat\(api\): add feature B/);
    const diagTag = git(['describe', '--tags', '--abbrev=0', '--match=v*'], {
        cwd: tmp,
    });
    assert.equal(diagTag.status, 0, `git describe failed: ${diagTag.stderr}`);
    assert.equal(diagTag.stdout.trim(), 'v1.0.0');

    const r = spawnSync(node, [path.join(tmp, 'scripts', 'release.js'), '--changelog', 'Added'], {
        cwd: tmp,
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /added 2 entry/);

    const cl = fs.readFileSync(path.join(tmp, 'CHANGELOG.md'), 'utf8');
    assert.match(cl, /\*\*api\*\*: add feature B/);
    assert.match(cl, /\*\*ui\*\*: add feature A/);
    // fix: should NOT appear in Added
    assert.ok(!/^-+ fix: fix c$/m.test(cl), 'fix should not appear in Added section');
});

test('release.js --changelog exits 1 when no unreleased section exists', () => {
    const tmp = releaseFixture([]);
    git(['init'], { cwd: tmp });
    git(['config', 'user.email', 'test@test.com'], { cwd: tmp });
    git(['config', 'user.name', 'Test'], { cwd: tmp });
    const r = spawnSync(node, [path.join(tmp, 'scripts', 'release.js'), '--changelog', 'Added'], {
        cwd: tmp,
        encoding: 'utf8',
    });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /no unreleased section/);
});
