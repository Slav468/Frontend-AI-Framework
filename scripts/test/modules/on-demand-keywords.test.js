// scripts/test/modules/on-demand-keywords.test.js
// On-demand skill activation must match keywords by word boundary, not by
// bare substring: "perf" inside "perfect" used to pull the performance
// audit into a pixel-perfect design task. Zero-dependency, node:test.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

const SCRIPTS = path.resolve(__dirname, '..', '..');
const ENGINE = path.join(SCRIPTS, 'context-engine.js');

function onDemandFor(task) {
  const r = spawnSync(process.execPath, [ENGINE, '--json', task], { encoding: 'utf8' });
  assert.equal(r.status, 0, `context-engine failed: ${r.stderr}`);
  return JSON.parse(r.stdout).skills.onDemand;
}

test('"perf" inside "perfect" does not activate the performance audit', () => {
  const got = onDemandFor('pixel perfect верстка по макету');
  assert.equal(
    got.includes('optimization/performance-audit'),
    false,
    `performance-audit wrongly activated for a design task: ${got}`,
  );
});

test('performance keywords still activate the performance audit', () => {
  assert.ok(
    onDemandFor('оптимизируй производительность страницы').includes(
      'optimization/performance-audit',
    ),
  );
  assert.ok(onDemandFor('медленно грузится страница').includes('optimization/performance-audit'));
});

test('e2e keywords activate the playwright skill', () => {
  assert.ok(onDemandFor('нужен e2e тест checkout flow').includes('testing/e2e-playwright'));
});
