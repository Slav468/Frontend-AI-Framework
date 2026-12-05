// scripts/test/modules/health.test.js
// Guards health.js against regression.
//
// release-drift: a package.json that an older copy replaced stays
// self-consistent (version drift passes) while the repo claims a version it
// already released past — only the tags can see it.
//
// version-drift, trend-sync, docs-index, llms-counts: the checks that read
// hand-maintained facts. Each one existed as a place where a stale value sat
// for weeks next to a green gate.
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, git, makeTmp, fixtureScript, run } = require('./helpers.js');

// A minimal git repo holding package.json + a copy of health.js (with the
// modules it requires). Nothing else exists, so every check that needs
// MANIFEST/CHANGELOG/README/count.js/docs-sync self-skips — the assertions
// below are about one check each. The tag is placed on the first commit and
// HEAD moves past it, so `tag-drift` (a tag at HEAD) stays out of the way and
// only release-drift speaks.
function fixture(pkgVersion, tag) {
  const tmp = makeTmp();
  fixtureScript(tmp, 'health.js');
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

function health(tmp, args = ['--quick']) {
  return run('health.js', args, {
    cwd: tmp,
    env: { ...process.env, FAIF_ROOT: tmp },
  });
}

const write = (tmp, rel, text) => {
  const file = path.join(tmp, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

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

// --- version-drift: every restatement of the version, in either spelling ---

test('health: version-drift fails on an unprefixed stale version in AGENTS.md and llms*.txt', () => {
  // "(1.9.1)" without the "v" is the form the old "vX.Y.Z" matcher let through.
  const tmp = fixture('1.11.0', null);
  write(tmp, 'AGENTS.md', '| `package.json` | version (1.9.1) |\n');
  write(tmp, 'llms.txt', '- [package.json](./package.json) — version (1.8.0)\n');
  write(tmp, 'llms-full.txt', 'Version: 1.8.0\n');
  const r = health(tmp);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /FAIL \[version-drift\]/);
  assert.match(r.stdout, /AGENTS\.md mentions stale version\(s\): 1\.9\.1 on line\(s\) 1/);
  assert.match(r.stdout, /llms\.txt mentions stale version\(s\): 1\.8\.0 on line\(s\) 1/);
  assert.match(r.stdout, /llms-full\.txt mentions stale version\(s\): 1\.8\.0 on line\(s\) 1/);
});

test('health: version-drift fails on a stale version in context/task-state.md', () => {
  const tmp = fixture('1.11.0', null);
  write(tmp, 'context/task-state.md', '# Task State\n\nRelease v1.7.2: tag pushed.\n');
  const r = health(tmp);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(
    r.stdout,
    /context\/task-state\.md mentions stale version\(s\): 1\.7\.2 on line\(s\) 3/,
  );
});

test('health: version-drift passes when every restatement matches package.json', () => {
  const tmp = fixture('1.11.0', null);
  write(tmp, 'AGENTS.md', '| `package.json` | version (v1.11.0); Node.js ≥22.13 |\n');
  write(tmp, 'llms-full.txt', 'Version: v1.11.0\n');
  write(tmp, 'context/task-state.md', '# Task State\n\nRelease v1.11.0 done.\n');
  const r = health(tmp);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK  \[version-drift\]/);
});

// --- trend-sync ---------------------------------------------------------------

test('health: trend-sync fails when TREND.md differs from what the generator renders', () => {
  const tmp = fixture('1.0.0', null);
  fixtureScript(tmp, 'evals-staleness.js');
  write(tmp, 'CHANGELOG.md', '# Changelog\n\n## 1.0.0 (2026-01-15)\n');
  write(tmp, 'docs/evals/EVAL-01-form.md', '# EVAL-01: form\n');
  write(
    tmp,
    'docs/evals/results/EVAL-01-2026-01-05.md',
    [
      '---',
      'eval: EVAL-01',
      'date: 2026-01-05',
      'commit: 0123456789abcdef0123456789abcdef01234567',
      'agent: "fixture-agent"',
      'model: "fixture-model"',
      'validated_by: "fixture-human"',
      '---',
      '# Результат EVAL-01 — 2026-01-05',
      '',
      '- **Счёт**: 2/2',
      '',
    ].join('\n'),
  );
  write(tmp, 'docs/evals/TREND.md', '# Evals trend\n\ncommitted by hand\n');

  const stale = health(tmp, []);
  assert.equal(stale.status, 1, stale.stdout + stale.stderr);
  assert.match(stale.stdout, /FAIL \[trend-sync\].*run node scripts\/evals-staleness\.js --trend/);

  const gen = require(path.join(tmp, 'scripts', 'evals-staleness.js'));
  write(tmp, 'docs/evals/TREND.md', gen.renderTrend(tmp, gen.analyze(tmp)) + '\n');
  const fresh = health(tmp, []);
  assert.equal(fresh.status, 0, fresh.stdout + fresh.stderr);
  assert.match(fresh.stdout, /OK  \[trend-sync\]/);
});

test('health: trend-sync skips when there is no TREND.md to compare', () => {
  const tmp = fixture('1.0.0', null);
  const r = health(tmp, []);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /trend sync check skipped/);
  assert.doesNotMatch(r.stdout, /\[trend-sync\]/);
});

// --- docs-index ---------------------------------------------------------------

test('health: docs-index fails for a root document that is neither indexed nor a snapshot', () => {
  const tmp = fixture('1.0.0', null);
  write(tmp, 'docs/README.md', '# Documentation\n\n- [guide](GUIDE.md)\n');
  write(tmp, 'docs/GUIDE.md', '# guide\n');
  write(tmp, 'docs/ORPHAN.md', '# nobody links here\n');
  const r = health(tmp, []);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /FAIL \[docs-index\]/);
  assert.match(r.stdout, /ORPHAN\.md/);
  assert.doesNotMatch(r.stdout, /GUIDE\.md/);
});

test('health: docs-index accepts a document named as a snapshot by the documented patterns', () => {
  const tmp = fixture('1.0.0', null);
  write(tmp, 'docs/README.md', '# Documentation\n');
  for (const name of [
    'REPORT-P9.md',
    'HARDENING-P10.2.md',
    'NOTES-V2-3.md',
    'THING-V2.md',
    'SOMETHING-AUDIT.md',
    'FAIF-AGENT-001-VERIFICATION-REPORT.md',
    'IMPROVEMENT-PLAN.md',
    'AUDIT-PLAN-REMAINING.md',
    'markdownlint-tech-debt-task.md',
  ])
    write(tmp, `docs/${name}`, '# snapshot\n');
  const r = health(tmp, []);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK  \[docs-index\]/);
});

// --- llms-counts --------------------------------------------------------------

test('health: llms-counts fails when llms.txt quotes a layer size MANIFEST.json contradicts', () => {
  const tmp = fixture('1.0.0', null);
  write(
    tmp,
    'MANIFEST.json',
    JSON.stringify({ version: '1.0.0', content: { skills: 334, rules: 57 } }, null, 2) + '\n',
  );
  const line = (n) => `- [skills/README.md](./skills/README.md) — skills index (${n}).\n`;
  write(tmp, 'llms.txt', line(274));
  write(
    tmp,
    'llms-full.txt',
    '- [rules/README.md](./rules/README.md) — always-on guidance (57).\n',
  );

  const stale = health(tmp, []);
  assert.equal(stale.status, 1, stale.stdout + stale.stderr);
  assert.match(stale.stdout, /FAIL \[llms-counts\]/);
  assert.match(stale.stdout, /llms\.txt: skills\/ \(274\) != MANIFEST\.json \(334\)/);

  write(tmp, 'llms.txt', line(334));
  const fresh = health(tmp, []);
  assert.equal(fresh.status, 0, fresh.stdout + fresh.stderr);
  assert.match(fresh.stdout, /OK  \[llms-counts\].*2 claim\(s\)/);
});

test('health: llms-counts skips when the LLM index quotes no layer size', () => {
  const tmp = fixture('1.0.0', null);
  write(
    tmp,
    'MANIFEST.json',
    JSON.stringify({ version: '1.0.0', content: { skills: 334 } }, null, 2) + '\n',
  );
  write(tmp, 'llms.txt', '- [skills/CONTRACT.md](./skills/CONTRACT.md) — capability contract.\n');
  const r = health(tmp, []);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /LLM index counts check skipped/);
});
