#!/usr/bin/env node
// agent-providers.js — consolidated adapter/detector/readiness provider factory.
//
// Replaces 18 per-adapter boilerplate files (agent-adapter-*.js,
// agent-detector-*.js, agent-readiness-provider-*.js) with a single
// JSON-driven configuration (scripts/agent-config.json) and this loader.
//
// Each adapter entry in agent-config.json describes three things:
//   - adapter:   parameters for agent-adapter-contract.createProcessCommandAdapter
//   - detector:  parameters for agent-detection.createExecutableDetector
//   - readiness: parameters for agent-readiness-provider-generic.createGenericReadinessProvider
//
// Stable API: each old per-adapter file re-exports from this module, so existing
// `require('./agent-adapter-cline')` calls keep working unchanged.

'use strict';

const fs = require('fs');
const path = require('path');

const adapterContract = require('./agent-adapter-contract');
const detectionContract = require('./agent-detection');
const readinessGeneric = require('./agent-readiness-provider-generic');

const CONFIG_PATH = path.join(__dirname, 'agent-config.json');
const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

// --------------------------------------------------------------- builder helpers

function buildAdapter(id, entry) {
  const a = entry.adapter || {};
  const detection = a.detection || {};
  const override = detectionOverrides[id] || {};
  return adapterContract.createProcessCommandAdapter({
    adapterId: a.adapterId || id,
    agentId: a.agentId || id,
    description: a.description || '',
    executionMode: a.executionMode || 'process',
    executionModes: a.executionModes || ['process'],
    command: buildCommand(a.command || '', id),
    detection: {
      detectorId: detection.detectorId || `executable:${id}`,
      executableCandidates: override.candidates || detection.executableCandidates || [id],
      ...(override.loaderEnv ? { loaderEnv: override.loaderEnv } : {}),
    },
  });
}

function buildDetector(id, entry) {
  const d = entry.detector || {};
  const override = detectionOverrides[id] || {};
  return detectionContract.createExecutableDetector({
    detectorId: d.detectorId || `executable:${id}`,
    agentId: d.agentId || id,
    description: d.description || `${id} executable detection (shell-free PATH lookup)`,
    candidates: override.candidates || d.candidates || [id],
    loaderEnv: override.loaderEnv || d.loaderEnv,
  });
}

function buildReadiness(id, entry) {
  const r = entry.readiness || {};
  return readinessGeneric.createGenericReadinessProvider({
    readinessId: r.readinessId || `${id}-readiness`,
    agentId: r.agentId || id,
    description: r.description || `${id} readiness: a host-owned command is required`,
    notes: r.notes || [],
  });
}

// `command` in JSON is stored as a string description because JSON cannot hold
// functions. For adapters that need a custom command function, the entry
// overrides are applied below after the generic build.
function buildCommand(commandDesc, id) {
  if (!commandDesc) return undefined;
  // Per-adapter env fallbacks:
  const envVarById = {
    codex: 'FAIF_CODEX_COMMAND',
    claude: 'FAIF_CLAUDE_COMMAND',
    cursor: 'FAIF_CURSOR_AGENT_COMMAND',
    gemini: 'FAIF_GEMINI_COMMAND',
    copilot: 'FAIF_HOST_AGENT_COMMAND',
    zcode: 'FAIF_ZCODE_COMMAND',
  };
  // Default: cline-style `input.command || null`
  if (id === 'cline') {
    return (input) => input.command || null;
  }
  const envVar = envVarById[id];
  if (envVar) {
    return (input, deps) => input.command || (deps.env || process.env)[envVar] || null;
  }
  // Fallback for unknown adapters
  return (input) => input.command || null;
}

// Per-adapter detection overrides (candidates, loaderEnv)
const detectionOverrides = {
  cline: { candidates: ['cline'] },
  codex: { candidates: ['codex'] },
  claude: { candidates: ['claude'] },
  cursor: { candidates: ['cursor-agent'] },
  gemini: { candidates: ['gemini'] },
  copilot: {
    candidates: ['copilot', 'copilot.cmd', 'copilot.exe'],
    loaderEnv: 'FAIF_COPILOT_LOADER_PATH',
  },
  zcode: { candidates: ['zcode'] },
};

// --------------------------------------------------------------- build all

const adapters = {};
const detectors = {};
const readinessProviders = {};

for (const [id, entry] of Object.entries(config.adapters)) {
  adapters[id] = buildAdapter(id, entry);
  detectors[id] = buildDetector(id, entry);
  readinessProviders[id] = buildReadiness(id, entry);
}

// --------------------------------------------------------------- exports

module.exports = {
  adapters,
  detectors,
  readinessProviders,
  config,
  buildAdapter,
  buildDetector,
  buildReadiness,
};

// Backwards-compatible named exports for each individual adapter.
//
// Each old per-adapter file re-exports from this module:
//   agent-adapter-cline.js   -> module.exports = providers.adapters.cline
//   agent-detector-cline.js  -> module.exports = providers.detectors.cline
//   agent-readiness-provider-cline.js -> module.exports = providers.readinessProviders.cline
function _export(name, getter) {
  Object.defineProperty(module.exports, name, {
    enumerable: true,
    get: getter,
  });
}

_export('adapterCline', () => adapters.cline);
_export('adapterCodex', () => adapters.codex);
_export('adapterClaude', () => adapters.claude);
_export('adapterCursor', () => adapters.cursor);
_export('adapterGemini', () => adapters.gemini);
_export('adapterCopilot', () => adapters.copilot);
_export('adapterZcode', () => adapters.zcode);

_export('detectorCline', () => detectors.cline);
_export('detectorCodex', () => detectors.codex);
_export('detectorClaude', () => detectors.claude);
_export('detectorCursor', () => detectors.cursor);
_export('detectorGemini', () => detectors.gemini);
_export('detectorCopilot', () => detectors.copilot);
_export('detectorZcode', () => detectors.zcode);

_export('readinessCline', () => readinessProviders.cline);
_export('readinessCodex', () => readinessProviders.codex);
_export('readinessClaude', () => readinessProviders.claude);
_export('readinessCursor', () => readinessProviders.cursor);
_export('readinessGemini', () => readinessProviders.gemini);
_export('readinessCopilot', () => readinessProviders.copilot);
_export('readinessZcode', () => readinessProviders.zcode);
