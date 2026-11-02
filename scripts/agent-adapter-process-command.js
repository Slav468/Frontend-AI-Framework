#!/usr/bin/env node
// Default provider-neutral adapter: a host-owned command executed shell-free.
// A descriptor without an explicit execution.adapterId resolves here
// (scripts/agent-contract.js defaults execution.adapterId to 'process-command').
const contract = require('./agent-adapter-contract');

module.exports = contract.createProcessCommandAdapter({
    adapterId: 'process-command',
    agentId: '*',
    description: 'Generic host-owned command executed shell-free in the project cwd',
    executionMode: 'process',
    executionModes: ['process'],
    command: (input) => input.command || null,
});
