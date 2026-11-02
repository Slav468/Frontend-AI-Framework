#!/usr/bin/env node
// Replay is evidence replay: it reconstructs and validates an existing run without re-running an agent.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const traceBuilder = require('./unified-trace');
function arg(name, fallback = null) {
    const p = `${name}=`;
    const hit = process.argv.find((a) => a.startsWith(p));
    return hit ? hit.slice(p.length) : fallback;
}
function sha(v) {
    return crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
}
function replay(project, runId) {
    const trace = traceBuilder.build(project, runId);
    const checks = {
        hasStart: trace.sequence[0] === 'runtime.start',
        hasTerminal: !!trace.terminal,
        runIdConsistent: trace.events.every((e) => e.runId === trace.runId),
        routerTrace: trace.events.some((e) => e.type === 'runtime.routed' && e.decisionTrace),
        contextMetrics: trace.events.some((e) => e.type === 'runtime.routed' && e.contextMetrics),
        verificationEvidence: trace.events.some((e) => e.type === 'runtime.verification'),
        eventSequenceStable: trace.integrity.eventSequenceHash === sha(trace.sequence),
    };
    return {
        schemaVersion: 1,
        mode: 'evidence-replay',
        runId: trace.runId,
        status: Object.values(checks).every(Boolean) ? 'REPLAYABLE' : 'INCOMPLETE',
        checks,
        eventCount: trace.eventCount,
        terminal: trace.terminal,
        integrity: trace.integrity,
        trace,
    };
}
function main() {
    const project = path.resolve(arg('--project', process.cwd()));
    const result = replay(project, arg('--run-id'));
    const out = path.resolve(
        arg('--output', path.join(project, '.faif', `replay-${result.runId}.json`)),
    );
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
    console.log(`Replay ${result.status}: ${result.runId}`);
    console.log(
        `Checks: ${Object.entries(result.checks).filter(([, v]) => v).length}/${Object.keys(result.checks).length}`,
    );
    console.log(`Report: ${out}`);
    if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
    if (result.status !== 'REPLAYABLE') process.exit(2);
}
if (require.main === module)
    try {
        main();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
module.exports = { replay };
