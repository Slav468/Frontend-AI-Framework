// scripts/test/modules/benchmark-vanilla.test.js
// Tests for the vanilla-stack benchmark fixture gates.
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, test, ROOT, path, fs, spawnSync, node } = require('./helpers.js');

const FIXTURE = path.join(ROOT, 'benchmarks', 'fixture-vanilla');
const GATE = path.join(FIXTURE, 'gate.js');

function runGate(taskId, cwd = FIXTURE) {
  return spawnSync(node, [GATE, taskId], { cwd, encoding: 'utf8' });
}

test('benchmark vanilla: T1 passes on correct solution', () => {
  const r = runGate('T1');
  assert.equal(r.status, 0, `T1 gate should pass: ${r.stdout}`);
  assert.match(r.stdout, /T1: PASS/);
});

test('benchmark vanilla: T2 passes on correct solution', () => {
  const r = runGate('T2');
  assert.equal(r.status, 0, `T2 gate should pass: ${r.stdout}`);
  assert.match(r.stdout, /T2: PASS/);
});

test('benchmark vanilla: T3 passes on correct solution', () => {
  const r = runGate('T3');
  assert.equal(r.status, 0, `T3 gate should pass: ${r.stdout}`);
  assert.match(r.stdout, /T3: PASS/);
});

test('benchmark vanilla: T4 passes on correct solution', () => {
  const r = runGate('T4');
  assert.equal(r.status, 0, `T4 gate should pass: ${r.stdout}`);
  assert.match(r.stdout, /T4: PASS/);
});

test('benchmark vanilla: T1 fails on wrong solution (no ScrollTrigger)', () => {
  const jsFile = path.join(FIXTURE, 'src/pages/home/index.js');
  const original = fs.readFileSync(jsFile, 'utf8');
  try {
    // Remove ScrollTrigger import and usage
    let src = original
      .replace(/import gsap from 'gsap';\n/, '')
      .replace(/import ScrollTrigger from 'gsap\/ScrollTrigger';\n/, '')
      .replace(/gsap\.registerPlugin\(ScrollTrigger\);\n\n/, '')
      .replace(/\/\/ ScrollTrigger reveal-анимация[\s\S]*?\);/s, '');
    fs.writeFileSync(jsFile, src);
    const r = runGate('T1');
    assert.notEqual(r.status, 0, `T1 gate should fail on wrong solution`);
  } finally {
    fs.writeFileSync(jsFile, original);
  }
});

test('benchmark vanilla: T2 fails on wrong solution (!important in SCSS)', () => {
  const scssFile = path.join(FIXTURE, 'src/scss/blocks/button/button.scss');
  const original = fs.readFileSync(scssFile, 'utf8');
  try {
    let src = original.replace('background: #007bff;', 'background: #007bff !important;');
    fs.writeFileSync(scssFile, src);
    const r = runGate('T2');
    assert.notEqual(r.status, 0, `T2 gate should fail on wrong solution`);
  } finally {
    fs.writeFileSync(scssFile, original);
  }
});

test('benchmark vanilla: tasks-vanilla.json has 4 tasks with gates', () => {
  const tasks = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'benchmarks', 'tasks-vanilla.json'), 'utf8'),
  );
  assert.equal(tasks.tasks.length, 4, 'expected 4 tasks');
  for (const t of tasks.tasks) {
    assert.ok(t.id, `task must have id: ${JSON.stringify(t)}`);
    assert.ok(t.task, `task must have task text: ${JSON.stringify(t)}`);
    assert.ok(t.gate, `task must have gate: ${JSON.stringify(t)}`);
    assert.ok(['T1', 'T2', 'T3', 'T4'].includes(t.gate), `unknown gate ${t.gate} in ${t.id}`);
  }
});
