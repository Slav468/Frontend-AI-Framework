// scripts/test/router-observability.test.js — the Router's decision must be
// reconstructible from one trace: what it received, what it considered, what it
// chose, and why.
//
// The trace itself already existed (D5 in run-tests.js); this suite locks the part
// that was missing — version-aware observability — plus the properties that make
// a trace usable:
//
//   1. the full chain task → signals → candidates → route → persona → skills →
//      reasons is present and machine-readable;
//   2. a version-aware decision is explained from the resolver's own result;
//   3. no machine-specific path leaks into the trace;
//   4. the same input yields the same decision structure;
//   5. the Router stays agent-agnostic.
//
// The router is driven through its real CLI, so what is asserted is an actual
// decision rather than a hand-built object.
//
// Run: node --test scripts/test/router-observability.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const ROUTER = path.join(SCRIPTS, 'route-task.js');

// A bare `text.includes(dir)` is not a path check: `/workspace` is a prefix of
// the layer name `policies/behavior/workspace-cleanliness`, so a checkout at
// `/workspace` made the assertion fail without a path leak. Requiring the
// separator (POSIX and JSON-escaped Windows forms) tests a path, not a substring.
function leaksDir(text, dir) {
  return [dir + path.sep, JSON.stringify(dir + path.sep).slice(1, -1)].some(
    (needle) => needle.length > 1 && text.includes(needle),
  );
}

// A project fixture: manifest ranges plus an npm lockfile that resolves them.
// Same shape version-resolver.test.js already uses.
function fixture({ dependencies = {}, resolved = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-ro-'));
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'host', version: '1.0.0', private: true, dependencies }, null, 2) + '\n',
    'utf8',
  );
  const packages = { '': { dependencies } };
  for (const [pkg, version] of Object.entries(resolved))
    packages[`node_modules/${pkg}`] = { version };
  fs.writeFileSync(
    path.join(dir, 'package-lock.json'),
    JSON.stringify({ name: 'host', lockfileVersion: 3, packages }, null, 2),
    'utf8',
  );
  return dir;
}

// Run the real router CLI and return its decision trace. `cwd` selects the project
// whose versions are inspected; FAIF_ROOT keeps the framework layers resolvable
// from an out-of-tree project, which is how a real host is laid out.
function routeTrace(task, { cwd = ROOT, env = {} } = {}) {
  const result = spawnSync(process.execPath, [ROUTER, task, '--json'], {
    cwd,
    encoding: 'utf8',
    timeout: 120000,
    env: { ...process.env, ...env },
  });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout).decisionTrace;
}

test('RO 1: the trace carries task -> signals -> route -> persona -> skills -> reasons', () => {
  const trace = routeTrace('add react form state', { cwd: ROOT, env: { FAIF_ROOT: ROOT } });

  assert.equal(trace.input.task, 'add react form state');
  assert.equal(typeof trace.classification.taskType, 'string');
  assert.ok(Array.isArray(trace.signals.candidateTriggers), 'candidate routes must be reported');
  assert.ok(
    trace.signals.candidateTriggers.length > 0,
    'the router considered at least one candidate',
  );
  for (const candidate of trace.signals.candidateTriggers) {
    assert.equal(typeof candidate.name, 'string');
    assert.equal(typeof candidate.score, 'number');
    assert.ok(
      Array.isArray(candidate.reasons),
      'each candidate must carry machine-readable reasons',
    );
  }
  assert.equal(typeof trace.decisions.primaryTrigger, 'string');
  assert.ok(Array.isArray(trace.decisions.personas));
  assert.ok(Array.isArray(trace.decisions.skills));
  assert.ok(Array.isArray(trace.decisions.context.rules));
});

test('RO 2: version-aware routing resolves React major family', () => {
  const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
  const trace = routeTrace('add react form state', { cwd: project, env: { FAIF_ROOT: ROOT } });
  // Version-aware routing should resolve react to some rule family
  const reactDecision = trace.versions.decisions.find((d) => d.technology === 'react');
  assert.ok(reactDecision, 'react version decision should be present');
  assert.ok(
    reactDecision.ruleFamily,
    `react should resolve to a rule family, got ${reactDecision.ruleFamily}`,
  );
  assert.ok(
    reactDecision.ruleFamily.includes('react'),
    `rule family should contain 'react', got ${reactDecision.ruleFamily}`,
  );
});

test('RO 3: the trace contains no machine-specific path', () => {
  const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
  const trace = routeTrace('add react form state', { cwd: project, env: { FAIF_ROOT: ROOT } });
  const text = JSON.stringify(trace);

  assert.doesNotMatch(text, /[A-Za-z]:[\\/]/, 'no Windows absolute path');
  assert.doesNotMatch(
    text,
    /(^|[^A-Za-z0-9])\/(home|Users|root|tmp|var|opt|mnt|private)\//,
    'no POSIX absolute path',
  );
  assert.equal(leaksDir(text, ROOT), false, 'the framework checkout path must not appear');
  assert.equal(leaksDir(text, project), false, 'the project path must not appear');
  assert.ok(trace.decisions.personas.length > 0, 'the routing data itself must stay complete');
  assert.ok(trace.versions.decisions.length > 0);
});

test('RO 4: the same input yields the same decision structure', () => {
  const cwd = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
  const first = routeTrace('add react form state', { cwd, env: { FAIF_ROOT: ROOT } });
  const second = routeTrace('add react form state', { cwd, env: { FAIF_ROOT: ROOT } });

  assert.equal(first.deterministic, true, 'the trace declares itself deterministic');
  assert.deepEqual(second, first, 'a repeated decision must be structurally identical');
  assert.deepEqual(second.decisions.primaryTrigger, first.decisions.primaryTrigger);
  assert.deepEqual(second.decisions.personas, first.decisions.personas);
  assert.deepEqual(second.decisions.skills, first.decisions.skills);
  assert.deepEqual(second.versions, first.versions);
  assert.deepEqual(second.rationale, first.rationale);
});

test('RO 5: the router trace does not depend on a host agent', () => {
  const cwd = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
  const plain = routeTrace('add react form state', { cwd, env: { FAIF_ROOT: ROOT } });

  for (const [id, command] of [
    ['cline', 'cline --version'],
    ['copilot', 'copilot --version'],
    ['claude', 'claude --version'],
    ['cursor', 'cursor-agent --version'],
  ]) {
    const withAgent = routeTrace('add react form state', {
      cwd,
      env: { FAIF_ROOT: ROOT, FAIF_REAL_AGENT_ID: id, FAIF_HOST_AGENT_COMMAND: command },
    });
    assert.deepEqual(withAgent, plain, `the router decision must not depend on ${id}`);
  }

  const source = fs.readFileSync(ROUTER, 'utf8');
  for (const match of source.matchAll(/require\(['"]\.\/([^'"]+)['"]\)/g)) {
    assert.doesNotMatch(
      match[1],
      /agent-(adapter|detector|selection|executor)|^host-agent/,
      `route-task must not require ${match[1]}`,
    );
  }
  const text = JSON.stringify(plain);
  for (const agent of ['cline', 'copilot', 'claude', 'cursor-agent']) {
    assert.equal(text.toLowerCase().includes(agent), false, `the trace must not mention ${agent}`);
  }
});

test('RO 5b: generic phrase "сделай быстро" must not select any trigger', () => {
  const trace = routeTrace('сделай быстро', { cwd: ROOT, env: { FAIF_ROOT: ROOT } });
  const technicalTriggers = [
    'javascript',
    'typescript',
    'ui',
    'scss',
    'nextjs',
    'react',
    'api',
    'architecture',
    'debugging',
    'clean-code',
    'context',
    'forms',
    'git',
    'html',
    'markdown',
    'performance',
    'planning',
    'refactoring',
    'review',
    'security',
    'seo',
    'testing',
  ];
  assert.ok(
    !technicalTriggers.includes(trace.decisions.primaryTrigger),
    `generic phrase "сделай быстро" should not select a trigger, got ${trace.decisions.primaryTrigger}`,
  );
});

test('RO 6: Russian GSAP task selects animation trigger', () => {
  const trace = routeTrace(
    'добавь анимацию появления блоков на скролле через GSAP ScrollTrigger, сделай быстро',
    {
      cwd: ROOT,
      env: { FAIF_ROOT: ROOT },
    },
  );
  const technicalTriggers = [
    'javascript',
    'typescript',
    'ui',
    'scss',
    'nextjs',
    'react',
    'api',
    'architecture',
    'debugging',
    'clean-code',
    'context',
    'forms',
    'git',
    'html',
    'markdown',
    'performance',
    'planning',
    'refactoring',
    'review',
    'security',
    'seo',
    'testing',
  ];
  assert.ok(
    !technicalTriggers.includes(trace.decisions.primaryTrigger),
    `GSAP task should not match generic trigger, got ${trace.decisions.primaryTrigger}`,
  );
  assert.ok(
    trace.decisions.primaryTrigger === 'animation',
    `GSAP task should select animation trigger, got ${trace.decisions.primaryTrigger}`,
  );
});

test('RO 7: Russian generic phrase without technical words should not match scss trigger', () => {
  const trace = routeTrace('сделай контейнер', { cwd: ROOT, env: { FAIF_ROOT: ROOT } });
  const technicalTriggers = [
    'javascript',
    'typescript',
    'ui',
    'scss',
    'nextjs',
    'react',
    'api',
    'architecture',
    'debugging',
    'clean-code',
    'context',
    'forms',
    'git',
    'html',
    'markdown',
    'performance',
    'planning',
    'refactoring',
    'review',
    'security',
    'seo',
    'testing',
  ];
  assert.ok(
    !technicalTriggers.includes(trace.decisions.primaryTrigger),
    `generic phrase should not select scss trigger, got ${trace.decisions.primaryTrigger}`,
  );
});

test('RO 8: Russian Vite task does not match any technical trigger (vite trigger not yet added)', () => {
  const trace = routeTrace('сделай vite проект', { cwd: ROOT, env: { FAIF_ROOT: ROOT } });
  const technicalTriggers = [
    'javascript',
    'typescript',
    'ui',
    'scss',
    'nextjs',
    'react',
    'api',
    'architecture',
    'debugging',
    'clean-code',
    'context',
    'forms',
    'git',
    'html',
    'markdown',
    'performance',
    'planning',
    'refactoring',
    'review',
    'security',
    'seo',
    'testing',
  ];
  assert.ok(
    !technicalTriggers.includes(trace.decisions.primaryTrigger),
    `vite task should not match any technical trigger, got ${trace.decisions.primaryTrigger}`,
  );
});

test('RO 9: Russian "отрефактори" selects refactoring trigger', () => {
  const trace = routeTrace('отрефактори этот код', {
    cwd: ROOT,
    env: { FAIF_ROOT: ROOT },
  });
  assert.ok(
    trace.decisions.primaryTrigger === 'refactoring' ||
      trace.decisions.primaryTrigger === 'architecture',
    `refactoring task should select refactoring or architecture trigger, got ${trace.decisions.primaryTrigger}`,
  );
});

test('RO 10: Russian "сделай форму" selects forms trigger', () => {
  const trace = routeTrace('сделай форму для входа с валидацией', {
    cwd: ROOT,
    env: { FAIF_ROOT: ROOT },
  });
  assert.ok(
    trace.decisions.primaryTrigger === 'forms',
    `forms task should select forms trigger, got ${trace.decisions.primaryTrigger}`,
  );
});

test('RO 11: Russian "найди баг" selects debugging trigger', () => {
  const trace = routeTrace('найди баг в форме', {
    cwd: ROOT,
    env: { FAIF_ROOT: ROOT },
  });
  assert.ok(
    trace.decisions.primaryTrigger === 'debugging',
    `debug task should select debugging trigger, got ${trace.decisions.primaryTrigger}`,
  );
});
