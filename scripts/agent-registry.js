#!/usr/bin/env node
// Deterministic agent capability registry and health policy. Host-owned commands remain explicit.
const path = require('path');
const activeAgent = require('./active-agent');
const hostRecords = require('./host-records');
const schemaVersion = 1;

function load(root) {
  const config = hostRecords.readJson(root, 'agent-registry');
  if (!config) return { schemaVersion, version: 1, agents: [], fallbackPolicy: { enabled: false } };
  return { schemaVersion, ...config };
}
function normalizeHealth(agent, observations = []) {
  const relevant = observations.filter((x) => x.agentId === agent.id).slice(-20);
  const failures = relevant.filter((x) => x.status === 'FAIL' || x.outcome === 'FAIL').length;
  const successes = relevant.filter((x) => x.status === 'PASS' || x.outcome === 'PASS').length;
  const configured = agent.health || {};
  const status =
    configured.status && configured.status !== 'unknown'
      ? configured.status
      : failures
        ? 'degraded'
        : 'unknown';
  return {
    ...configured,
    status,
    failures,
    successes,
    observedRuns: relevant.length,
    maxConsecutiveFailures: configured.maxConsecutiveFailures ?? 2,
  };
}
function canUse(agent, policy, health) {
  if (!agent.enabled) return false;
  if (policy && policy.statusesAllowed && !policy.statusesAllowed.includes(health.status))
    return false;
  return true;
}
function build(root, observations = []) {
  const config = load(root);
  const agents = (config.agents || []).map((agent) => {
    const health = normalizeHealth(agent, observations);
    return {
      id: agent.id,
      role: agent.role || 'secondary',
      name: agent.name || agent.id,
      provider: agent.provider || agent.id,
      kind: agent.kind || 'coding-agent',
      version: agent.version || agent.contractVersion || config.version || 1,
      capabilities: agent.capabilities || [],
      interactionModes: agent.interactionModes || [],
      tools: agent.tools || [],
      configurationFeatures: agent.configurationFeatures || [],
      detection: agent.detection || {},
      detectorId: agent.detectorId,
      execution: agent.execution || {},
      adapterId: agent.adapterId,
      cwdPolicy: agent.cwdPolicy,
      timeoutPolicy: agent.timeoutPolicy,
      configuration: agent.configuration || {},
      globalConfigId: agent.globalConfigId,
      projectConfigId: agent.projectConfigId,
      installation: agent.installation || {},
      installerId: agent.installerId,
      preflightId: agent.preflightId,
      readinessId: agent.readinessId,
      doctorId: agent.doctorId,
      enabled: agent.enabled !== false,
      commandConfigured: Boolean(agent.command),
      health,
    };
  });
  const configuredFallbackPolicy = config.fallbackPolicy || { enabled: false };
  const selectedAgent = activeAgent.readActiveAgent(root);
  const fallbackPolicy = selectedAgent
    ? {
        ...configuredFallbackPolicy,
        enabled: false,
        explicitSelection: { source: 'project', agentId: selectedAgent },
      }
    : configuredFallbackPolicy;
  return {
    schemaVersion,
    version: config.version || 1,
    agents,
    activeAgent: selectedAgent,
    fallbackPolicy,
  };
}
function selectFallback(registry, candidates = [], failedAgentId = null, capability = 'implement') {
  if (registry.fallbackPolicy?.enabled === false) return null;
  const ids = new Set(candidates.map((x) => (typeof x === 'string' ? x : x.id)));
  return (
    registry.agents.find(
      (a) =>
        a.id !== failedAgentId &&
        ids.has(a.id) &&
        a.capabilities.includes(capability) &&
        canUse(a, registry.fallbackPolicy, a.health),
    ) || null
  );
}
module.exports = { schemaVersion, load, normalizeHealth, canUse, build, selectFallback };

if (require.main === module) {
  const root = path.resolve(
    process.argv.find((a) => a.startsWith('--project='))?.split('=')[1] || process.cwd(),
  );
  const showHealth = process.argv.includes('--health');
  const result = build(root, []);
  if (showHealth) {
    const unhealthy = result.agents.filter((a) => a.health?.status && a.health.status !== 'ok');
    console.log(
      JSON.stringify(
        {
          schemaVersion,
          version: result.version,
          agents: unhealthy,
          fallbackPolicy: result.fallbackPolicy,
        },
        null,
        2,
      ),
    );
  } else {
    console.log(JSON.stringify(result, null, 2));
  }
}
