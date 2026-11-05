// Integration tests for FAIF version-resolver.js.
// Zero-dependency, built on Node's built-in node:test.
const assert = require('node:assert/strict');
const test = require('node:test');
const resolver = require('../../version-resolver');

test('version-resolver: detect returns manifest and lock', () => {
  const detected = resolver.detect(process.cwd());
  assert.ok(detected, 'detect should return result');
  assert.ok(detected.manifest, 'manifest should be present');
  assert.ok(detected.lock, 'lock should be present');
  assert.ok(typeof detected.packageManager === 'string', 'packageManager should be a string');
});

test('version-resolver: resolve returns structured result', () => {
  const result = resolver.resolve(process.cwd());
  assert.ok(result, 'resolve should return result');
  assert.ok(result.status, 'status should be present');
  assert.ok(result.technologies, 'technologies should be present');
  assert.ok(result.routing, 'routing should be present');
  assert.ok(Array.isArray(result.compatibility), 'compatibility should be an array');
  assert.ok(Array.isArray(result.conflicts), 'conflicts should be an array');
});

test('version-resolver: resolveTechnology returns resolution object', () => {
  const detected = resolver.detect(process.cwd());
  const baseline = resolver.loadBaseline();
  const spec = baseline?.technologies?.react || { ruleFamily: {} };
  const resolution = resolver.resolveTechnology('react', spec, detected);
  assert.ok(resolution.name, 'name should be present');
  assert.ok(typeof resolution.status === 'string', 'status should be a string');
  assert.ok(typeof resolution.confidence === 'string', 'confidence should be a string');
});

test('version-resolver: selectRuleFamily returns decision', () => {
  const spec = {
    ruleFamily: { byMajor: { 18: 'frontend/react-18', 19: 'frontend/react-19' }, generic: null },
  };
  const resolution = {
    major: 18,
    majorSource: 'declared',
    name: 'react',
    status: 'declared-only',
    confidence: 'medium',
  };
  const decision = resolver.selectRuleFamily(spec, resolution);
  assert.ok(decision.ruleFamily, 'ruleFamily should be present');
  assert.ok(typeof decision.status === 'string', 'status should be a string');
  assert.ok(typeof decision.reason === 'string', 'reason should be a string');
});

test('version-resolver: routeIncludes returns includes and decisions', () => {
  const result = resolver.routeIncludes(process.cwd(), ['rules/general/code-quality']);
  if (result) {
    assert.ok(Array.isArray(result.includes), 'includes should be an array');
    assert.ok(result.decisions, 'decisions should be present');
  } else {
    // No baseline installed is a valid state
    assert.ok(true, 'no baseline is acceptable');
  }
});

test('version-resolver: contextBlock returns compact projection', () => {
  const result = resolver.resolve(process.cwd());
  const block = resolver.contextBlock(result);
  assert.ok(block.status, 'status should be present');
  assert.ok(block.packageManager !== undefined, 'packageManager should be present');
  assert.ok(block.technologies, 'technologies should be present');
  assert.ok(block.routing, 'routing should be present');
});
