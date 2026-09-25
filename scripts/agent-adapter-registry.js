#!/usr/bin/env node
// Built-in adapter catalog — the composition root that binds adapter ids to
// implementations. Core FAIF code resolves adapters through this module; the
// contract itself stays provider-neutral.
//
// Resolution chain: descriptor.execution.adapterId → createRegistry().resolve(id).
const contract = require('./agent-adapter-contract');
const processCommandAdapter = require('./agent-adapter-process-command');
const clineAdapter = require('./agent-adapter-cline');
const copilotAdapter = require('./agent-adapter-copilot');

const BUILTIN_ADAPTER_IDS = Object.freeze(['process-command', 'cline', 'copilot']);

function builtinAdapters() {
  return [processCommandAdapter, clineAdapter, copilotAdapter];
}

function createRegistry(extraAdapters = []) {
  return contract.createAdapterRegistry([...builtinAdapters(), ...extraAdapters]);
}

function resolveForDescriptor(descriptor) {
  return createRegistry().forDescriptor(descriptor);
}

module.exports = { BUILTIN_ADAPTER_IDS, builtinAdapters, createRegistry, resolveForDescriptor };

if (require.main === module) {
  console.log(JSON.stringify({
    adapterContractVersion: contract.ADAPTER_CONTRACT_VERSION,
    adapters: createRegistry().list(),
  }, null, 2));
}
