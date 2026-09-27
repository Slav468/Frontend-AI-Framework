#!/usr/bin/env node
// Built-in Config Adapter catalog — the composition root binding an agentId to
// a native-configuration renderer. Mirrors agent-adapter-registry.js: Core
// Runtime and the Config Resolver never import a specific agent's adapter
// directly, they go through this registry.
const { createGenericConfigAdapter, createConfigAdapterRegistry } = require('./config-adapter-contract');

// Native directories match scripts/agent-paths.js (per-project scope) and the
// GitHub Copilot convention (.github/copilot-instructions.md) for Copilot,
// which has no per-project home in agent-paths.js because it is not IDE-home
// scoped the way Cline/Claude/Cursor/Gemini are.
const BUILTIN_CONFIG_ADAPTERS = Object.freeze([
  { agentId: 'cline', nativeConfigDir: '.cline', description: 'Cline native rules + settings' },
  { agentId: 'copilot', nativeConfigDir: '.github', rulesFileName: 'copilot-instructions.md', settingsFileName: 'faif.copilot.settings.json', description: 'GitHub Copilot custom instructions + settings' },
  { agentId: 'codex', nativeConfigDir: '.agents/framework', description: 'Codex native rules + settings' },
  { agentId: 'cursor', nativeConfigDir: '.cursor', description: 'Cursor native rules + settings' },
  { agentId: 'gemini', nativeConfigDir: '.gemini/framework', description: 'Gemini CLI native rules + settings' },
  { agentId: 'claude', nativeConfigDir: '.claude', description: 'Claude Code native rules + settings' },
]);

function builtinConfigAdapters() {
  return BUILTIN_CONFIG_ADAPTERS.map(options => createGenericConfigAdapter(options));
}

function createRegistry(extraAdapters = []) {
  return createConfigAdapterRegistry([...builtinConfigAdapters(), ...extraAdapters]);
}

module.exports = { BUILTIN_CONFIG_ADAPTERS, builtinConfigAdapters, createRegistry };

if (require.main === module) {
  console.log(JSON.stringify({ adapters: createRegistry().list() }, null, 2));
}
