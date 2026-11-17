// Integration tests for FAIF adapter-registry.js (canonical adapter identity).
// Zero-dependency, built on Node's built-in node:test.
const assert = require('node:assert/strict');
const test = require('node:test');
const registry = require('../../adapter-registry');

test('adapter-registry: all expected adapters are registered', () => {
  const ids = registry.ADAPTER_IDS;
  assert.ok(ids.includes('cline'), 'cline adapter registered');
  assert.ok(ids.includes('claude'), 'claude adapter registered');
  assert.ok(ids.includes('cursor'), 'cursor adapter registered');
  assert.ok(ids.includes('codex'), 'codex adapter registered');
  assert.ok(ids.includes('gemini'), 'gemini adapter registered');
  assert.ok(ids.includes('copilot'), 'copilot adapter registered');
  assert.ok(ids.includes('zcode'), 'zcode adapter registered');
});

test('adapter-registry: get returns correct descriptors', () => {
  const cline = registry.get('cline');
  assert.equal(cline.id, 'cline');
  assert.equal(cline.name, 'Cline');
  assert.equal(cline.adapterRoot, '.cline');

  const codex = registry.get('codex');
  assert.equal(codex.id, 'codex');
  assert.equal(codex.name, 'Codex CLI');
  assert.equal(codex.adapterRoot, '.agents/framework');
});

test('adapter-registry: get returns null for unknown adapter', () => {
  assert.equal(registry.get('nonexistent'), null);
});

test('adapter-registry: isAdapter returns true for known adapters', () => {
  assert.ok(registry.isAdapter('cline'));
  assert.ok(registry.isAdapter('copilot'));
  assert.ok(!registry.isAdapter('nonexistent'));
});

test('adapter-registry: views are derived and consistent', () => {
  const agents = registry.agentsView();
  const specs = registry.specsView();
  const roots = registry.defaultRootsView();
  const labels = registry.labelsView();
  const rootsList = registry.adapterRootsView();

  for (const id of registry.ADAPTER_IDS) {
    assert.ok(agents[id], `agentsView missing ${id}`);
    assert.ok(specs[id], `specsView missing ${id}`);
    assert.ok(roots[id], `defaultRootsView missing ${id}`);
    assert.ok(labels[id], `labelsView missing ${id}`);
    assert.equal(agents[id].name, labels[id], `name mismatch for ${id}`);
  }

  assert.ok(rootsList.includes('.cline'), '.cline root present');
  assert.ok(rootsList.includes('.claude'), '.claude root present');
  assert.ok(rootsList.includes('.cursor'), '.cursor root present');
  assert.ok(rootsList.includes('.gemini'), '.gemini root present');
  assert.ok(rootsList.includes('.agents'), '.agents root present');
  assert.ok(rootsList.includes('.github'), '.github root present');
  assert.ok(rootsList.includes('.zcode'), '.zcode root present');
});

test('adapter-registry: layersView returns per-adapter layer overrides', () => {
  const clineLayers = registry.layersView('cline');
  assert.ok(clineLayers.policies, 'cline has policies layer override');
  assert.equal(clineLayers.policies, 'rules/policies');

  const copilotLayers = registry.layersView('copilot');
  assert.equal(Object.keys(copilotLayers).length, 0, 'copilot has no layer overrides');
});

test('adapter-registry: skipLayersPerProject returns per-adapter skip lists', () => {
  assert.deepEqual(registry.skipLayersPerProject('cline'), ['skills']);
  assert.deepEqual(registry.skipLayersPerProject('cursor'), ['skills']);
  assert.deepEqual(registry.skipLayersPerProject('zcode'), ['skills']);
  assert.deepEqual(registry.skipLayersPerProject('copilot'), []);
});
