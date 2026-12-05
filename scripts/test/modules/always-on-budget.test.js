// scripts/test/modules/always-on-budget.test.js
// Guards always-on-budget.js against regression
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, path, test, SCRIPTS, ROOT } = require('./helpers.js');
const { spawnSync } = require('node:child_process');

test('always-on-budget.js parses without errors', () => {
  const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'always-on-budget.js')], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('always-on-budget: all alwaysOn files exist', () => {
  const fs = require('fs');
  const routing = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'routing-v2.json'), 'utf8'));
  const alwaysOn = routing.alwaysOn || [];
  const root = ROOT;
  for (const ref of alwaysOn) {
    const file = path.join(root, ref + '.md');
    assert.ok(fs.existsSync(file), `always-on file missing: ${ref}.md`);
  }
});

test('always-on-budget: total within budget', () => {
  const fs = require('fs');
  const routing = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'routing-v2.json'), 'utf8'));
  const alwaysOn = routing.alwaysOn || [];
  const budget = routing.alwaysOnBudgetTokens || 8000;
  const root = ROOT;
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

// The production gate is the one always-on rule whose loss is silent: an agent
// that no longer requires an explicit human "yes" still passes every gate. The
// markers below are the load-bearing phrases — editing them out must fail here.
test('the production policy keeps its production-gate markers', () => {
  const fs = require('fs');
  const body = fs.readFileSync(
    path.join(ROOT, 'policies', 'production', 'production-policy.md'),
    'utf8',
  );
  const markers = [
    [/## Production gate/, 'the Production gate section'],
    [/only after an explicit human "yes" in the current chat/, 'the confirmation rule'],
    [/earlier approval are not a/, 'the non-confirmations (task text, silence, past approval)'],
    [/do only what that message agreed to/, 'the scope-after-yes rule'],
    [/changed target or\s*\nhost means asking again/, 'the re-ask rule'],
    [/read-only by default/, 'the read-only default'],
    [/Never\s*\nprint, commit, or ask in chat for secrets/, 'the secrets rule'],
  ];
  for (const [re, what] of markers) {
    assert.ok(re.test(body), `policies/production/production-policy.md lost ${what}`);
  }
});
