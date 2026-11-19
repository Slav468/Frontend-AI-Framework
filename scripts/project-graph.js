#!/usr/bin/env node
// project-graph.js — build the full project map for AI consumption.
//
// Emits two artifacts, both committed:
//   docs/PROJECT-GRAPH.json — machine-readable graph (nodes + typed edges)
//   docs/PROJECT-MAP.md     — human/agent-readable map with a mermaid view
//
// The graph covers the content layers and their wiring: triggers -> include
// sets (policies, skills, personas, workflows, commands, rules, standards,
// playbooks), skill -> rule composes/requires, and the always-on policies
// from config/routing-v2.json. Regenerate after content changes:
//   npm run project:graph
//
// Node ids are namespaced by type ("trigger:behavior", "skill:ui/theme-factory",
// "policy:behavior/task-checkpoint") so ids are unique across layers and stable
// across regenerations. Include references that resolve to no file become
// "ref:<raw>" external nodes instead of dangling — the graph never breaks on a
// typo, it records one.

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TRIGGER_DIR = path.join(ROOT, 'triggers');

const { parseInclude, fileTokens } = require('./shared/layout-parse');
const { parseTrigger } = require('./route-task');

// Layer directory map shared by the include resolvers. Mirrors the section
// names used in trigger `include:` blocks and the roots they resolve to.
const LAYERS = {
  policies: 'policies',
  rules: 'rules',
  skills: 'skills',
  standards: 'standards',
  personas: 'personas',
  workflows: 'workflows',
  playbooks: 'playbooks',
  commands: 'commands',
  context: 'context',
};

const LAYER_DIRS = Object.fromEntries(
  Object.entries(LAYERS).map(([section, dir]) => [section, path.join(ROOT, dir)]),
);

// Include sections that resolve against a layer directory, in resolver order.
const SECTION_ROOTS = {
  policies: 'policies',
  rules: 'rules',
  skills: 'skills',
  standards: 'standards',
  personas: 'personas',
  workflows: 'workflows',
  commands: 'commands',
};

function listFiles(dir, ext, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) listFiles(p, ext, acc);
    else if (name.endsWith(ext)) acc.push(path.relative(ROOT, p).split(path.sep).join('/'));
  }
  return acc;
}

// Section names as they appear in trigger include blocks, normalized (some
// triggers use the singular "persona") to the layer directory name, plus the
// singular node type each section resolves to.
const SECTION_DIRS = {
  policies: 'policies',
  rules: 'rules',
  skills: 'skills',
  standards: 'standards',
  persona: 'personas',
  personas: 'personas',
  workflows: 'workflows',
  commands: 'commands',
  playbooks: 'playbooks',
  context: 'context',
};

const SECTION_NODE_TYPE = {
  policies: 'policy',
  rules: 'rule',
  skills: 'skill',
  standards: 'standard',
  persona: 'persona',
  personas: 'persona',
  workflows: 'workflow',
  commands: 'command',
  playbooks: 'playbook',
  context: 'context',
};

// Canonical reference for a resolved repo-relative file: the layer prefix and
// the extension are stripped, so node ids stay stable across regenerations
// ("policy:behavior/task-checkpoint", not "policy:...md").
function canonical(section, rel) {
  const layer = SECTION_DIRS[section];
  if (!layer) return rel.replace(/\\/g, '/').replace(/\.md$/, '');
  const norm = rel.replace(/\\/g, '/');
  const prefix = layer + '/';
  return norm.startsWith(prefix)
    ? norm.slice(prefix.length).replace(/\.md$/, '')
    : norm.replace(/\.md$/, '');
}

// Resolve an include reference to a repo-relative file. Trigger includes are
// inconsistent about the .md suffix (some carry it, some don't), so the
// resolver is suffix-agnostic: it strips a trailing .md and tries both
// spellings. Candidates are repo-relative on purpose: joining them with an
// absolute ROOT would corrupt them on Windows (path.join drops everything
// before an absolute second argument).
function resolveRef(section, ref) {
  const layer = SECTION_DIRS[section];
  if (!layer) return null;
  const base = ref.replace(/\.md$/, '');
  const candidates = [
    path.join(layer, base + '.md'),
    path.join(layer, base),
    path.join(layer, base, 'README.md'),
  ];
  for (const c of candidates) {
    const rel = c.replace(/\\/g, '/');
    if (fs.existsSync(path.join(ROOT, rel))) return rel;
  }
  return null;
}

// Minimal frontmatter reader for skill files: the fields the graph needs
// (tier, category, composes, requires) without a full YAML parser.
function skillMeta(file) {
  const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const end = text.indexOf('---', 3);
  const fm = text.startsWith('---') && end !== -1 ? text.slice(4, end) : '';
  const pick = (re) => {
    const m = fm.match(re);
    return m ? m[1].trim() : null;
  };
  return {
    file,
    category: pick(/^category:\s*(.+)$/m),
    tier: pick(/^tier:\s*(\S+)/m),
    composes: [...fm.matchAll(/- (rules\/[^\s'"]+)/g)].map((m) => m[1]),
    requires: [...fm.matchAll(/- (rules\/[^\s'"]+)/g)].map((m) => m[1]),
  };
}

function build() {
  const nodes = new Map();
  const edges = [];
  const addNode = (id, type, attrs = {}) => {
    if (!nodes.has(id)) nodes.set(id, { id, type, ...attrs });
    return nodes.get(id);
  };
  const addEdge = (from, to, type) => edges.push({ from, to, type });

  // --- triggers and their include wiring ---
  const routing = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'routing-v2.json'), 'utf8'));
  addNode('config:routing-v2', 'config', {
    alwaysOn: routing.alwaysOn.length,
    priorities: Object.keys(routing.triggerPriority).length,
  });

  const triggerFiles = fs
    .readdirSync(TRIGGER_DIR)
    .filter((f) => f.endsWith('.yaml'))
    .sort();
  for (const f of triggerFiles) {
    const t = parseTrigger(f);
    const id = `trigger:${t.name}`;
    addNode(id, 'trigger', {
      keywords: t.keywords.length,
      priority: routing.triggerPriority[t.name] || 0,
    });

    const include = t.include || {};
    for (const [section, refs] of Object.entries(include)) {
      const singular = section === 'persona' ? 'personas' : section;
      const nodeType = SECTION_NODE_TYPE[singular] || singular;
      for (const ref of refs) {
        const rel = resolveRef(section, ref);
        const targetId = rel ? `${nodeType}:${canonical(singular, rel)}` : `ref:${section}/${ref}`;
        addNode(
          targetId,
          rel ? nodeType : 'ref',
          rel ? { file: rel } : { raw: `${section}/${ref}` },
        );
        addEdge(id, targetId, `includes-${singular}`);
      }
    }
  }

  // --- always-on policies (config -> policy, independent of triggers) ---
  for (const p of routing.alwaysOn) {
    // alwaysOn entries are layer-relative ("policies/behavior/...") already
    const rel = resolveRef('policies', p.replace(/^policies\//, ''));
    const id = rel ? `policy:${canonical('policies', rel)}` : `ref:${p}`;
    addNode(id, rel ? 'policy' : 'ref', { file: rel, alwaysOn: true });
    addEdge('config:routing-v2', id, 'always-on');
  }

  // --- skills: tier/category and rule wiring ---
  const skillFiles = listFiles(path.join(ROOT, 'skills'), '.md').filter(
    (f) => !/skills\/(README|CONTRACT)\.md$/.test(f) && !f.includes('/tools/'),
  );
  for (const rel of skillFiles) {
    const meta = skillMeta(rel);
    const ref = rel.replace(/^skills\//, '').replace(/\.md$/, '');
    const id = `skill:${ref}`;
    addNode(id, 'skill', {
      tier: meta.tier || 'unknown',
      category: meta.category || ref.split('/')[0],
      file: rel,
    });
    for (const ruleRef of new Set([...(meta.composes || []), ...(meta.requires || [])])) {
      const relRule = resolveRef('rules', ruleRef);
      const rid = relRule
        ? `rule:${relRule.replace(/^rules\//, '').replace(/\.md$/, '')}`
        : `ref:${ruleRef}`;
      addNode(rid, relRule ? 'rule' : 'ref', relRule ? { file: relRule } : { raw: ruleRef });
      addEdge(id, rid, 'rule-ref');
    }
  }

  // --- standalone layer files (personas, workflows, playbooks, context, commands) ---
  for (const [dir, type] of [
    ['personas', 'persona'],
    ['workflows', 'workflow'],
    ['playbooks', 'playbook'],
    ['commands', 'command'],
    ['context', 'context'],
  ]) {
    for (const rel of listFiles(path.join(ROOT, dir), '.md')) {
      const id = `${type}:${canonical(dir, rel)}`;
      if (!nodes.has(id)) addNode(id, type, { file: rel });
    }
  }

  const nodeList = [...nodes.values()].sort((a, b) => a.id.localeCompare(b.id));
  const edgeList = edges.sort(
    (a, b) =>
      a.type.localeCompare(b.type) || a.from.localeCompare(b.from) || a.to.localeCompare(b.to),
  );

  const counts = {
    nodes: nodeList.length,
    edges: edgeList.length,
    byType: nodeList.reduce((acc, n) => ((acc[n.type] = (acc[n.type] || 0) + 1), acc), {}),
    byEdgeType: edgeList.reduce((acc, e) => ((acc[e.type] = (acc[e.type] || 0) + 1), acc), {}),
  };
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    counts,
    nodes: nodeList,
    edges: edgeList,
  };
}

// --- markdown map ---

function mermaid(graph) {
  // Aggregate: trigger -> layer, labeled with the include count. Per-file
  // edges would be unreadable; the JSON has the detail.
  const agg = new Map();
  for (const e of graph.edges) {
    if (!e.from.startsWith('trigger:') || !e.type.startsWith('includes-')) continue;
    const layer = e.type.replace('includes-', '');
    const key = `${e.from}|${layer}`;
    agg.set(key, (agg.get(key) || 0) + 1);
  }
  const lines = ['flowchart LR'];
  for (const id of graph.nodes.map((n) => n.id))
    if (id.startsWith('trigger:'))
      lines.push(`  ${JSON.stringify(id)}[${id.replace('trigger:', '')}]`);
  for (const layer of [...new Set([...agg.keys()].map((k) => k.split('|')[1]))].sort())
    lines.push(`  ${layer.toUpperCase()}[${layer}]`);
  for (const [key, n] of [...agg.entries()].sort()) {
    const [from, layer] = key.split('|');
    lines.push(`  ${JSON.stringify(from)} -->|${n}| ${layer.toUpperCase()}`);
  }
  return lines.join('\n');
}

function markdown(graph) {
  const { counts } = graph;
  const triggers = graph.nodes.filter((n) => n.type === 'trigger');
  const skills = graph.nodes.filter((n) => n.type === 'skill');
  const tiers = skills.reduce((a, s) => ((a[s.tier] = (a[s.tier] || 0) + 1), a), {});
  const byCat = {};
  for (const s of skills) (byCat[s.category] = byCat[s.category] || []).push(s.tier);

  const out = [];
  out.push('# Project Map');
  out.push('');
  out.push('Generated by `npm run project:graph` from the content layers — the');
  out.push('machine-readable form is `docs/PROJECT-GRAPH.json` (nodes + typed');
  out.push('edges). Regenerate after content changes; this file is a snapshot.');
  out.push('');
  out.push(`## Stats\n`);
  out.push('| Measure | Value |');
  out.push('| --- | --- |');
  out.push(`| triggers | ${triggers.length} |`);
  out.push(
    `| skills | ${skills.length} (core ${tiers.core || 0} / extended ${tiers.extended || 0}) |`,
  );
  for (const [t, n] of Object.entries(counts.byType).sort())
    if (!['trigger', 'skill'].includes(t)) out.push(`| ${t} nodes | ${n} |`);
  out.push(`| edges | ${counts.edges} |`);
  out.push('');
  out.push('## Triggers\n');
  out.push('| Trigger | Keywords | Priority |');
  out.push('| --- | --- | --- |');
  for (const t of triggers.sort((a, b) => b.priority - a.priority))
    out.push(`| ${t.id.replace('trigger:', '')} | ${t.keywords} | ${t.priority} |`);
  out.push('');
  out.push('## Skills by category\n');
  out.push('| Category | Count | Tiers |');
  out.push('| --- | --- | --- |');
  for (const [cat, list] of Object.entries(byCat).sort()) {
    const c = list.reduce((a, t) => ((a[t] = (a[t] || 0) + 1), a), {});
    out.push(
      `| ${cat} | ${list.length} | ${Object.entries(c)
        .map(([k, v]) => `${k}:${v}`)
        .join(', ')} |`,
    );
  }
  out.push('');
  out.push('## Wiring overview\n');
  out.push('```mermaid');
  out.push(mermaid(graph));
  out.push('```');
  out.push('');
  out.push(
    'The per-file wiring (which trigger loads which policy/skill/persona/' +
      'workflow/command/rule/standard/playbook, and which skill references which' +
      ' rule) lives in `docs/PROJECT-GRAPH.json`: `nodes[]` carry type and' +
      ' attributes, `edges[]` carry `includes-<section>`, `always-on` and' +
      ' `rule-ref` relations.',
  );
  out.push('');
  return out.join('\n');
}

// Query the committed graph instead of regenerating it: prints every node
// whose id matches the pattern plus its inbound/outbound edges. Read-only —
// answers "what loads what" without touching the artifacts.
function query(pattern, asJson) {
  const jsonPath = path.join(ROOT, 'docs', 'PROJECT-GRAPH.json');
  if (!fs.existsSync(jsonPath)) {
    console.error('docs/PROJECT-GRAPH.json not found — run `npm run project:graph` first.');
    process.exit(1);
  }
  const graph = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const needle = pattern.toLowerCase();
  const hits = graph.nodes.filter((n) => n.id.toLowerCase().includes(needle));
  const related = graph.edges.filter(
    (e) => hits.some((n) => n.id === e.from) || hits.some((n) => n.id === e.to),
  );
  if (asJson) {
    console.log(JSON.stringify({ pattern, nodes: hits, edges: related }, null, 2));
    return;
  }
  if (!hits.length) {
    console.log(`no nodes match "${pattern}"`);
    return;
  }
  for (const n of hits) {
    console.log(
      `${n.id}  [${n.type}]${n.tier ? ' tier:' + n.tier : ''}${n.file ? ' ' + n.file : ''}`,
    );
  }
  console.log(`\nedges (${related.length}):`);
  for (const e of related.sort(
    (a, b) => a.type.localeCompare(b.type) || a.from.localeCompare(b.from),
  ))
    console.log(`  ${e.type}: ${e.from} -> ${e.to}`);
}

function main() {
  const argv = process.argv.slice(2);
  const qi = argv.indexOf('--query');
  if (qi !== -1) {
    const pattern = argv[qi + 1];
    if (!pattern) {
      console.error('Usage: node scripts/project-graph.js --query <id-substring> [--json]');
      process.exit(1);
    }
    query(pattern, argv.includes('--json'));
    return;
  }
  const graph = build();
  const jsonPath = path.join(ROOT, 'docs', 'PROJECT-GRAPH.json');
  const mdPath = path.join(ROOT, 'docs', 'PROJECT-MAP.md');
  fs.writeFileSync(jsonPath, JSON.stringify(graph, null, 2) + '\n');
  fs.writeFileSync(mdPath, markdown(graph));
  console.log(
    `project graph: ${graph.counts.nodes} nodes, ${graph.counts.edges} edges -> docs/PROJECT-GRAPH.json, docs/PROJECT-MAP.md`,
  );
}

if (require.main === module) main();
module.exports = { build, markdown, mermaid, query };
