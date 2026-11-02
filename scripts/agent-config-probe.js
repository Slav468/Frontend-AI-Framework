#!/usr/bin/env node
// Default configuration probe — the bridge between the Configuration Layer
// (config-resolver.js) and the Agent Readiness Contract's `configuration`
// check (agent-readiness-contract.js `resolveConfiguration`).
//
// Readiness already has an extension point for this (`options.configurationProbe`);
// before this module existed nothing implemented it by default, so a real,
// registered agent whose descriptor declares `configuration.projectConfigId`
// always reported status "unknown" — never a fabricated "configured", but also
// never a real answer. This module gives the honest answer by actually looking
// at the filesystem through ConfigResolver, agent-agnostically:
//
//   Agent Discovery -> Agent Configuration -> Config Resolver -> Agent Adapter
//   -> Host Command -> Readiness
//
// It contains no `if (agentId === 'cline')` branching: every agent is resolved
// through the same five-layer Configuration Layer, and "configured" only ever
// means "a project-level layer for this agent actually exists on disk and every
// layer that does exist parsed as a valid JSON object".
const resolver = require('./config-resolver');

// projectConfigId, as produced by agent-contract.js, is the agent id used to
// look up `.faif/config/agents/<projectConfigId>.config.json`. It is passed
// through unchanged; the resolver decides what exists, this module only reads
// the resolver's verdict.
function defaultConfigurationProbe(projectConfigId, context = {}) {
    const project = context.project;
    if (typeof projectConfigId !== 'string' || !projectConfigId.trim() || !project)
        return 'unknown';
    const result = resolver.resolve({ project, agentId: projectConfigId });
    if (result.errors.length) return 'unknown'; // a malformed layer is never silently treated as absent or present
    const projectLayer = resolver.layerByName(result, 'project');
    const projectAgentLayer = resolver.layerByName(result, 'project-agent');
    const hasProjectLevelConfig = Boolean(
        (projectLayer && projectLayer.present) || (projectAgentLayer && projectAgentLayer.present),
    );
    return hasProjectLevelConfig ? 'configured' : 'not-configured';
}

// Convenience for callers (e.g. agent-executor.js, route-task.js) that want the
// full resolved configuration alongside the probe verdict, not just the status
// string readiness needs.
function probeWithConfig(projectConfigId, context = {}) {
    const status = defaultConfigurationProbe(projectConfigId, context);
    const result = resolver.resolve({ project: context.project, agentId: projectConfigId });
    return { status, config: result };
}

module.exports = { defaultConfigurationProbe, probeWithConfig };
