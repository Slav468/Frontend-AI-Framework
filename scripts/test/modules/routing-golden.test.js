// scripts/test/modules/routing-golden.test.js
// Golden dataset routing test
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS } = require('./helpers.js');

const GOLDEN_FILE = path.join(ROOT, 'docs', 'eval-tasks', 'routing-golden.json');

test('routing-golden.json file exists and is valid JSON', () => {
  const content = fs.readFileSync(GOLDEN_FILE, 'utf8');
  const data = JSON.parse(content);
  assert.ok(Array.isArray(data), 'routing-golden.json must be an array');
  assert.ok(data.length >= 40, `must have at least 40 tasks, got ${data.length}`);
});

test('routing-golden.json has required fields per task', () => {
  const data = fs.readFileSync(GOLDEN_FILE, 'utf8');
  const tasks = JSON.parse(data);
  for (const task of tasks) {
    assert.ok(task.id, 'task must have id');
    assert.ok(task.lang, 'task must have lang');
    assert.ok(task.task, 'task must have task');
    assert.ok(task.expect, 'task must have expect');
    const expect = task.expect;
    assert.ok(expect.primary, 'expect must have primary');
    assert.ok(Array.isArray(expect.triggersInclude), 'expect must have triggersInclude array');
    assert.ok(Array.isArray(expect.skillsInclude), 'expect must have skillsInclude array');
    assert.ok(Array.isArray(expect.skillsExclude), 'expect must have skillsExclude array');
    assert.ok(expect.maxTokens, 'expect must have maxTokens');
  }
});

test('routing-golden.json has balanced RU/EN languages', () => {
  const data = fs.readFileSync(GOLDEN_FILE, 'utf8');
  const tasks = JSON.parse(data);
  const ruCount = tasks.filter((t) => t.lang === 'RU').length;
  const enCount = tasks.filter((t) => t.lang === 'EN').length;
  assert.ok(ruCount >= 20, `must have at least 20 RU tasks, got ${ruCount}`);
  assert.ok(enCount >= 20, `must have at least 20 EN tasks, got ${enCount}`);
});

test('routing-golden.json has minimum 6 negative tasks', () => {
  const data = fs.readFileSync(GOLDEN_FILE, 'utf8');
  const tasks = JSON.parse(data);
  const negativeCount = tasks.filter((t) => t.expect.triggersInclude.length === 0).length;
  // Was 8, but two of the old "negative" rows (#37/#40 — README docs updates)
  // carried a copy-pasted `scss` primary while their texts legitimately route
  // to `context`; they now carry that real expectation instead of padding the
  // negative count.
  assert.ok(negativeCount >= 6, `must have at least 6 negative tasks, got ${negativeCount}`);
});

test('routing-golden.json covers required skill categories', () => {
  const data = fs.readFileSync(GOLDEN_FILE, 'utf8');
  const tasks = JSON.parse(data);
  const skillCategories = new Set();
  for (const task of tasks) {
    for (const skill of [...task.expect.skillsInclude, ...task.expect.skillsExclude]) {
      const category = skill.split('/')[0];
      skillCategories.add(category);
    }
  }
  const requiredCategories = [
    'scss',
    'ui',
    'react',
    'forms',
    'accessibility',
    'debugging',
    'performance',
    'security',
    'seo',
    'git',
    'testing',
    'review',
    'refactoring',
  ];
  for (const cat of requiredCategories) {
    assert.ok(skillCategories.has(cat), `must cover category: ${cat}`);
  }
});

test('routing-golden.json has no tasks with non-existing triggers', () => {
  const data = fs.readFileSync(GOLDEN_FILE, 'utf8');
  const tasks = JSON.parse(data);
  const validTriggers = new Set([
    'scss',
    'ui',
    'react',
    'forms',
    'accessibility',
    'debugging',
    'performance',
    'security',
    'seo',
    'git',
    'testing',
    'review',
    'refactoring',
    'clean-code',
    'context',
  ]);
  for (const task of tasks) {
    for (const trigger of task.expect.triggersInclude) {
      assert.ok(validTriggers.has(trigger), `non-existing trigger: ${trigger}`);
    }
  }
});

// The expectations above are only data; this is the test that keeps them true.
// It routes every golden task through the real scorer (in process, no spawn)
// and asserts the primary trigger the runtime would actually pick. This is
// what failed silently for RU texts before: «производительность» and «тесты»
// matched nothing because Cyrillic stems longer than 8 chars never prefix-
// matched, and «код-ревью» had no Russian keyword at all — the golden file
// said `performance`/`testing`/`review` while the router answered `default`
// or an unrelated trigger, and no test compared the two.
const rt = require(path.join(SCRIPTS, 'route-task.js'));

test('golden tasks route to their expected primary trigger', () => {
  const tasks = JSON.parse(fs.readFileSync(GOLDEN_FILE, 'utf8'));
  const triggers = fs
    .readdirSync(path.join(ROOT, 'triggers'))
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => rt.parseTrigger(f));
  for (const task of tasks) {
    const scored = triggers
      .map((t) => rt.scoreTrigger(t, task.task, []))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    const primary = scored[0]?.trigger.name || 'default';
    assert.equal(
      primary,
      task.expect.primary,
      `task #${task.id} (${task.lang}) routes to "${primary}", expected "${task.expect.primary}": ${task.task}`,
    );
  }
});
