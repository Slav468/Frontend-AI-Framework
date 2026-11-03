// scripts/test/modules/health.test.js
// Guards the release-drift check in health.js: a package.json that an older
// copy replaced stays self-consistent (version drift passes) while the repo
// claims a version it already released past — only the tags can see it.
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, SCRIPTS, git, makeTmp, run } = require('./helpers.js');

// A minimal git repo holding package.json + a copy of health.js. Nothing else
// exists, so every check that needs MANIFEST/CHANGELOG/README/count.js/docs-sync
// self-skips — the assertions below are about release-drift alone. The tag is
// placed on the first commit and HEAD moves past it, so `tag-drift` (a tag at
// HEAD) stays out of the way and only release-drift speaks.
function fixture(pkgVersion, tag) {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, 'scripts'), { recursive: true });
  fs.copyFileSync(path.join(SCRIPTS, 'health.js'), path.join(tmp, 'scripts', 'health.js'));
  fs.writeFileSync(
    path.join(tmp, 'package.json'),
    JSON.stringify({ name: 'fixture', version: pkgVersion }, null, 2) + '\n',
  );
  const identity = ['-c', 'user.name=fixture', '-c', 'user.email=fixture@example.com'];
  git(['init', '-q'], { cwd: tmp });
  git([...identity, 'commit', '-q', '--allow-empty', '-m', 'init'], { cwd: tmp });
  if (tag) git(['tag', tag], { cwd: tmp });
  git([...identity, 'commit', '-q', '--allow-empty', '-m', 'head'], { cwd: tmp });
  return tmp;
}

function health(tmp) {
  return run('health.js', ['--quick'], {
    cwd: tmp,
    env: { ...process.env, FAIF_ROOT: tmp },
  });
}

test('health: release-drift fails when package.json is older than the newest tag', () => {
  const tmp = fixture('1.3.0', 'v1.7.2');
  const r = health(tmp);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /FAIL \[release-drift\]/);
  assert.match(r.stdout, /1\.3\.0\) is behind the newest release tag \(v1\.7\.2\)/);
  assert.match(r.stderr, /1 failure/);
});

test('health: release-drift passes when package.json matches the newest tag', () => {
  const tmp = fixture('1.7.2', 'v1.7.2');
  const r = health(tmp);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK  \[release-drift\]/);
});

test('health: release-drift passes when package.json is ahead of the tags', () => {
  const tmp = fixture('1.8.0', 'v1.7.2');
  const r = health(tmp);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK  \[release-drift\]/);
});

test('health: release-drift compares numerically, not lexically', () => {
  // "1.10.0" < "1.9.0" as strings; the check must read 1.10.0 as newer.
  const tmp = fixture('1.9.0', 'v1.10.0');
  const r = health(tmp);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /FAIL \[release-drift\]/);
});

test('health: release-drift skips when the repo carries no release tags', () => {
  const tmp = fixture('1.7.2', null);
  const r = health(tmp);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /release drift check skipped/);
  assert.doesNotMatch(r.stdout, /\[release-drift\]/);
});
