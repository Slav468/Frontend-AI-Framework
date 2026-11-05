// scripts/test/modules/always-on-budget.test.js
// Guards always-on-budget.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, path, test, SCRIPTS } = require('./helpers.js');
const { spawnSync } = require('node:child_process');

test('always-on-budget.js parses without errors', () => {
  const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'always-on-budget.js')], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('always-on-budget: all alwaysOn files exist', () => {
  const fs = require('fs');
  const routing = JSON.parse(
    fs.readFileSync(path.join(SCRIPTS, '..', '..', 'config', 'routing-v2.json'), 'utf8'),
  );
  const alwaysOn = routing.alwaysOn || [];
  const root = path.join(SCRIPTS, '..', '..');
  for (const ref of alwaysOn) {
    const file = path.join(root, ref + '.md');
    assert.ok(fs.existsSync(file), `always-on file missing: ${ref}.md`);
  }
});

test('always-on-budget: total within budget', () => {
  const fs = require('fs');
  const routing = JSON.parse(
    fs.readFileSync(path.join(SCRIPTS, '..', '..', 'config', 'routing-v2.json'), 'utf8'),
  );
  const alwaysOn = routing.alwaysOn || [];
  const budget = routing.alwaysOnBudgetTokens || 8000;
  const root = path.join(SCRIPTS, '..', '..');
  let totalTokens = 0;
  for (const ref of alwaysOn) {
    const file = path.join(root, ref + '.md');
    if (fs.existsSync(file)) {
      totalTokens += Math.ceil(fs.readFileSync(file, 'utf8').length / 4);
    }
  }
  assert.ok(
    totalTokens <= budget,
    `always-on layer uses ${totalTokens} tokens, exceeds budget of ${budget}`,
  );
});
