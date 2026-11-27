#!/usr/bin/env node
// Detect whether the current host has a usable coding-agent executable configured.
// Executable lookup is delegated to the Detection Contract (shell-free PATH
// resolution, fs only): no `where`, no `command -v`, no spawn, no shell.
//
// The probed agent list DERIVES from scripts/agent-config.json via
// agent-providers (one name per adapter, the executable candidates' head), so
// adding an adapter extends the probe without touching this file. The env
// variable per agent comes from the same COMMAND_ENV_BY_ID map the adapter's
// command chain reads — copilot probes FAIF_HOST_AGENT_COMMAND, which is what
// its adapter actually resolves.
const detection = require('./agent-detection');
const providers = require('./agent-providers');

const names = providers.AGENT_IDS.map((id) => providers.detectors[id].candidates[0]);
const envVarById = providers.COMMAND_ENV_BY_ID;

function executable(name) {
  try {
    return Boolean(detection.findExecutable(name));
  } catch (_error) {
    return false;
  }
}

function build() {
  const configured = process.env.FAIF_HOST_AGENT_COMMAND || null;
  const candidates = names.map((id) => ({
    id,
    available: executable(id),
    command:
      process.env[envVarById[id] || `FAIF_${id.toUpperCase().replaceAll('-', '_')}_COMMAND`] ||
      null,
  }));
  return {
    schemaVersion: 1,
    configuredHostCommand: Boolean(configured),
    hostCommand: configured,
    candidates,
  };
}

if (require.main === module) {
  const out = build();
  console.log(JSON.stringify(out, null, 2));
  process.exitCode = out.configuredHostCommand || out.candidates.some((x) => x.available) ? 0 : 2;
}

module.exports = { executable, names, build };
