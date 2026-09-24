#!/usr/bin/env node
// Deterministic agent capability registry and health policy. Host-owned commands remain explicit.
const fs = require('fs');
const path = require('path');
const schemaVersion = 1;

function load(root) {
  const file = path.join(root, 'config', 'agent-registry-v1.json');
  if (!fs.existsSync(file)) return { schemaVersion, version: 1, agents: [], fallbackPolicy: { enabled: false } };
  return { schemaVersion, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
}
function normalizeHealth(agent, observations = []) {
  const relevant = observations.filter(x => x.agentId === agent.id).slice(-20);
  const failures = relevant.filter(x => x.status === 'FAIL' || x.outcome === 'FAIL').length;
  const successes = relevant.filter(x => x.status === 'PASS' || x.outcome === 'PASS').length;
  const configured = agent.health || {};
  const status = configured.status && configured.status !== 'unknown' ? configured.status : (failures ? 'degraded' : 'unknown');
  return { status, failures, successes, observedRuns: relevant.length, maxConsecutiveFailures: configured.maxConsecutiveFailures ?? 2 };
}
function canUse(agent, policy, health) {
  if (!agent.enabled) return false;
  if (policy && policy.statusesAllowed && !policy.statusesAllowed.includes(health.status)) return false;
  return true;
}
function build(root, observations = []) {
  const config = load(root);
  const agents = (config.agents || []).map(agent => {
    const health = normalizeHealth(agent, observations);
    return { id: agent.id, role: agent.role || 'secondary', capabilities: agent.capabilities || [], enabled: agent.enabled !== false, commandConfigured: Boolean(agent.command), health };
  });
  return { schemaVersion, version: config.version || 1, agents, fallbackPolicy: config.fallbackPolicy || { enabled: false } };
}
function selectFallback(registry, candidates = [], failedAgentId = null, capability = 'implement') {
  const ids = new Set(candidates.map(x => typeof x === 'string' ? x : x.id));
  return registry.agents.find(a => a.id !== failedAgentId && ids.has(a.id) && a.capabilities.includes(capability) && canUse(a, registry.fallbackPolicy, a.health)) || null;
}
module.exports = { schemaVersion, load, normalizeHealth, canUse, build, selectFallback };

if (require.main === module) {
  const root = path.resolve(process.argv.find(a => a.startsWith('--project='))?.split('=')[1] || process.cwd());
  console.log(JSON.stringify(build(root, []), null, 2));
}
