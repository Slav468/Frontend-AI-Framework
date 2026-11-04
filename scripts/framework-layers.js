// framework-layers.js — the canonical set of layers an agent installation may
// copy. One source of truth: the installer contract validates manifest layer
// names against it, the adapter-registry test checks installer overrides
// against it, and a new layer is added here once rather than in three tables.
//
// This is deliberately NOT the content-inventory list used by count.js and
// build-coverage.js: those also count non-installable directories (templates,
// snippets, examples, prompts, docs, adapters) that no agent home ever holds.
const LAYERS = Object.freeze([
  'policies',
  'rules',
  'skills',
  'standards',
  'personas',
  'workflows',
  'playbooks',
  'checklists',
  'commands',
  'triggers',
  'context',
  'runtime',
]);

const LAYER_SET = Object.freeze(new Set(LAYERS));

module.exports = { LAYERS, LAYER_SET };
