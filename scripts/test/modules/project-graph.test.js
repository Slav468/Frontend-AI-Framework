// scripts/test/modules/project-graph.test.js
// Guards project-graph.js — the generated project map must stay complete and
// resolvable: every include edge lands on a real node, no dangling refs.
const { assert, fs, path, test, ROOT, SCRIPTS } = require('./helpers.js');

const GRAPH_FILE = path.join(ROOT, 'docs', 'PROJECT-GRAPH.json');

test('project-graph.js parses without errors', () => {
  const r = require('node:child_process').spawnSync(
    process.execPath,
    ['--check', path.join(SCRIPTS, 'project-graph.js')],
    { encoding: 'utf8' },
  );
  assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('committed PROJECT-GRAPH.json is valid and populated', () => {
  const graph = JSON.parse(fs.readFileSync(GRAPH_FILE, 'utf8'));
  assert.equal(graph.schemaVersion, 1);
  assert.ok(graph.nodes.length >= 400, `nodes: ${graph.nodes.length}`);
  assert.ok(graph.edges.length >= 300, `edges: ${graph.edges.length}`);
  const triggers = graph.nodes.filter((n) => n.type === 'trigger');
  const skills = graph.nodes.filter((n) => n.type === 'skill');
  assert.ok(triggers.length >= 25, `triggers: ${triggers.length}`);
  assert.ok(skills.length >= 250, `skills: ${skills.length}`);
});

test('every include edge resolves to an existing node', () => {
  const graph = JSON.parse(fs.readFileSync(GRAPH_FILE, 'utf8'));
  const ids = new Set(graph.nodes.map((n) => n.id));
  const dangling = graph.edges.filter((e) => !ids.has(e.from) || !ids.has(e.to));
  assert.deepEqual(dangling, [], `dangling edges: ${JSON.stringify(dangling.slice(0, 5))}`);
});

test('no unresolved ref nodes — the map reflects real files', () => {
  const graph = JSON.parse(fs.readFileSync(GRAPH_FILE, 'utf8'));
  const refs = graph.nodes.filter((n) => n.type === 'ref');
  assert.deepEqual(refs, [], `unresolved refs: ${JSON.stringify(refs.slice(0, 5))}`);
});

test('skill nodes point at real files', () => {
  const graph = JSON.parse(fs.readFileSync(GRAPH_FILE, 'utf8'));
  const missing = graph.nodes
    .filter((n) => n.type === 'skill' && n.file)
    .filter((n) => !fs.existsSync(path.join(ROOT, n.file)));
  assert.deepEqual(missing, [], `missing skill files: ${JSON.stringify(missing.slice(0, 5))}`);
});

test('every trigger file is represented in the graph', () => {
  const graph = JSON.parse(fs.readFileSync(GRAPH_FILE, 'utf8'));
  const ids = new Set(graph.nodes.map((n) => n.id));
  const files = fs
    .readdirSync(path.join(ROOT, 'triggers'))
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => `trigger:${f.replace(/\.yaml$/, '')}`);
  const absent = files.filter((id) => !ids.has(id));
  assert.deepEqual(absent, [], `triggers missing from graph: ${absent.join(', ')}`);
});
