#!/usr/bin/env node
// Deterministic verification confidence and acceptance gate.
// This is not a probability of correctness. It is a bounded evidence score.
const fs = require('fs');
const path = require('path');
const CONFIG = JSON.parse(
    fs.readFileSync(
        path.join(__dirname, '..', 'config', 'verification-confidence-v1.json'),
        'utf8',
    ),
);

function clamp(n, min = 0, max = 1) {
    return Math.max(min, Math.min(max, Number.isFinite(n) ? n : 0));
}
function judgeScore(verdict) {
    return CONFIG.judge[
        verdict === 'PASS'
            ? 'pass'
            : verdict === 'REWORK'
              ? 'rework'
              : verdict === 'INSUFFICIENT_EVIDENCE'
                ? 'insufficient'
                : 'notRun'
    ];
}

function calculate(verification, selfReview = null, judge = null, evidenceCompleteness = null) {
    const deterministic =
        verification?.status === 'PASS' ? 1 : verification?.status === 'WARN' ? 0.85 : 0;
    const self = selfReview
        ? selfReview.status === 'PASS'
            ? 1
            : selfReview.status === 'WARN'
              ? 0.9
              : 0
        : CONFIG.requireSelfReviewPass
          ? 0
          : 1;
    const judgeValue = judgeScore(judge?.verdict);
    const evidence = clamp(evidenceCompleteness == null ? 0 : Number(evidenceCompleteness));
    const w = CONFIG.weights;
    const score = Number(
        (
            deterministic * w.deterministic +
            self * w.selfReview +
            judgeValue * w.judge +
            evidence * w.evidenceCompleteness
        ).toFixed(3),
    );
    const reasons = [];
    if (CONFIG.minimumDeterministicPass && verification?.status === 'FAIL')
        reasons.push('deterministic verification failed');
    if (CONFIG.requireSelfReviewPass && selfReview?.status === 'FAIL')
        reasons.push('self-review failed');
    if (judge?.verdict === 'REWORK') reasons.push('judge requested REWORK');
    if (judge?.verdict === 'INSUFFICIENT_EVIDENCE')
        reasons.push('judge reported insufficient evidence');
    if (evidence < CONFIG.minimumEvidenceCompleteness)
        reasons.push(`evidence completeness ${evidence} < ${CONFIG.minimumEvidenceCompleteness}`);
    if (score < CONFIG.minimumAcceptanceConfidence)
        reasons.push(`confidence ${score} < ${CONFIG.minimumAcceptanceConfidence}`);
    const accepted = reasons.length === 0;
    return {
        schemaVersion: 1,
        score,
        accepted,
        reasons,
        components: {
            deterministic,
            selfReview: self,
            judge: judgeValue,
            evidenceCompleteness: evidence,
        },
        thresholds: {
            minimumAcceptanceConfidence: CONFIG.minimumAcceptanceConfidence,
            minimumEvidenceCompleteness: CONFIG.minimumEvidenceCompleteness,
        },
    };
}

if (require.main === module) {
    const input = JSON.parse(process.argv.find((a) => a.startsWith('--input='))?.slice(8) || '{}');
    console.log(
        JSON.stringify(
            calculate(
                input.verification,
                input.selfReview,
                input.judge,
                input.evidenceCompleteness,
            ),
            null,
            2,
        ),
    );
}
module.exports = { calculate, judgeScore };
