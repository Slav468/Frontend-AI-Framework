#!/usr/bin/env node
// FAIF Unified Diagnostics v1 — deterministic, read-only health aggregation.
const fs = require('fs');
const path = require('path');
const eventSchema = require('./event-schema');
const integrity = require('./runtime-integrity');
const reproAudit = require('./reproducibility-audit');
const SEVERITY = { INFO: 0, WARN: 1, ERROR: 2, BLOCKED: 3 };
function item(code, severity, message, details = {}, remediation = []) {
    return { schemaVersion: 1, code, severity, message, details, remediation };
}
function exists(p) {
    return fs.existsSync(p);
}
function diagnose(project = process.cwd(), opts = {}) {
    project = path.resolve(project);
    const faif = path.join(project, '.faif');
    const out = [];
    const statePath = path.join(faif, 'runtime-state.json');
    if (!exists(statePath)) {
        out.push(
            item('RUNTIME_STATE_MISSING', 'BLOCKED', 'Runtime state is missing', {}, [
                'Run a FAIF runtime task first.',
            ]),
        );
        return result(project, out);
    }
    let state;
    try {
        state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    } catch (e) {
        out.push(
            item(
                'RUNTIME_STATE_INVALID',
                'BLOCKED',
                'Runtime state is invalid',
                { error: e.message },
                ['Repair or recreate runtime state.'],
            ),
        );
        return result(project, out);
    }
    out.push(
        item('RUNTIME_STATE_PRESENT', 'INFO', 'Runtime state is present', {
            runId: state.runId,
            status: state.status,
        }),
    );
    const ev = eventSchema.validateEvents(eventSchema.read(project));
    if (ev.status === 'FAIL')
        out.push(
            item(
                'EVENT_SCHEMA_INVALID',
                'ERROR',
                'Runtime events fail schema validation',
                { problems: ev.problems },
                ['Inspect runtime-events.jsonl and rerun evidence:events.'],
            ),
        );
    else
        out.push(
            item('EVENT_SCHEMA_VALID', 'INFO', 'Runtime event evidence is schema-valid', {
                runId: state.runId,
                eventCount: ev.count,
            }),
        );
    const integ = integrity.check(project);
    if (integ.status === 'FAIL')
        out.push(
            item(
                'EVIDENCE_INTEGRITY_FAIL',
                'BLOCKED',
                'Evidence integrity check failed',
                { problems: integ.problems || [integ.reason] },
                ['Do not treat the run as reproducible; inspect or regenerate terminal evidence.'],
            ),
        );
    else
        out.push(
            item('EVIDENCE_INTEGRITY_PASS', 'INFO', 'Evidence integrity is valid', {
                runId: integ.runId,
            }),
        );
    const reproPath = path.join(faif, `reproducibility-${state.runId}.json`);
    if (exists(reproPath)) {
        try {
            const ra = reproAudit.audit(JSON.parse(fs.readFileSync(reproPath, 'utf8')));
            if (ra.status === 'FAIL')
                out.push(
                    item(
                        'REPRODUCIBILITY_AUDIT_FAIL',
                        'ERROR',
                        'Reproducibility manifest audit failed',
                        { problems: ra.problems },
                        ['Regenerate the reproducibility manifest and rerun the audit.'],
                    ),
                );
            else
                out.push(
                    item(
                        'REPRODUCIBILITY_AUDIT_PASS',
                        'INFO',
                        'Reproducibility manifest is valid',
                        {
                            runId: ra.runId,
                        },
                    ),
                );
        } catch (e) {
            out.push(
                item(
                    'REPRODUCIBILITY_MANIFEST_INVALID',
                    'ERROR',
                    'Reproducibility manifest cannot be parsed',
                    { error: e.message },
                    ['Regenerate the reproducibility manifest.'],
                ),
            );
        }
    } else
        out.push(
            item(
                'REPRODUCIBILITY_MISSING',
                'WARN',
                'Reproducibility manifest is missing',
                { runId: state.runId },
                ['Run the reproducibility command for this run.'],
            ),
        );
    if (state.acceptanceGate?.status === 'FAIL')
        out.push(
            item(
                'ACCEPTANCE_GATE_FAIL',
                'BLOCKED',
                'Acceptance gate is failed',
                { reason: state.acceptanceGate.reason || null },
                ['Resolve verification failures before accepting the run.'],
            ),
        );
    if (state.agentSelection?.status === 'NO_ELIGIBLE_AGENT')
        out.push(
            item(
                'NO_ELIGIBLE_AGENT',
                'BLOCKED',
                'No eligible coding agent was selected',
                { agentSelection: state.agentSelection },
                ['Configure an eligible host agent or provide an explicit implementation command.'],
            ),
        );
    return result(project, out, state.runId);
}
// A severity that does not match a known key used to score 0 — the same as INFO —
// so a diagnostic with a trailing space, the wrong case, or the wrong word
// ("BLOCKER" for "BLOCKED") was reported as a clean PASS, and the summary buckets
// summed to zero while total was 1. An unclassifiable diagnostic is not harmless.
// Normalised before lookup, and anything still unrecognised fails safe at ERROR.
function severityOf(value) {
    const key = String(value ?? '')
        .trim()
        .toUpperCase();
    return Object.prototype.hasOwnProperty.call(SEVERITY, key) ? key : null;
}
function result(project, diagnostics, runId = null) {
    const classified = diagnostics.map((d) => ({
        diagnostic: d,
        severity: severityOf(d.severity),
    }));
    const max = Math.max(
        ...classified.map((x) => (x.severity === null ? 2 : SEVERITY[x.severity])),
        0,
    );
    const status = max >= 3 ? 'BLOCKED' : max >= 2 ? 'ERROR' : max >= 1 ? 'WARN' : 'PASS';
    const buckets = { info: 0, warn: 0, error: 0, blocked: 0, unclassified: 0 };
    for (const x of classified) {
        buckets[x.severity === null ? 'unclassified' : x.severity.toLowerCase()] += 1;
    }
    return {
        schemaVersion: 1,
        diagnosticSchemaVersion: 1,
        type: 'FAIF_UNIFIED_DIAGNOSTICS',
        deterministic: true,
        project,
        runId,
        status,
        summary: { total: diagnostics.length, ...buckets },
        unclassified: classified
            .filter((x) => x.severity === null)
            .map((x) => ({ id: x.diagnostic.id, severity: x.diagnostic.severity ?? null })),
        diagnostics,
    };
}
function main() {
    const args = process.argv.slice(2);
    const project = args.find((a) => a.startsWith('--project='))?.slice(10) || process.cwd();
    const out = args.find((a) => a.startsWith('--output='))?.slice(9);
    const r = diagnose(project);
    if (out) fs.writeFileSync(path.resolve(out), JSON.stringify(r, null, 2) + '\n');
    console.log(JSON.stringify(r, null, 2));
    if (r.status === 'BLOCKED' || r.status === 'ERROR') process.exit(1);
}
if (require.main === module) main();
module.exports = { diagnose, result, item };
