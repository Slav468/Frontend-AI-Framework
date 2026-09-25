#!/usr/bin/env node
// Deterministic host-agent fallback selector. FAIF never owns or invents agent commands.
const fs = require('fs');
const path = require('path');
const activeAgent = require('./active-agent');

const schemaVersion = 1;

function normalize(commands = []) {
  return commands.filter(Boolean).map((entry, index) => typeof entry === 'string'
    ? { id: `fallback-${index + 1}`, command: entry }
    : { id: entry.id || `fallback-${index + 1}`, command: entry.command });
}

function select(commands, failedCommand) {
  const candidates = normalize(commands).filter(x => x.command && x.command !== failedCommand);
  return candidates.length ? candidates[0] : null;
}

function execute(root, task, failedCommand, commands, handoff, spawn) {
  const selectedAgentId = activeAgent.readActiveAgent(root);
  if (selectedAgentId) return { schemaVersion, status: 'NO_FALLBACK', attempted: false, reason: 'EXPLICIT_AGENT_SELECTION', selected: selectedAgentId, candidates: [] };
  const selected = select(commands, failedCommand);
  if (!selected) return { schemaVersion, status: 'NO_FALLBACK', attempted: false, candidates: normalize(commands).map(x => x.id) };
  const command = selected.command.replaceAll('{task}', task).replaceAll('{handoff}', handoff || '');
  const result = spawn(command, { cwd: root, shell: true, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  return {
    schemaVersion,
    status: result.status === 0 ? 'PASS' : 'FAIL',
    attempted: true,
    selected: selected.id,
    command,
    exitCode: result.status,
    stdout: (result.stdout || '').slice(-6000),
    stderr: (result.stderr || '').slice(-6000),
  };
}

module.exports = { schemaVersion, normalize, select, execute };
