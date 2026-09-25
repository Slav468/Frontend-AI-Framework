#!/usr/bin/env node
// Deterministic, side-effect-free readiness check for a real host coding agent.
// It validates configuration and command syntax without invoking the agent.
const fs = require('fs');
const path = require('path');
const { tokenize } = require('./secure-command');
const preflight = require('./agent-preflight');
const registryModule = require('./agent-registry');
const selection = require('./agent-selection');

const SCHEMA_VERSION = 1;
const PLACEHOLDERS = ['{task}', '{project}', '{handoff}'];
const PROVIDERS = ['codex', 'claude', 'cline', 'cursor-agent', 'gemini'];

function arg(name, fallback = null) {
  const hit = process.argv.find(a => a.startsWith(`${name}=`));
  return hit ? hit.slice(name.length + 1) : fallback;
}

function checkProject(project) {
  const exists = fs.existsSync(project);
  return { exists, directory: exists && fs.statSync(project).isDirectory() };
}

function checkCommand(command) {
  const result = { configured: Boolean(command), safeSyntax: false, placeholders: {}, executable: null, tokens: null, errors: [] };
  for (const placeholder of PLACEHOLDERS) result.placeholders[placeholder] = Boolean(command && command.includes(placeholder));
  if (!command) {
    result.errors.push('HOST_COMMAND_MISSING');
    return result;
  }
  try {
    const tokens = tokenize(command.replaceAll('{task}', 'READINESS_TASK').replaceAll('{project}', 'READINESS_PROJECT').replaceAll('{handoff}', 'READINESS_HANDOFF'));
    if (!tokens.length || !tokens[0]) result.errors.push('HOST_COMMAND_EMPTY');
    else {
      result.safeSyntax = true;
      result.executable = tokens[0];
      result.tokens = tokens;
    }
  } catch (error) {
    result.errors.push(error.code || 'UNSAFE_COMMAND_SYNTAX');
  }
  return result;
}

function build(root, options = {}) {
  const project = path.resolve(options.project || root);
  const command = options.command || process.env.FAIF_HOST_AGENT_COMMAND || '';
  const projectCheck = checkProject(project);
  const commandCheck = checkCommand(command);
  const registry = registryModule.build(root, []);
  const selected = selection.select(registry, 'implement', null, selection.loadPolicy(root));
  const providerCandidates = PROVIDERS.map(id => {
    const envName = `FAIF_${id.toUpperCase().replaceAll('-', '_')}_COMMAND`;
    return { id, available: Boolean(preflight.executable(id)), configured: Boolean(process.env[envName]) };
  });
  const checks = [
    { id: 'project', status: projectCheck.exists && projectCheck.directory ? 'PASS' : 'BLOCKED', detail: projectCheck },
    { id: 'host-command', status: commandCheck.configured ? 'PASS' : 'BLOCKED', detail: commandCheck },
    { id: 'safe-command-syntax', status: commandCheck.safeSyntax ? 'PASS' : 'BLOCKED', detail: { errors: commandCheck.errors } },
    { id: 'task-placeholder', status: commandCheck.placeholders['{task}'] ? 'PASS' : 'WARN', detail: { present: commandCheck.placeholders['{task}'] } },
    { id: 'project-placeholder', status: commandCheck.placeholders['{project}'] ? 'PASS' : 'WARN', detail: { present: commandCheck.placeholders['{project}'] } },
    { id: 'handoff-placeholder', status: commandCheck.placeholders['{handoff}'] ? 'PASS' : 'WARN', detail: { present: commandCheck.placeholders['{handoff}'] } },
    { id: 'agent-selection', status: selected.selected ? (selected.available === false ? 'BLOCKED' : 'PASS') : 'BLOCKED', detail: selection.explain(selected) },
  ];
  const blocking = checks.filter(x => x.status === 'BLOCKED').map(x => x.id);
  const status = blocking.length ? 'BLOCKED' : checks.some(x => x.status === 'WARN') ? 'WARN' : 'READY';
  return {
    schemaVersion: SCHEMA_VERSION,
    mode: 'DRY_RUN',
    invokesAgent: false,
    status,
    project,
    hostCommandConfigured: Boolean(command),
    providerCandidates,
    checks,
    blockingChecks: blocking,
    nextAction: status === 'READY' ? 'Run a real E2E with the selected host agent.' : 'Configure a host-owned agent command and rerun readiness.',
  };
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  const result = build(root, { project: arg('--project', root), command: arg('--command') });
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.status === 'READY' ? 0 : 2;
}

module.exports = { SCHEMA_VERSION, PLACEHOLDERS, PROVIDERS, checkCommand, build };
