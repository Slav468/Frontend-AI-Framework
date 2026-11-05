// Integration tests for FAIF route-task.js routing.
// Zero-dependency, built on Node's built-in node:test.
const assert = require('node:assert/strict');
const test = require('node:test');
const route = require('../../route-task');

test('route: classifyTask identifies create tasks', () => {
  assert.equal(route.classifyTask('create a new component'), 'create');
  assert.equal(route.classifyTask('add a new feature'), 'create');
  assert.equal(route.classifyTask('создай кнопку'), 'create');
  assert.equal(route.classifyTask('fix the login bug'), 'debug');
  assert.equal(route.classifyTask('рефакторинг кода'), 'refactor');
  assert.equal(route.classifyTask('review the code'), 'review');
});

test('route: scoreTrigger returns path and keyword evidence', () => {
  const trigger = route.parseTrigger('react.yaml');
  const score = route.scoreTrigger(trigger, 'Create a React component', [
    'src/components/Button.tsx',
  ]);
  assert.ok(score.score > 0, 'react trigger should score for React task');
  assert.ok(
    score.reasons.some((r) => r.startsWith('path:')),
    'should have path evidence',
  );
});

test('route: complexityForTask returns valid levels', () => {
  assert.equal(route.complexityForTask('fix a typo'), 'normal');
  assert.equal(route.complexityForTask('migrate the entire architecture to Next.js'), 'high');
});

test('route: resolveVersionRules returns array for version string', () => {
  const result = route.resolveVersionRules('react', '18.2.0');
  assert.ok(Array.isArray(result), 'should return array');
  assert.ok(result.length > 0, 'should not be empty');
});

test('route: resolveVersionRouting returns routing decisions', () => {
  const result = route.resolveVersionRouting(process.cwd(), ['frontend/react-18']);
  assert.ok(Array.isArray(result.includes), 'should return includes array');
  assert.ok(result.decisions, 'should return decisions object');
  assert.ok(result.decisions.react, 'should have react decision');
});
