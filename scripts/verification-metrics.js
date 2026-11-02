#!/usr/bin/env node
// Deterministic verification/rework quality metrics. Advisory only: hard
// verification failures remain authoritative and are never hidden by metrics.
function finite(value) {
    return typeof value === 'number' && Number.isFinite(value);
}
function rate(n, d) {
    return d > 0 ? Number((n / d).toFixed(3)) : null;
}

const verificationConfidence = require('./verification-confidence');
const remediationPlan = require('./remediation-plan');

function calculate(verification, selfReview = null, judge = null, rework = null) {
    const gates = Array.isArray(verification?.checks?.qualityGates)
        ? verification.checks.qualityGates
        : [];
    const gateExecuted = gates.filter((x) => ['PASS', 'FAIL'].includes(x.status));
    const gatePasses = gateExecuted.filter((x) => x.status === 'PASS').length;
    const gateFailures = gateExecuted.filter((x) => x.status === 'FAIL').length;
    const gateSkips = gates.filter((x) => x.status === 'SKIP').length;
    const warnings = Number(verification?.summary?.warnings || 0);
    const hardFailures = Number(verification?.summary?.hardFailures || 0);
    const changedFiles = Number(verification?.summary?.changedFiles || 0);
    const maxFiles = Number(verification?.checks?.changedFiles?.maxFiles || 0);
    const deterministicPass = verification?.status === 'PASS';
    const selfReviewPass = !selfReview || selfReview.status === 'PASS';
    const judgePass = !judge || judge.verdict === 'PASS';
    const reworkExecuted = Boolean(rework);

    const evidenceComponents = [
        verification?.status ? 1 : 0,
        verification?.checks?.qualityGates ? 1 : 0,
        verification?.checks?.changedFiles ? 1 : 0,
        verification?.checks?.taskSignal ? 1 : 0,
        selfReview ? 1 : 0,
    ];
    const evidenceCompleteness = rate(
        evidenceComponents.reduce((a, b) => a + b, 0),
        evidenceComponents.length,
    );

    return {
        schemaVersion: 1,
        deterministicPass,
        gatePassRate: rate(gatePasses, gateExecuted.length),
        gateFailureRate: rate(gateFailures, gateExecuted.length),
        gateSkipRate: rate(gateSkips, gates.length),
        warningCount: warnings,
        hardFailureCount: hardFailures,
        changedFiles,
        changedFileBudgetUtilization:
            maxFiles > 0 ? Number((changedFiles / maxFiles).toFixed(3)) : null,
        taskSignalStatus: verification?.checks?.taskSignal?.status || 'UNKNOWN',
        selfReviewStatus: selfReview?.status || 'NOT_RUN',
        judgeVerdict: judge?.verdict || 'NOT_RUN',
        reworkExecuted,
        reworkStatus: rework?.status || 'NOT_RUN',
        evidenceCompleteness,
        acceptanceGate: deterministicPass && selfReviewPass && judgePass,
        confidence: verificationConfidence.calculate(
            verification,
            selfReview,
            judge,
            evidenceCompleteness,
        ),
        remediation: remediationPlan.build(verification, selfReview, judge),
    };
}

module.exports = { calculate };
