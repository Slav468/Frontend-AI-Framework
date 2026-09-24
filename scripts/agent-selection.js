#!/usr/bin/env node
// Deterministic agent selection policy. Host-owned commands remain explicit.
const fs = require('fs');
const path = require('path');
const registryModule = require('./agent-registry');

const schemaVersion = 1;
const DEFAULT_POLICY = {
  version: 1,
  capabilityWeight: 50,
  healthWeight: 30,
  roleWeight: 10,
  configuredWeight: 10,
  healthScores: { healthy: 100, unknown: 70, degraded: 30, unhealthy: 0 },
  roleScores: { primary: 100, secondary: 70, fallback: 40 },
  requireCommand: false,
};

function loadPolicy(root) {
  const file = path.join(root, 'config', 'agent-selection-v1.json');
  if (!fs.existsSync(file)) return { schemaVersion, ...DEFAULT_POLICY };
  return { schemaVersion, ...DEFAULT_POLICY, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
}

function scoreCapability(agent, capability) {
  return (agent.capabilities || []).includes(capability) ? 100 : 0;
}

function scoreAgent(agent, capability, policy) {
  const capabilityScore = scoreCapability(agent, capability);
  const healthScore = policy.healthScores?.[agent.health?.status] ?? policy.healthScores.unknown;
  const roleScore = policy.roleScores?.[agent.role] ?? policy.roleScores.secondary;
  const configuredScore = agent.commandConfigured ? 100 : 0;
  const total = Math.round(
    capabilityScore * policy.capabilityWeight / 100 +
    healthScore * policy.healthWeight / 100 +
    roleScore * policy.roleWeight / 100 +
    configuredScore * policy.configuredWeight / 100,
  );
  return { total, capabilityScore, healthScore, roleScore, configuredScore };
}

function rank(registry, capability, candidates = null, policy = {}) {
  const merged = { ...DEFAULT_POLICY, ...policy, healthScores: { ...DEFAULT_POLICY.healthScores, ...(policy.healthScores || {}) }, roleScores: { ...DEFAULT_POLICY.roleScores, ...(policy.roleScores || {}) } };
  const ids = candidates ? new Set(candidates.map(x => typeof x === 'string' ? x : x.id)) : null;
  return (registry.agents || [])
    .filter(a => a.enabled !== false)
    .filter(a => !ids || ids.has(a.id))
    .map(agent => ({ agent, score: scoreAgent(agent, capability, merged) }))
    .sort((a, b) => b.score.total - a.score.total || a.agent.id.localeCompare(b.agent.id));
}

function select(registry, capability = 'implement', candidates = null, policy = {}) {
  const merged = { ...DEFAULT_POLICY, ...policy };
  const ranked = rank(registry, capability, candidates, merged);
  const eligible = ranked.filter(({ agent }) =>
    (agent.capabilities || []).includes(capability) &&
    (!merged.requireCommand || agent.commandConfigured) &&
    registryModule.canUse(agent, registry.fallbackPolicy || {}, agent.health || { status: 'unknown' }),
  );
  if (!eligible.length) return { selected: null, ranked, reason: 'NO_ELIGIBLE_AGENT' };
  return { selected: eligible[0].agent, selectedScore: eligible[0].score, ranked, reason: 'HIGHEST_DETERMINISTIC_SCORE' };
}

function explain(result) {
  return {
    schemaVersion,
    reason: result.reason,
    selected: result.selected ? { id: result.selected.id, role: result.selected.role, capabilities: result.selected.capabilities, health: result.selected.health, commandConfigured: result.selected.commandConfigured, score: result.selectedScore } : null,
    ranked: result.ranked.map(x => ({ id: x.agent.id, score: x.score, health: x.agent.health?.status, capabilities: x.agent.capabilities || [] })),
  };
}

module.exports = { schemaVersion, DEFAULT_POLICY, loadPolicy, scoreCapability, scoreAgent, rank, select, explain };

if (require.main === module) {
  const root = path.resolve(process.argv.find(a => a.startsWith('--project='))?.split('=')[1] || process.cwd());
  const capability = process.argv.find(a => a.startsWith('--capability='))?.split('=')[1] || 'implement';
  const registry = registryModule.build(root, []);
  console.log(JSON.stringify(explain(select(registry, capability, null, loadPolicy(root))), null, 2));
}
