#!/usr/bin/env node
// Deterministic host-agent fallback selector. FAIF never owns or invents agent commands.
//
// Security model:
//   - execution is shell-free. The rendered command is split into a program and
//     argv by secure-command.tokenize, and resolveSpawn maps it to something the
//     OS can actually start (including the Windows `.cmd`/ComSpec hop), exactly
//     like the implementation and rework paths in runtime.js. Task and handoff
//     text therefore reaches the agent as a single literal argument and is never
//     parsed by a shell.
//   - `{shell: true}` is deliberately absent. A shell would re-parse task and
//     handoff text, so any metacharacter in them (`;`, `|`, `&`, `>`, backtick,
//     `$(...)`, `&&`, `||`) would start a second command. Nothing here may turn
//     untrusted task content into a command.
//   - the tokenizer refuses a command whose *template* smuggles an unquoted
//     metacharacter (UNSAFE_COMMAND_SYNTAX). That is the same policy the rest of
//     FAIF applies, and it fails closed rather than executing something.
const fs = require('fs');
const path = require('path');
const activeAgent = require('./active-agent');
const { tokenize, resolveSpawn } = require('./secure-command');

const schemaVersion = 1;

function normalize(commands = []) {
    return commands
        .filter(Boolean)
        .map((entry, index) =>
            typeof entry === 'string'
                ? { id: `fallback-${index + 1}`, command: entry }
                : { id: entry.id || `fallback-${index + 1}`, command: entry.command },
        );
}

function select(commands, failedCommand) {
    const candidates = normalize(commands).filter((x) => x.command && x.command !== failedCommand);
    return candidates.length ? candidates[0] : null;
}

// Renders the configured command template and reduces it to a program plus argv
// without ever handing a command string to a shell. Exported so the spawn plan
// can be asserted directly by the security regression tests.
function buildInvocation(selected, task, handoff) {
    const command = selected.command
        .replaceAll('{task}', task)
        .replaceAll('{handoff}', handoff || '');
    const [program, ...args] = tokenize(command);
    const { file, args: spawnArgs } = resolveSpawn(program, args);
    return { command, file, args: spawnArgs };
}

function execute(root, task, failedCommand, commands, handoff, spawn) {
    const selectedAgentId = activeAgent.readActiveAgent(root);
    if (selectedAgentId)
        return {
            schemaVersion,
            status: 'NO_FALLBACK',
            attempted: false,
            reason: 'EXPLICIT_AGENT_SELECTION',
            selected: selectedAgentId,
            candidates: [],
        };
    const selected = select(commands, failedCommand);
    if (!selected)
        return {
            schemaVersion,
            status: 'NO_FALLBACK',
            attempted: false,
            candidates: normalize(commands).map((x) => x.id),
        };
    const { command, file, args } = buildInvocation(selected, task, handoff);
    const result = spawn(file, args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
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

module.exports = { schemaVersion, normalize, select, buildInvocation, execute };
