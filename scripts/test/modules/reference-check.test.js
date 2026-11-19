// scripts/test/modules/reference-check.test.js
// The dead-reference gate must flag ghost commands/script files in live
// markdown, accept generic user-project commands, and stay silent when clean.
const { assert, fs, path, test, makeTmp, fixtureScript, node } = require('./helpers.js');

function fixture(tmp, rel, text) {
  fs.mkdirSync(path.join(tmp, path.dirname(rel)), { recursive: true });
  fs.writeFileSync(path.join(tmp, rel), text);
}

function run(tmp) {
  const script = fixtureScript(tmp, 'reference-check.js');
  fs.writeFileSync(
    path.join(tmp, 'package.json'),
    JSON.stringify({ name: 'fixture', scripts: { real: 'node scripts/real.js' } }) + '\n',
  );
  return require('node:child_process').spawnSync(node, [script], {
    cwd: tmp,
    encoding: 'utf8',
  });
}

test('reference-check flags ghost commands and missing script files', () => {
  const tmp = makeTmp();
  fixture(tmp, 'docs/dead.md', 'Run `npm run ghost-cmd` and see `scripts/ghost.js`.\n');
  fixture(tmp, 'scripts/real.js', '// exists\n');
  const r = run(tmp);
  assert.notEqual(r.status, 0, 'dead references must fail the gate');
  assert.match(r.stdout, /docs\/dead\.md: npm run ghost-cmd/);
  assert.match(r.stdout, /docs\/dead\.md: scripts\/ghost\.js/);
});

test('reference-check accepts generic user-project commands', () => {
  const tmp = makeTmp();
  fixture(
    tmp,
    'docs/ok.md',
    'Run `npm run build`, `npm run typecheck` and `npm run dev` in the user project.\n',
  );
  const r = run(tmp);
  assert.equal(r.status, 0, `generic commands must pass: ${r.stdout}`);
});

test('reference-check passes when every reference resolves', () => {
  const tmp = makeTmp();
  fixture(tmp, 'docs/clean.md', 'Use `npm run real` and `scripts/real.js`.\n');
  fixture(tmp, 'scripts/real.js', '// exists\n');
  const r = run(tmp);
  assert.equal(r.status, 0, `clean tree must pass: ${r.stdout}`);
  assert.match(r.stdout, /reference-check: OK/);
});

test('reference-check skips archive and changelog', () => {
  const tmp = makeTmp();
  fixture(tmp, 'docs/archive/old.md', 'History: `npm run ghost-cmd`.\n');
  fixture(tmp, 'CHANGELOG.md', '# Changelog\n\n- removed `scripts/ghost.js`\n');
  const r = run(tmp);
  assert.equal(r.status, 0, `archive/changelog must be skipped: ${r.stdout}`);
});
