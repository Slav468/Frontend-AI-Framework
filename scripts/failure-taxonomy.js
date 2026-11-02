#!/usr/bin/env node
// Deterministic benchmark failure taxonomy. It classifies observable failures
// only; it does not infer agent intent or fabricate missing evidence.
const fs = require('fs');
const path = require('path');

function arg(name, fallback = null) {
    const prefix = `${name}=`;
    const hit = process.argv.find((a) => a.startsWith(prefix));
    return hit ? hit.slice(prefix.length) : fallback;
}
function load(file) {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function classify(run) {
    if (!run || run.status === 'NOT_RUN') return 'NOT_RUN';
    if (run.status === 'COMMAND_FAIL') return 'AGENT_COMMAND_FAILURE';
    const evidence = run.runtimeEvidence || {};
    const metrics = run.metrics || {};
    const result = metrics.status;
    if (evidence.hasFailed && !evidence.hasComplete) return 'RUNTIME_FAILURE';
    if (!evidence.runId || !evidence.hasStart) return 'MISSING_RUNTIME_EVIDENCE';
    if (!evidence.hasRouted) return 'ROUTING_FAILURE';
    if (metrics.decisionTraceSchema !== 1) return 'ROUTER_EVIDENCE_MISSING';
    if (result !== 'PASS' && metrics.verification === 'FAIL') return 'VERIFICATION_FAILURE';
    if (metrics.verification !== 'PASS') return 'VERIFICATION_INCONCLUSIVE';
    if (metrics.verificationMetrics?.acceptanceGate === false) return 'ACCEPTANCE_GATE_FAILURE';
    if (
        metrics.verificationMetrics?.evidenceCompleteness != null &&
        metrics.verificationMetrics.evidenceCompleteness < 1
    )
        return 'INCOMPLETE_VERIFICATION_EVIDENCE';
    if (metrics.contextEfficiency != null && metrics.contextEfficiency <= 0)
        return 'CONTEXT_QUALITY_FAILURE';
    return 'PASS';
}
function summarize(rows) {
    const counts = {};
    for (const row of rows) counts[row.failureClass] = (counts[row.failureClass] || 0) + 1;
    return counts;
}
function main() {
    const input = path.resolve(arg('--input'));
    if (!input) throw new Error('--input=<matrix-report.json> is required');
    const report = load(input);
    const rows = (report.runs || []).map((run) => ({
        taskId: run.taskId,
        variant: run.variant,
        rep: run.rep,
        status: run.status,
        failureClass: classify(run),
        runId: run.runtimeEvidence?.runId || null,
        evidence: run.runtimeEvidence || null,
    }));
    const output = path.resolve(
        arg('--output', path.join(path.dirname(input), 'failure-taxonomy.json')),
    );
    const result = {
        schemaVersion: 1,
        source: path.basename(input),
        generatedAt: new Date().toISOString(),
        totalRuns: rows.length,
        summary: summarize(rows),
        byVariant: {},
        rows,
    };
    for (const variant of ['baseline', 'faif']) {
        const subset = rows.filter((x) => x.variant === variant);
        result.byVariant[variant] = { totalRuns: subset.length, summary: summarize(subset) };
    }
    fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
    console.log(`Failure taxonomy: ${rows.length} runs`);
    console.log(`Report: ${path.relative(process.cwd(), output)}`);
}
if (require.main === module) main();
module.exports = { classify, summarize };
