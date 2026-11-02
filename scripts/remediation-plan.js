#!/usr/bin/env node
// Deterministic remediation planner. It proposes bounded next actions; it never edits source code.
function build(verification, selfReview = null, judge = null) {
    const actions = [];
    for (const gate of verification?.checks?.qualityGates || [])
        if (gate.status === 'FAIL')
            actions.push({
                type: 'QUALITY_GATE_FAILURE',
                id: gate.id,
                action: `Fix failing ${gate.id} gate and rerun verification.`,
            });
    if (verification?.checks?.changedFiles?.status === 'FAIL')
        actions.push({
            type: 'CHANGE_SCOPE',
            action: 'Reduce changed-file scope to the configured acceptance budget.',
        });
    if (verification?.checks?.taskSignal?.status === 'WARN')
        actions.push({
            type: 'TASK_SIGNAL',
            action: 'Ensure the implementation changes the files/signals implied by the task.',
        });
    if (selfReview?.status === 'FAIL')
        actions.push({
            type: 'SELF_REVIEW',
            action: 'Resolve all blocking self-review issues before rework is accepted.',
        });
    if (judge?.verdict === 'INSUFFICIENT_EVIDENCE')
        actions.push({
            type: 'EVIDENCE',
            action: 'Collect missing verification evidence; do not infer success.',
        });
    if (judge?.verdict === 'REWORK')
        actions.push({
            type: 'JUDGE_REWORK',
            action: 'Apply judge issues, then rerun deterministic verification and self-review.',
        });
    return { schemaVersion: 1, deterministic: true, actions };
}
module.exports = { build };
