#!/usr/bin/env node
// Project-scoped agent selection commands. Selection never performs detection or fallback.
const fs = require('fs');
const path = require('path');
const agentContract = require('./agent-contract');
const registryModule = require('./agent-registry');
const selection = require('./agent-selection');

function arg(args, name, fallback = null) {
    const prefix = `${name}=`;
    const equals = args.find((value) => value.startsWith(prefix));
    if (equals) return equals.slice(prefix.length);
    const index = args.indexOf(name);
    return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}

function projectRoot(args) {
    return path.resolve(arg(args, '--project', process.cwd()));
}

function positionalArgs(args) {
    const positional = [];
    for (let index = 0; index < args.length; index += 1) {
        if (args[index] === '--project') {
            index += 1;
        } else if (!args[index].startsWith('--')) {
            positional.push(args[index]);
        }
    }
    return positional;
}

function listAgents(root) {
    const registry = registryModule.build(root, []);
    const selected = selection.getActiveAgent(root);
    return {
        contractVersion: agentContract.CONTRACT_VERSION,
        agents: registry.agents.map((agent) => ({
            id: agent.id,
            name: agent.name || agent.id,
            enabled: agent.enabled !== false,
            selected: agent.id === selected,
            health: agent.health?.status || 'unknown',
        })),
    };
}

function run(argv = process.argv.slice(2)) {
    const [action, agentId, ...extra] = positionalArgs(argv);
    const root = projectRoot(argv);
    if (action === 'list') {
        const result = listAgents(root);
        console.log(['ID', 'NAME', 'ENABLED', 'SELECTED', 'HEALTH'].join('\t'));
        for (const agent of result.agents) {
            console.log(
                [
                    agent.id,
                    agent.name,
                    String(agent.enabled),
                    String(agent.selected),
                    agent.health,
                ].join('\t'),
            );
        }
        return 0;
    }
    if (action === 'current') {
        const activeAgent = selection.getActiveAgent(root);
        console.log(`Active agent: ${activeAgent || 'not selected'}`);
        return 0;
    }
    if (action === 'use') {
        if (
            !agentId ||
            extra.length ||
            !root ||
            !fs.existsSync(root) ||
            !fs.statSync(root).isDirectory()
        ) {
            throw selection.selectionError('AGENT_ID_REQUIRED', 'usage: faif agent use <agent>');
        }
        selection.setActiveAgent(agentId, { project: root });
        console.log(`Active agent: ${agentId}`);
        return 0;
    }
    throw selection.selectionError('AGENT_COMMAND_INVALID', 'usage: faif agent <list|current|use>');
}

if (require.main === module) {
    try {
        process.exitCode = run();
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}

module.exports = { arg, projectRoot, positionalArgs, listAgents, run };
