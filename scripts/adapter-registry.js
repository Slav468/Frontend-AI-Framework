// adapter-registry.js — the single canonical source of adapter identity.
//
// Why this file exists: adapter identity used to be declared in four places at
// once — `agent-paths.js` (AGENTS), `adapter-runtime.js` (LABELS /
// DEFAULT_ROOTS / SPECS), `doctor.js` (ADAPTER_ROOTS) and the E2E harness
// (ADAPTER_SPECS). Adding or renaming an adapter meant editing all four, and
// they had already drifted: `adapter-runtime` called Codex `Codex` while the
// other two called it `Codex CLI`, and `config/agents/<id>.config.json`
// restated `adapterRoot` as `nativeConfigDir`.
//
// This module owns ONLY static identity. Deliberately NOT here, because each
// of these is per-host or per-run state that must never be baked into a
// descriptor:
//   - runtime state / health / readiness  → `agent-registry.js` (per project)
//   - detected executable paths          → `agent-detection.js`
//   - temporary paths / E2E state        → the harness that owns them
//   - framework/project config content   → `config/agents/<id>.config.json`
//
// Consumers MUST derive their views from here rather than restate an id, a
// label, an adapter root, a runtime root, or a bootstrap spec. A derived
// view is fine; a second hand-maintained table is the bug this file removes.
'use strict';

const os = require('os');
const path = require('path');

// ---------------------------------------------- home resolution primitives
//
// The defaults live here because they are part of adapter identity: knowing
// that Cursor keeps its home under APPDATA on Windows is a property of the
// adapter, not of the installer that happens to ask.

function homeUnder(...segments) {
  return path.join(os.homedir(), ...segments);
}

function clineHome() {
  return homeUnder('.cline');
}
function claudeHome() {
  return homeUnder('.claude');
}

function cursorHome() {
  // Cursor keeps its user data under APPDATA on Windows, not in the home dir.
  if (os.platform() === 'win32') return path.join(process.env.APPDATA || os.homedir(), 'Cursor');
  return homeUnder('.cursor');
}

function geminiHome() {
  return homeUnder('.gemini');
}

// Codex CLI has no standard home; FAIF uses ~/.agents/codex.
function codexHome() {
  return homeUnder('.agents', 'codex');
}

// ZCode keeps its user config and skills under ~/.zcode (config at
// ~/.zcode/cli/config.json, skills at ~/.zcode/skills).
function zcodeHome() {
  return homeUnder('.zcode');
}

function copilotHome() {
  // GitHub Copilot CLI's confirmed user config directory. Its own settings.json
  // lives there and is user-owned; FAIF writes only the files it owns. The
  // override is deliberately FAIF-scoped so tests never touch real ~/.copilot.
  if (process.env.FAIF_COPILOT_HOME) return path.resolve(process.env.FAIF_COPILOT_HOME);
  return homeUnder('.copilot');
}
// ---------------------------------------------- the canonical table
//
// Fields:
//   id            adapter id and agent id (the same string today)
//   name          display label
//   env           the ENV override consulted before the default home
//   default       () => absolute home directory
//   adapterRoot   project-relative root holding FAIF's bookkeeping (stamp +
//                 runtime payload). Mirrored into
//                 config/agents/<id>.config.json as nativeConfigDir;
//                 scripts/adapter-registry.test.js enforces that they agree.
//   runtimeRoot   where the generated runtime bootstrap is placed
//   bootstrap     { file, dir, globalDir }: the agent-native bootstrap
//   skillsSubdir  where skills live under the home (null = directly under it)
//   layers        installer overrides: where a framework layer is placed
//                 relative to the adapter root
const ADAPTERS = {
  cline: {
    id: 'cline',
    name: 'Cline',
    env: 'CLINE_HOME',
    default: clineHome,
    adapterRoot: '.cline',
    runtimeRoot: '.cline/runtime',
    bootstrap: { file: '00-faif-runtime.md', dir: '.cline/rules' },
    // Cline reads skills only from ~/.cline/skills (not .cline/skills), so
    // they are exported globally instead of copied per project.
    skillsSubdir: null,
    layers: { policies: 'rules/policies', commands: 'commands' },
    skipLayersPerProject: ['skills'],
  },
  claude: {
    id: 'claude',
    name: 'Claude Code',
    env: 'CLAUDE_HOME',
    default: claudeHome,
    adapterRoot: '.claude',
    runtimeRoot: '.claude/runtime',
    bootstrap: { file: 'CLAUDE.md', dir: '' },
    skillsSubdir: null,
    layers: { policies: 'rules/policies' },
  },
  cursor: {
    id: 'cursor',
    name: 'Cursor',
    env: 'CURSOR_HOME',
    default: cursorHome,
    adapterRoot: '.cursor',
    runtimeRoot: '.cursor/runtime',
    // Cursor auto-loads an .mdc rule and only a rule; adapter-runtime writes
    // the front-matter block that makes it apply.
    bootstrap: { file: '00-faif-runtime.mdc', dir: '.cursor/rules' },
    skillsSubdir: null,
    layers: { policies: 'rules/policies' },
    // Cursor discovers skills as <skills-root>/**/<name>/SKILL.md, never as
    // raw .md files, so copying the canonical skills layer would produce
    // files no one reads. Skills are exported in the native Agent Skills
    // format by export-to-cursor.js (project install → <project>/.cursor/skills,
    // global install → ~/.cursor/skills) — the same "skip the raw layer,
    // export natively" contract Cline has.
    skipLayersPerProject: ['skills'],
  },
  gemini: {
    id: 'gemini',
    name: 'Gemini CLI',
    env: 'GEMINI_HOME',
    default: geminiHome,
    adapterRoot: '.gemini/framework',
    runtimeRoot: '.gemini/framework/runtime',
    bootstrap: { file: 'GEMINI.md', dir: '' },
    skillsSubdir: null,
    layers: { policies: 'rules/policies' },
  },
  codex: {
    id: 'codex',
    name: 'Codex CLI',
    env: 'CODEX_HOME',
    default: codexHome,
    adapterRoot: '.agents/framework',
    runtimeRoot: '.agents/framework/runtime',
    bootstrap: { file: 'AGENTS.md', dir: '' },
    skillsSubdir: null,
    layers: { policies: 'rules/policies' },
  },
  copilot: {
    id: 'copilot',
    name: 'GitHub Copilot',
    // Copilot has no FAIF-owned home variable; the user's own Copilot settings
    // live in the same directory, so the override is deliberately
    // FAIF-scoped (FAIF_COPILOT_HOME) and is used by tests to avoid touching
    // the real ~/.copilot.
    env: 'FAIF_COPILOT_HOME',
    default: copilotHome,
    // Copilot's repository-level configuration lives under .github/. The FAIF
    // bookkeeping root (stamp + runtime payload) is therefore
    // <project>/.github, and the Copilot-native artifacts are written relative
    // to the project root — the two are the same directory, so
    // 'doctor <project>/.github' verifies the install.
    adapterRoot: '.github',
    runtimeRoot: '.github/runtime',
    // A custom agent is selected explicitly (copilot --agent faif), so the
    // runtime contract lives in .github/agents/faif.agent.md per project and
    // ~/.copilot/agents/faif.agent.md globally. It is NOT auto-loaded — that
    // is the agent's purpose, and the auto-loaded surface is the instructions
    // files the Copilot installer writes (see agent-install-copilot.js).
    // globalDir exists because a global Copilot install must not write into
    // the caller's project: the project root and the Copilot home differ.
    bootstrap: { file: 'agents/faif.agent.md', dir: '.github', globalDir: '' },
    skillsSubdir: null,
    layers: {},
  },
  zcode: {
    id: 'zcode',
    name: 'ZCode',
    env: 'ZCODE_HOME',
    default: zcodeHome,
    adapterRoot: '.zcode',
    runtimeRoot: '.zcode/runtime',
    // ZCode auto-loads AGENTS.md: the workspace file from the project root
    // (searched upward from cwd) or the user default ~/.zcode/AGENTS.md.
    // Create-if-absent in adapter-runtime keeps a project's hand-written
    // AGENTS.md (e.g. deploy-safety rules) untouched; the installer prints
    // the manual-merge note instead.
    bootstrap: { file: 'AGENTS.md', dir: '' },
    skillsSubdir: null,
    layers: { policies: 'rules/policies' },
    // ZCode discovers skills as <skills-root>/<name>/SKILL.md, never as raw
    // .md files, so copying the canonical skills layer would produce files
    // no one reads. Skills are exported in the native Agent Skills format
    // (flat layout) by export-to-zcode.js (project install →
    // <project>/.zcode/skills, global install → ~/.zcode/skills) — the same
    // "skip the raw layer, export natively" contract Cursor and Cline have.
    skipLayersPerProject: ['skills'],
  },
};

const ADAPTER_IDS = Object.keys(ADAPTERS);
// ---------------------------------------------- derived compatibility views
//
// These are views, not tables: each is computed from ADAPTERS on every call, so
// there is no second place to edit and no way for two of them to disagree.

// agent-paths.AGENTS: home/root resolution input, including the legacy
// 'default' function each entry exposes.
function agentsView() {
  const out = {};
  for (const id of ADAPTER_IDS) {
    const a = ADAPTERS[id];
    out[id] = {
      name: a.name,
      env: a.env,
      default: a.default,
      adapterRoot: a.adapterRoot,
      skillsSubdir: a.skillsSubdir,
    };
  }
  return out;
}

// adapter-runtime.SPECS: the agent-native bootstrap artifact.
function specsView() {
  const out = {};
  for (const id of ADAPTER_IDS) out[id] = { ...ADAPTERS[id].bootstrap };
  return out;
}

// adapter-runtime.DEFAULT_ROOTS: where the runtime bootstrap is written.
function defaultRootsView() {
  const out = {};
  for (const id of ADAPTER_IDS) out[id] = ADAPTERS[id].runtimeRoot;
  return out;
}

// adapter-runtime.LABELS: display label per adapter.
function labelsView() {
  const out = {};
  for (const id of ADAPTER_IDS) out[id] = ADAPTERS[id].name;
  return out;
}

// doctor.ADAPTER_ROOTS: the FIRST SEGMENT of each adapter root, used to find
// a stamp directory on disk. '.gemini/framework' contributes '.gemini' and
// '.agents/framework' contributes '.agents'. Derived, so a new adapter needs
// no edit in doctor.js.
function adapterRootsView() {
  const out = [];
  for (const id of ADAPTER_IDS) {
    const first = ADAPTERS[id].adapterRoot.split('/')[0];
    if (first && !out.includes(first)) out.push(first);
  }
  return out;
}

// E2E ADAPTER_SPECS: the name/env/adapterRoot triple.
function e2eSpecsView() {
  const out = {};
  for (const id of ADAPTER_IDS) {
    out[id] = {
      name: ADAPTERS[id].name,
      env: ADAPTERS[id].env,
      adapterRoot: ADAPTERS[id].adapterRoot,
    };
  }
  return out;
}

// Installer layer overrides, per adapter.
function layersView(id) {
  const a = ADAPTERS[id];
  return a ? { ...a.layers } : {};
}

function skipLayersPerProject(id) {
  const a = ADAPTERS[id];
  return a && Array.isArray(a.skipLayersPerProject) ? [...a.skipLayersPerProject] : [];
}

function isAdapter(id) {
  return Object.prototype.hasOwnProperty.call(ADAPTERS, id);
}

function get(id) {
  return ADAPTERS[id] || null;
}

module.exports = {
  ADAPTERS,
  ADAPTER_IDS,
  isAdapter,
  get,
  agentsView,
  specsView,
  defaultRootsView,
  labelsView,
  adapterRootsView,
  e2eSpecsView,
  layersView,
  skipLayersPerProject,
  adapterRegistry: get,
};
