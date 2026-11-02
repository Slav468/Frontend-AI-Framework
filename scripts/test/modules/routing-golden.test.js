// scripts/test/modules/routing-golden.test.js
// Golden dataset routing test
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, routeTask, ROOT } = require('./helpers.js');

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

test('routing-golden.json has minimum 8 negative tasks', () => {
    const data = fs.readFileSync(GOLDEN_FILE, 'utf8');
    const tasks = JSON.parse(data);
    const negativeCount = tasks.filter(
        (t) => t.expect.primary === '' && t.expect.triggersInclude.length === 0,
    ).length;
    assert.ok(negativeCount >= 8, `must have at least 8 negative tasks, got ${negativeCount}`);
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
    ]);
    for (const task of tasks) {
        for (const trigger of task.expect.triggersInclude) {
            assert.ok(validTriggers.has(trigger), `non-existing trigger: ${trigger}`);
        }
    }
});
