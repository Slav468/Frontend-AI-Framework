#!/usr/bin/env node
// FAIF Human-readable execution report v1. Read-only projection of runtime evidence.
const fs = require('fs');
const path = require('path');
const trace = require('./unified-trace');
const integrity = require('./runtime-integrity');
function arg(name, fallback = null) {
    const p = `${name}=`;
    const x = process.argv.find((a) => a.startsWith(p));
    return x ? x.slice(p.length) : fallback;
}
function build(project, runId) {
    project = path.resolve(project);
    const t = trace.build(project, runId);
    const i = integrity.check(project);
    const v = t.verificationMetrics || {};
    const lines = [
        '# FAIF Execution Report',
        '',
        '## Run',
        `- Run ID: \`${t.runId}\``,
        `- Task: ${t.task || '—'}`,
        `- Status: **${t.status}**`,
        `- Started: ${t.startedAt || '—'}`,
        `- Finished: ${t.finishedAt || '—'}`,
        `- Events: ${t.eventCount}`,
        `- Evidence integrity: **${i.status}**`,
        '',
        '## Pipeline',
        `- Sequence: ${t.sequence.join(' → ') || '—'}`,
        `- Route: ${t.route?.taskType || '—'} / ${t.route?.primaryTrigger || '—'}`,
        `- Context items: ${t.context?.selected?.length || 0}`,
        `- Rework attempts: ${t.attempts?.length || 0}`,
        '',
        '## Verification',
        `- Gate: ${v.acceptanceGate || '—'}`,
        `- Judge: ${v.judgeVerdict || '—'}`,
        `- Evidence completeness: ${v.evidenceCompleteness ?? '—'}`,
        `- Rework executed: ${v.reworkExecuted ?? '—'}`,
        '',
        '## Integrity',
        `- State/events manifest check: **${i.status}**`,
        i.problems?.length ? `- Problems: ${i.problems.join('; ')}` : '- Problems: none',
        '',
    ];
    return lines.join('\n');
}
function main() {
    const project = arg('--project', process.cwd());
    const out = arg(
        '--output',
        path.join(
            path.resolve(project),
            '.faif',
            `execution-report-${arg('--run-id') || 'latest'}.md`,
        ),
    );
    const report = build(project, arg('--run-id'));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, report);
    console.log(`Execution report: ${out}`);
}
if (require.main === module)
    try {
        main();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
module.exports = { build };
