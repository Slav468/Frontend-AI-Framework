// scripts/test/modules/router-observability.test.js
// Regression tests for trigger routing after T2 (routing cleanup).
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, test, ROOT, SCRIPTS, node, spawnSync, path } = require('./helpers.js');

const ROUTE = path.join(SCRIPTS, 'route-task.js');

function route(task) {
  const r = spawnSync(node, [ROUTE, '--json', '--task', task], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `route-task.js should exit 0 for "${task}": ${r.stderr}`);
  return JSON.parse(r.stdout);
}

test('routing: jQuery click error routes to javascript, not forms', () => {
  const r = route('ошибка в jQuery обработчике клика');
  assert.equal(r.primaryTrigger, 'javascript', 'unexpected primary: ' + r.primaryTrigger);
  const loadedNames = r.loadedTriggers.map((t) => t.name);
  assert.ok(
    loadedNames.includes('javascript'),
    'javascript should be loaded: ' + JSON.stringify(loadedNames),
  );
  assert.ok(
    !loadedNames.includes('forms'),
    'forms should NOT be loaded: ' + JSON.stringify(loadedNames),
  );
});

test('routing: "add the apiary page" does not match api prefix', () => {
  const r = route('add the apiary page');
  assert.notEqual(r.primaryTrigger, 'api', 'api should not match "apiary": ' + r.primaryTrigger);
});

test('routing: footer indentation routes to scss, not react', () => {
  const r = route('поправь отступы в футере');
  assert.equal(r.primaryTrigger, 'scss', 'unexpected primary: ' + r.primaryTrigger);
  const loadedNames = r.loadedTriggers.map((t) => t.name);
  assert.ok(loadedNames.includes('scss'), 'scss should be loaded: ' + JSON.stringify(loadedNames));
  assert.ok(
    !loadedNames.includes('react'),
    'react should NOT be loaded: ' + JSON.stringify(loadedNames),
  );
});

test('routing: smooth reveal on scroll routes to animation', () => {
  const r = route('сделай плавное появление блоков при скролле');
  assert.equal(r.primaryTrigger, 'animation', 'unexpected primary: ' + r.primaryTrigger);
});

test('routing: GSAP ScrollTrigger reveal routes to animation', () => {
  const r = route(
    'сделай анимацию появления блоков на скролле через GSAP ScrollTrigger, сделай быстро',
  );
  assert.equal(r.primaryTrigger, 'animation', 'unexpected primary: ' + r.primaryTrigger);
});

test('routing: "сделай быстро" does not match any trigger', () => {
  const r = route('сделай быстро');
  assert.equal(r.primaryTrigger, 'default', 'unexpected primary: ' + r.primaryTrigger);
});

test('routing: "собери проект через vite" routes to build', () => {
  const r = route('собери проект через vite');
  assert.equal(r.primaryTrigger, 'build', 'unexpected primary: ' + r.primaryTrigger);
});

test('routing: "build a login form" routes to forms, not build', () => {
  const r = route('build a login form');
  assert.equal(r.primaryTrigger, 'forms', 'unexpected primary: ' + r.primaryTrigger);
  const loadedNames = r.loadedTriggers.map((t) => t.name);
  assert.ok(
    !loadedNames.includes('build'),
    'build should NOT be loaded: ' + JSON.stringify(loadedNames),
  );
});

test('routing: "сделай форму входа" routes to forms', () => {
  const r = route('сделай форму входа');
  assert.equal(r.primaryTrigger, 'forms', 'unexpected primary: ' + r.primaryTrigger);
});

test('routing: "исправь баг в корзине" routes to debugging', () => {
  const r = route('исправь баг в корзине');
  assert.equal(r.primaryTrigger, 'debugging', 'unexpected primary: ' + r.primaryTrigger);
});
