// Integration tests for FAIF context-engine.js.
// Zero-dependency, built on Node's built-in node:test.
const assert = require('node:assert/strict');
const test = require('node:test');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const SCRIPT = path.join(__dirname, '../../context-engine.js');
const node = process.execPath;

function runContextEngine(args, opts = {}) {
  return spawnSync(
    node,
    [SCRIPT, ...args],
    {
      cwd: opts.cwd || path.join(__dirname, '../../../'),
      encoding: 'utf8',
      ...opts,
    }
  );
}

test('context-engine: rejects missing task', () => {
  const r = runContextEngine([]);
  assert.equal(r.status, 1);
  assert.ok(r.stderr.includes('Usage:'));
});

test('context-engine: returns JSON with --json flag', () => {
  const r = runContextEngine(['fix a bug in the login form', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.ok(out.task, 'task should be present');
  assert.ok(out.route, 'route should be present');
  assert.ok(out.repository, 'repository should be present');
  assert.ok(out.selected, 'selected should be present');
  assert.ok(out.include, 'include should be present');
  assert.ok(Array.isArray(out.selected), 'selected should be an array');
});

test('context-engine: classifies create task type', () => {
  const r = runContextEngine(['create a new react component', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.route.taskType, 'create');
});

test('context-engine: classifies debug task type', () => {
  const r = runContextEngine(['fix the login bug', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.route.taskType, 'debug');
});

test('context-engine: includes repository intelligence', () => {
  const r = runContextEngine(['review code', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.ok(out.repository, 'repository should be present');
  assert.ok(Array.isArray(out.repository.styling), 'styling should be an array');
  assert.ok(Array.isArray(out.repository.state), 'state should be an array');
  assert.ok(Array.isArray(out.repository.testing), 'testing should be an array');
});

test('context-engine: respects --project flag', () => {
  const r = runContextEngine(['fix a bug', '--project', '.', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.ok(out.task);
});

test('context-engine: respects --path flag', () => {
  const r = runContextEngine(['create a component', '--path', 'src/Button.tsx', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.deepEqual(out.files, ['src/Button.tsx']);
});
