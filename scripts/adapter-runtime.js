#!/usr/bin/env node
// Generate the compact, agent-native FAIF runtime bootstrap for supported hosts.
//
// Adapter identity (labels, runtime roots, bootstrap specs) lives in
// `adapter-registry.js`; the three tables below are derived views of it, kept
// because they are part of this module's public shape. To add an adapter, edit
// the registry, not this file.
const fs = require('fs');
const path = require('path');
const adapterRegistry = require('./adapter-registry');
const ROOT = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

const LABELS = adapterRegistry.labelsView();
const DEFAULT_ROOTS = adapterRegistry.defaultRootsView();
const SPECS = adapterRegistry.specsView();

// The Copilot agent file is part of the Copilot Installation Contract, so it must
// carry the same ownership marker the contract's inspect() looks for — otherwise a file
// FAIF just wrote would be reported back as a hand-written foreign file. The marker is
// load-bearing, not decorative: it is what lets the installer distinguish "FAIF wrote
// this" from "a human wrote this", and therefore what stops FAIF from overwriting a
// user's own agent definition. Other agents have no such contract and get none.
function ownershipMarker(agent) {
  if (agent !== 'copilot') return '';
  return `\n<!-- ${require('./agent-install-copilot').MARKER} -->\n`;
}

function common(agent, frameworkRoot, info, lite = false) {
  const src = info || {};
  const identity = [
    src.packageName || pkg.name,
    src.version || pkg.version,
    src.gitSha ? ' @ ' + String(src.gitSha).slice(0, 7) : '',
  ]
    .filter(Boolean)
    .join(' ');
  return [
    `# FAIF Runtime — ${LABELS[agent]}`,
    '',
    'FAIF is the execution and quality-control layer for this project. Do not load the whole framework.',
    '',
    '## Mandatory task lifecycle',
    '',
    'Task → Task Model → Repository Intelligence → Context Engine → Router → Persona/Skills → Implement → Verify → Judge/Rework → Memory',
    '',
    '## Before implementation',
    '',
    "1. Treat the user's request as authoritative.",
    '2. Inspect the target project and existing conventions.',
    '3. Run FAIF routing/context for the task when the FAIF runtime is installed.',
    '4. Load only the returned relevant context; candidate triggers are discovery, loaded triggers are the allowed default slice.',
    '5. Resolve framework versions before loading version-specific rules.',
    '',
    '## Implementation rules',
    '',
    '- Reuse existing project components, utilities, patterns and dependencies.',
    '- Make the smallest change that satisfies the task.',
    '- Do not invent project facts.',
    '- Do not report completion before verification.',
    '',
    '## Interrupted tasks: the checkpoint is `context/task-state.md`',
    '',
    "- Resuming an interrupted task: FIRST read `<project>/context/task-state.md` — that canonical path is the project's checkpoint (policy: policies/behavior/task-checkpoint.md). Continue from it; do not rebuild the picture from scratch.",
    '- On a long task, keep that same file updated (1–2 lines per milestone) and close it with a final summary when done.',
    "- The agent's installed context layer (for example `.cline/context/`, `.cursor/context/`) holds FAIF-provided project facts — it is not a checkpoint home and not a scratchpad; never write your task checkpoint there.",
    '',
    '## Final report gate (before saying "done")',
    '',
    '- Re-read the full diff (`git status` + `git diff`) and state you did it; remove debug output and unrelated changes it reveals.',
    '- Record one confirmed lesson in `<project>/context/lessons.md` — one line, dated, with its source (`user:` / `confirmed from:`).',
    '- Label every unverifiable claim in the report as `assumed`/`inferred` — never present a guess as a fact.',
    '- Propose 1–3 next steps with their benefit, or state explicitly "no follow-ups".',
    '',
    '## Completion gate',
    '',
    'Run FAIF Verification after implementation. A deterministic FAIL is authoritative and cannot be overridden by an LLM Judge.',
    '',
    'Preferred commands:',
    '',
    '```bash',
    `node ${frameworkRoot}/scripts/context-engine.js "<task>" --project "<project>" --json`,
    `node ${frameworkRoot}/scripts/impact.js --json`,
    `node ${frameworkRoot}/scripts/risk.js --task "<task>" --json`,
    `node ${frameworkRoot}/scripts/verification.js --json`,
    `node ${frameworkRoot}/scripts/verification-judge.js --json`,
    '```',
    '',
    '## Agent execution contract',
    '',
    'Use the FAIF execution adapter as the stable machine-readable bridge. The host agent owns source-code edits; FAIF owns routing, impact/risk evidence, verification, judge evidence and state.',
    '',
    // Every command is written the way the five above are: from the project
    // root, into <runtimeRoot>/scripts/.
    lite
      ? 'This is a lite host: the optional execution bridge is not installed. The host agent performs source-code edits directly and the FAIF lifecycle is available through the runtime entrypoint.'
      : `Prepare: \`node ${frameworkRoot}/scripts/agent-executor.js --input=task.json\``,
    '',
    lite ? '' : `Run: \`node ${frameworkRoot}/scripts/agent-executor.js --input=execution.json\``,
    '',
    lite
      ? ''
      : 'The executor returns contractVersion, status, route/context evidence and writes durable artifacts under `.faif/execution/`.',
    '',
    'If verification or judge requests rework, fix the evidence-backed issue and verify again. Maximum automatic rework attempts: 3.',
    '',
    '## Framework location',
    '',
    `Canonical package: ${identity}`,
    `Host runtime (authoritative for task execution): ${frameworkRoot}`,
    lite
      ? 'Framework-level operations: not installed in a lite host — the FAIF source locator below still describes where the framework lives, and runtime-level commands remain available.'
      : `Framework-level operations: node ${frameworkRoot}/scripts/feedback-command.js export — the script resolves the framework itself, no path needed here`,
    'Locate the FAIF source: FAIF_ROOT env → FAIF_HOME env → .faif/config/framework-location.json (relative locator + package identity) → a FAIF checkout next to the project.',
    src.locator
      ? `Recorded locator: ${src.locator} (relative; verified at install time)`
      : 'Recorded locator: none (cross-volume install) — rely on env or discovery',
    'Never hardcode an absolute framework path: hosts stay portable. Without a resolvable source the framework-level commands report NOT CONFIGURED / DEFERRED and keep data local.',
    '',
    '## Memory',
    '',
    'Read relevant project memory before implementation and record durable project decisions/lessons only when justified. Never promote project-specific facts to global knowledge without explicit scope.',
    '',
    `FAIF framework version: ${pkg.version}`,
    '',
  ].join('\n');
}

function install(agent, projectRoot, opts = {}) {
  const spec = SPECS[agent];
  if (!spec) throw new Error(`unknown adapter: ${agent}`);
  // A global install targets the agent home, never the caller's project. `globalDir`
  // lets a spec say where inside that home the bootstrap belongs ('' = the home root).
  const scopeDir = opts.global && spec.globalDir !== undefined ? spec.globalDir : spec.dir;
  const dir = path.join(projectRoot, opts.dirOverride !== undefined ? opts.dirOverride : scopeDir);
  fs.mkdirSync(dir, { recursive: true });
  const frameworkRoot = opts.frameworkRoot || DEFAULT_ROOTS[agent];
  const content =
    (agent === 'cursor'
      ? '---\ndescription: FAIF mandatory runtime and verification gate\nalwaysApply: true\n---\n\n'
      : '') +
    common(agent, frameworkRoot, opts.frameworkInfo, opts.mode === 'lite') +
    ownershipMarker(agent);
  const file = path.join(dir, spec.file);
  // The file may live in a subdirectory of the spec dir (Copilot: .github/agents/),
  // so its own parent is created too. mkdirSync on an existing directory is a no-op,
  // so single-level agents are unaffected.
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const existed = fs.existsSync(file);
  if (!existed || process.env.FAIF_RUNTIME_FORCE === '1') fs.writeFileSync(file, content);
  return {
    agent,
    file,
    created: !existed,
    updated: existed && process.env.FAIF_RUNTIME_FORCE === '1',
    skipped: existed && process.env.FAIF_RUNTIME_FORCE !== '1',
    framework: opts.frameworkInfo || null,
  };
}

if (require.main === module) {
  const agent = process.argv[2];
  const projectRoot = path.resolve(process.argv[3] || process.cwd());
  if (!agent) {
    console.error(
      'usage: node scripts/adapter-runtime.js <cline|cursor|codex|claude|gemini|copilot|zcode> [project] [--global]',
    );
    process.exit(1);
  }
  console.log(
    JSON.stringify(
      install(agent, projectRoot, { global: process.argv.includes('--global') }),
      null,
      2,
    ),
  );
}
module.exports = { install, SPECS, DEFAULT_ROOTS, common };
