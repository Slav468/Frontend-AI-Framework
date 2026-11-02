#!/usr/bin/env node
// Agent adapter smoke: exercise the host-agent -> FAIF execution contract end-to-end.
// The supplied implement/rework commands stand in for a real host coding agent; FAIF
// never fabricates an external-agent result.
const fs = require('fs');
const path = require('path');
const { execute } = require('./agent-executor');

function arg(name, fallback = null) {
    const hit = process.argv.find((a) => a.startsWith(`${name}=`));
    return hit ? hit.slice(name.length + 1) : fallback;
}

async function main() {
    const project = path.resolve(arg('--project', process.cwd()));
    const task = arg('--task');
    const implementCommand = arg('--implement-command');
    const reworkCommand = arg('--rework-command');
    const maxAttempts = Number(arg('--max-attempts', '3'));
    if (!task) throw new Error('--task is required');
    if (!implementCommand) throw new Error('--implement-command is required');
    if (!fs.existsSync(project)) throw new Error(`project does not exist: ${project}`);

    const result = await execute({
        command: 'run',
        project,
        task,
        implementCommand,
        reworkCommand,
        maxAttempts,
        judge: false,
    });

    const stateFile = path.join(project, '.faif', 'runtime-state.json');
    const eventsFile = path.join(project, '.faif', 'runtime-events.jsonl');
    const contract = {
        contractVersion: result.contractVersion,
        runId: result.runId || null,
        status: result.status,
        task: result.task,
        routeTrace: result.route?.decisionTrace || result.decisionTrace || null,
        contextMetrics: result.context?.metrics || null,
        attempts: result.attempts?.length || 0,
        stateFileExists: fs.existsSync(stateFile),
        eventsFileExists: fs.existsSync(eventsFile),
        completeEvent: fs.existsSync(eventsFile)
            ? fs
                  .readFileSync(eventsFile, 'utf8')
                  .split('\n')
                  .filter(Boolean)
                  .some((line) => {
                      try {
                          return JSON.parse(line).type === 'runtime.complete';
                      } catch {
                          return false;
                      }
                  })
            : false,
    };

    console.log(JSON.stringify(contract, null, 2));
    if (result.status !== 'PASS') process.exitCode = 1;
}

if (require.main === module)
    main().catch((e) => {
        console.error(e.message);
        process.exit(1);
    });
module.exports = { main };
