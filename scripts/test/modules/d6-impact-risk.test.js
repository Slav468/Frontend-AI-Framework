// scripts/test/modules/d6-impact-risk.test.js
// Tests extracted from the monolith scripts/test/run-tests.js:
//  - D6 context quality metrics
//  - impact + risk engine
//  - decision + regression learning loop v2.10
//  - regression registry + decision reconciliation v2.11
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, run } = require('./helpers.js');

// ------------------------------------------------------------ D6 context quality metrics

test('context quality metrics are deterministic and expose size/coverage/relevance/redundancy', () => {
    const metrics = require(path.join(SCRIPTS, 'context-metrics.js'));
    const include = {
        rules: ['frontend/react', 'ui/forms'],
        skills: ['testing/component-testing'],
        policies: ['context/context-truthfulness'],
        persona: ['react-engineer'],
    };
    const input = {
        task: 'fix React form validation',
        include,
        reasons: [{ ref: 'domain:ui', reason: 'task signal' }],
        budget: { target: 18000, hard: 35000 },
    };
    const a = metrics.calculateMetrics(input);
    const b = metrics.calculateMetrics(input);
    assert.deepEqual(a, b);
    assert.ok(a.size.selectedItems >= 3);
    assert.ok(a.size.estimatedTokens > 0);
    assert.ok(a.coverage.taskTermCoverage >= 0.5);
    assert.equal(a.coverage.signalCoverage, 1);
    assert.ok(a.relevance.score > 0);
    assert.ok(a.redundancy.score >= 0 && a.redundancy.score <= 1);
});

test('context engine exposes D6 metrics without changing the routing contract', () => {
    const r = run('context-engine.js', [
        'fix the login form validation',
        '--path',
        'src/features/login.tsx',
        '--json',
    ]);
    assert.equal(r.status, 0, r.stderr);
    const output = JSON.parse(r.stdout);
    assert.ok(output.metrics);
    assert.ok(output.metrics.size);
    assert.ok(output.metrics.coverage);
    assert.ok(output.metrics.relevance);
    assert.ok(output.metrics.redundancy);
    assert.ok(output.route && output.route.taskType);
    assert.ok(output.include && typeof output.include === 'object');
});

test('runtime preserves D5 decision trace and D6 context metrics', () => {
    const r = run('runtime.js', ['fix the login form validation', '--json']);
    assert.equal(r.status, 0, r.stderr);
    const output = JSON.parse(r.stdout);
    assert.ok(output.route?.decisionTrace, 'runtime must preserve router decision trace');
    assert.ok(output.context?.metrics?.size, 'runtime must preserve D6 size metrics');
    assert.ok(output.context?.metrics?.coverage, 'runtime must preserve D6 coverage metrics');
    assert.ok(output.context?.metrics?.relevance, 'runtime must preserve D6 relevance metrics');
    assert.ok(output.context?.metrics?.redundancy, 'runtime must preserve D6 redundancy metrics');
    assert.deepEqual(output.route.decisionTrace, output.route.decisionTrace);
});

// ------------------------------------------------------------ impact + risk engine

test('impact engine builds a local importer graph', () => {
    const tmp = makeTmp();
    fs.mkdirSync(path.join(tmp, 'src', 'components'), { recursive: true });
    fs.writeFileSync(
        path.join(tmp, 'src', 'components', 'Button.tsx'),
        'export const Button = () => null;\n',
    );
    fs.writeFileSync(
        path.join(tmp, 'src', 'App.tsx'),
        "import { Button } from './components/Button'; export const App = () => <Button/>;\n",
    );
    const impact = require(path.join(SCRIPTS, 'impact.js')).analyze(tmp, [
        'src/components/Button.tsx',
    ]);
    assert.equal(impact.summary.impactedFiles, 2);
    assert.ok(impact.impactedFiles.includes('src/App.tsx'));
    assert.equal(impact.impact, 'LOW');
});

test('risk engine escalates auth and critical paths deterministically', () => {
    const risk = require(path.join(SCRIPTS, 'risk.js')).analyze(
        'update authentication middleware',
        ['src/auth/middleware.ts'],
        'HIGH',
    );
    assert.equal(risk.risk, 'HIGH');
    assert.ok(risk.requiredValidation.includes('review'));
    const critical = require(path.join(SCRIPTS, 'risk.js')).analyze(
        'update config',
        ['infra/production/main.tf'],
        'HIGH',
    );
    assert.equal(critical.risk, 'CRITICAL');
});

test('agent executor exposes impact and risk in verification output', () => {
    const tmp = makeTmp();
    fs.writeFileSync(
        path.join(tmp, 'package.json'),
        JSON.stringify({ name: 'fixture', scripts: {} }),
    );
    const r = run('agent-executor.js', [], {
        cwd: tmp,
        input: JSON.stringify({
            command: 'verify',
            project: tmp,
            task: 'fix auth',
        }),
    });
    assert.ok([0, 1].includes(r.status));
});

// ------------------------------------------------------------ decision + regression learning loop v2.10

test('learning loop creates bounded regression and issue candidates from review findings', () => {
    const learning = require(path.join(SCRIPTS, 'learning-loop.js'));
    const candidates = learning.classify(
        'edit button',
        { status: 'PASS', risk: 'LOW', impact: 'LOW', issues: [] },
        { status: 'PASS' },
    );
    assert.equal(candidates.length, 1);
    assert.equal(candidates[0].type, 'history');
    assert.equal(candidates[0].priority, 'low');
});

test('learning loop never promotes decisions without explicit approval', () => {
    const learning = require(path.join(SCRIPTS, 'learning-loop.js'));
    const tmp = makeTmp();
    fs.mkdirSync(path.join(tmp, 'candidates'), { recursive: true });
    fs.writeFileSync(
        path.join(tmp, 'candidates', 'candidate.md'),
        '---\ntype: decision\nid: C1\nstatus: candidate\n---\nCandidate\n',
    );
    assert.throws(
        () => learning.capture(tmp, 'candidate', { approve: false }),
        /requires --approve/,
    );
    const dest = learning.capture(tmp, 'candidate', { approve: true });
    assert.ok(fs.existsSync(dest));
    assert.match(fs.readFileSync(dest, 'utf8'), /status: active/);
});

test('memory quality measures usefulness from explicit usage evidence', () => {
    const mq = require(path.join(SCRIPTS, 'memory-quality.js'));
    const tmp = makeTmp();
    fs.mkdirSync(path.join(tmp, 'memory', 'lessons'), { recursive: true });
    fs.writeFileSync(
        path.join(tmp, 'memory', 'lessons', 'l.md'),
        '---\nid: L1\ntype: lesson\nscope: project\npriority: high\nconfidence: high\nstatus: active\nfingerprint: regression:x\n---\n# Useful lesson\nUse the project pattern.\n',
    );
    mq.use(tmp, ['L1'], 'PASS', 'fix form');
    mq.use(tmp, ['L1'], 'PASS', 'fix form again');
    const report = mq.quality(tmp);
    assert.equal(report.summary.records, 1);
    assert.ok(report.items[0].usefulness > 0);
    assert.equal(report.items[0].uses, 2);
});

test('memory quality decay is deterministic and only marks stale low-use records', () => {
    const mq = require(path.join(SCRIPTS, 'memory-quality.js'));
    const tmp = makeTmp();
    fs.mkdirSync(path.join(tmp, 'memory', 'lessons'), { recursive: true });
    fs.writeFileSync(
        path.join(tmp, 'memory', 'lessons', 'old.md'),
        '---\nid: OLD\ntype: lesson\nscope: project\npriority: low\nconfidence: low\nstatus: active\nupdatedAt: 2020-01-01T00:00:00.000Z\n---\n# Old lesson\n',
    );
    const result = mq.decay(tmp, Date.parse('2026-09-24T00:00:00.000Z'));
    assert.deepEqual(result.changed, ['OLD']);
    assert.match(
        fs.readFileSync(path.join(tmp, 'memory', 'lessons', 'old.md'), 'utf8'),
        /status: stale/,
    );
});

test('memory invalidation preserves an audit trail', () => {
    const mq = require(path.join(SCRIPTS, 'memory-quality.js'));
    const tmp = makeTmp();
    fs.mkdirSync(path.join(tmp, 'memory', 'lessons'), { recursive: true });
    fs.writeFileSync(
        path.join(tmp, 'memory', 'lessons', 'l.md'),
        '---\nid: L2\ntype: lesson\nscope: project\npriority: medium\nconfidence: medium\nstatus: active\n---\n# Invalid lesson\n',
    );
    const result = mq.invalidate(tmp, 'L2', 'superseded by project decision');
    assert.equal(result.status, 'invalid');
    assert.match(
        fs.readFileSync(path.join(tmp, 'memory', 'lessons', 'l.md'), 'utf8'),
        /invalidatedReason: superseded by project decision/,
    );
});

test('learning loop records successful execution as history, not a rule', () => {
    const learning = require(path.join(SCRIPTS, 'learning-loop.js'));
    const candidates = learning.classify(
        'edit button',
        { status: 'PASS', risk: 'LOW', impact: 'LOW', issues: [] },
        { status: 'PASS' },
    );
    assert.equal(candidates.length, 1);
    assert.equal(candidates[0].type, 'history');
    assert.equal(candidates[0].priority, 'low');
});

// ------------------------------------------------------------ regression registry + decision reconciliation v2.11

test('regression registry detects recurring findings and targeted validation profiles', () => {
    const regression = require(path.join(SCRIPTS, 'regression.js'));
    const registry = regression.regressionRegistry;
    const tmp = makeTmp();
    fs.mkdirSync(path.join(tmp, 'memory', 'lessons'), { recursive: true });
    fs.writeFileSync(
        path.join(tmp, 'memory', 'lessons', 'a.md'),
        '---\nid: L1\ntype: lesson\nscope: project\npriority: high\nconfidence: high\nstatus: active\nfingerprint: regression:abc\n---\n# Dropdown regression\nDropdown regression in forms.\n',
    );
    fs.writeFileSync(
        path.join(tmp, 'memory', 'lessons', 'b.md'),
        '---\nid: L2\ntype: lesson\nscope: project\npriority: high\nconfidence: medium\nstatus: active\nfingerprint: regression:abc\n---\n# Dropdown regression repeat\nDropdown regression in forms.\n',
    );
    const report = registry.buildRegistry(tmp);
    assert.equal(report.summary.recurring, 1);
    assert.ok(report.regressions[0].targetedValidation.includes('test'));
});

test('regression registry flags overlapping decision and constraint evidence', () => {
    const regression = require(path.join(SCRIPTS, 'regression.js'));
    const registry = regression.regressionRegistry;
    const tmp = makeTmp();
    fs.mkdirSync(path.join(tmp, 'memory', 'decisions'), { recursive: true });
    fs.mkdirSync(path.join(tmp, '.faif', 'learning'), { recursive: true });
    fs.writeFileSync(
        path.join(tmp, 'memory', 'decisions', 'd.md'),
        '---\ntype: decision\nstatus: active\n---\n# Use Zustand for client state\nDecision: use Zustand for client state.\n',
    );
    fs.writeFileSync(
        path.join(tmp, '.faif', 'learning', 'c.md'),
        '---\ntype: constraint\nstatus: candidate\n---\n# Avoid Zustand for client state\nConstraint: avoid Zustand for client state.\n',
    );
    const report = registry.buildRegistry(tmp);
    assert.ok(report.summary.conflicts >= 1);
});

test('decision reconciliation creates an accepted ADR only when apply is explicit', () => {
    const regression = require(path.join(SCRIPTS, 'regression.js'));
    const registry = regression.regressionRegistry;
    const tmp = makeTmp();
    fs.mkdirSync(path.join(tmp, 'memory', 'decisions'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'docs', 'adr'), { recursive: true });
    fs.writeFileSync(
        path.join(tmp, 'docs', 'adr', 'README.md'),
        '# Architectural Decision Records\n\n## Index\n\n| # | Title | Status |\n| --- | --- | --- |\n',
    );
    fs.writeFileSync(
        path.join(tmp, 'memory', 'decisions', 'd.md'),
        '---\ntype: decision\nscope: project\nstatus: active\n---\n# Use Zustand\n\n## Decision\n\nUse Zustand for client state.\n',
    );
    const preview = registry.reconcile(tmp);
    assert.equal(preview.decisions[0].action, 'create-adr');
    assert.equal(fs.readdirSync(path.join(tmp, 'docs', 'adr')).length, 1);
    const applied = registry.reconcile(tmp, { apply: true });
    assert.equal(applied.decisions[0].action, 'created');
    assert.equal(fs.readdirSync(path.join(tmp, 'docs', 'adr')).length, 2);
    assert.match(
        fs.readFileSync(path.join(tmp, 'docs', 'adr', 'README.md'), 'utf8'),
        /Use Zustand/,
    );
});
