#!/usr/bin/env node
// Copilot readiness provider. GitHub Copilot CLI is a process-mode agent: readiness
// requires a host-owned non-interactive command (readiness never invents flags).
// The Copilot loader path is a detection concern (FAIF_COPILOT_LOADER_PATH, see
// scripts/agent-detector-copilot.js); this provider only surfaces the loader
// diagnostics that detection already produced.
//
// Authentication and policy are reported, never performed: readiness does not log
// in, does not store tokens and does not retry a denied execution.
const generic = require('./agent-readiness-provider-generic');

module.exports = generic.createGenericReadinessProvider({
  readinessId: 'copilot-readiness',
  agentId: 'copilot',
  description: 'GitHub Copilot CLI readiness: a host-owned command is required',
  notes: [
    'Copilot runs in process mode: configure FAIF_HOST_AGENT_COMMAND or FAIF_COPILOT_COMMAND.',
    'The CLI loader path is detected by the Copilot detector and only reported here.',
  ],
  extraChecks: [{
    id: 'copilot-loader',
    evaluate(context) {
      const loader = context.detection && context.detection.details ? context.detection.details.loader : null;
      if (!loader || !loader.configured) return generic.skip('copilot-loader', { loader: loader || null });
      if (!loader.present) {
        return generic.fail(
          'copilot-loader',
          'LOADER_PATH_MISSING',
          `${loader.environmentVariable} points to a loader file that does not exist`,
          'agent:copilot',
          'BLOCKER',
          { environmentVariable: loader.environmentVariable },
        );
      }
      return generic.pass('copilot-loader', { environmentVariable: loader.environmentVariable, present: true });
    },
  }],
});
