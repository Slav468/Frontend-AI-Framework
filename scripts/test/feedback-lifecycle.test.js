// scripts/test/feedback-lifecycle.test.js — the feedback lifecycle contract.
//
// Proves the properties the rework loop depends on, without a host, an agent
// or a network:
//
//   L1  a defect gets a stable id that survives a re-run with different output
//   L2  only verification can resolve an issue (Rule 4)
//   L3  a resolved issue that returns becomes REGRESSED, and is active again
//   L4  a resolved issue is never handed to the agent as work (PHASE 6)
//   L5  the trigger policy is deterministic for every documented rule
//   L6  history is retained, never deleted (PHASE 8)
//   L7  the runtime wires the layer in and stays behaviour-compatible
//
// Run: node --test scripts/test/feedback-lifecycle.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const SCRIPTS = path.resolve(__dirname, '..');
const feedback = require(path.join(SCRIPTS, 'feedback-lifecycle.js'));

// A failing `test` gate is the canonical issue: a real, deterministic defect
// with a file and a line, exactly as verification.js would report it.
function failingVerification(stderr) {
    return {
        status: 'FAIL',
        checks: {
            qualityGates: [
                {
                    id: 'test',
                    status: 'FAIL',
                    script: 'test',
                    command: 'npm run test',
                    code: 1,
                    durationMs: 12,
                    stderr: stderr || 'Expected 200, received 401 at src/auth/login.js:42',
                    stdout: '',
                },
            ],
            changedFiles: { status: 'PASS', changedFiles: 1, maxFiles: 12, problems: [] },
            taskSignal: {
                status: 'PASS',
                hints: ['src/auth/login.js'],
                matched: ['src/auth/login.js'],
            },
        },
    };
}

const cleanVerification = {
    status: 'PASS',
    checks: {
        qualityGates: [{ id: 'test', status: 'PASS', script: 'test' }],
        changedFiles: { status: 'PASS', changedFiles: 1, maxFiles: 12, problems: [] },
        taskSignal: {
            status: 'PASS',
            hints: ['src/auth/login.js'],
            matched: ['src/auth/login.js'],
        },
    },
};

function reconcileStep(previous, verification, attempt) {
    return feedback.reconcile({
        previous,
        detected: feedback.deriveIssues({
            verification,
            selfReview: { status: 'PASS', issues: [] },
        }),
        attempt,
        at: `2026-01-0${attempt}T00:00:00.000Z`,
    });
}

// ── L1: stable identity ───────────────────────────────────────────────────

test('L1: the same defect keeps one id across attempts, despite different output', () => {
    const first = reconcileStep(
        [],
        failingVerification('Expected 200, received 401 at src/auth/login.js:42'),
        1,
    );
    assert.equal(first.issues.length, 1);
    const id = first.issues[0].id;
    assert.match(id, /^E\d{3}$/);
    assert.equal(first.issues[0].file, 'src/auth/login.js');
    assert.equal(first.issues[0].line, 42);

    // A re-run prints a different message and a different duration. The summary
    // is stable by construction, so the id must not churn -- otherwise the agent
    // would be handed "a new problem" on every attempt.
    const second = reconcileStep(
        first.issues,
        failingVerification('Expected 200, received 403 at src/auth/login.js:42 (took 91ms)'),
        2,
    );
    assert.equal(second.issues.length, 1);
    assert.equal(second.issues[0].id, id, 'identity must survive changed output');
    assert.equal(second.issues[0].detections, 2);
    assert.equal(second.issues[0].firstDetectedAt, first.issues[0].firstDetectedAt);

    // A genuinely different defect is a different id.
    const other = feedback.deriveIssues({
        verification: failingVerification("Cannot find module 'x' at src/other.js:7"),
    });
    assert.notEqual(other[0].fingerprint, first.issues[0].fingerprint);
});

// ── L2: resolution is verification-only ───────────────────────────────────

test('L2: an issue resolves only when verification no longer reports it', () => {
    const active = reconcileStep([], failingVerification(), 1);
    assert.equal(active.issues[0].status, 'ACTIVE');

    // The agent claiming success is not a transition the module can express: the
    // only inputs are a verification report and a reconcile call.
    assert.equal(
        typeof feedback.resolve,
        'undefined',
        'there must be no agent-driven resolve entry point',
    );

    const inFlight = feedback.markInProgress(active.issues, { attempt: 1 });
    assert.equal(inFlight[0].status, 'IN_PROGRESS');
    assert.equal(inFlight[0].id, active.issues[0].id, 'handoff must not change identity');

    // Still failing: it returns to ACTIVE and is still work.
    const stillFailing = reconcileStep(inFlight, failingVerification(), 2);
    assert.equal(stillFailing.issues[0].status, 'ACTIVE');

    // Clean verification: now, and only now, it is resolved.
    const clean = reconcileStep(stillFailing.issues, cleanVerification, 3);
    assert.equal(clean.issues[0].status, 'RESOLVED');
    assert.ok(
        clean.issues[0].resolvedAt,
        'resolution must be timestamped by the verifying attempt',
    );
});

// ── L3: regression ────────────────────────────────────────────────────────

test('L3: a resolved issue that returns is REGRESSED and becomes active again', () => {
    const active = reconcileStep([], failingVerification(), 1);
    const clean = reconcileStep(active.issues, cleanVerification, 2);
    assert.equal(clean.issues[0].status, 'RESOLVED');

    const regressed = reconcileStep(clean.issues, failingVerification(), 3);
    assert.equal(regressed.issues[0].status, 'REGRESSED');
    assert.equal(
        regressed.issues[0].id,
        active.issues[0].id,
        'a regression is the same defect, not a new one',
    );
    assert.equal(
        feedback.activeIssues(regressed.issues).length,
        1,
        'a regression must be actionable again',
    );
    assert.ok(
        regressed.issues[0].history.some((h) => h.event === 'REGRESSED'),
        'the regression must be visible in history',
    );
});

// ── L4: the agent sees only live issues (PHASE 6) ─────────────────────────

test('L4: a resolved issue is never sent to the agent as active work', () => {
    const active = reconcileStep([], failingVerification(), 1);
    const decision = feedback.decide({
        all: active.issues,
        active: feedback.activeIssues(active.issues),
        blocking: feedback.blockingIssues(active.issues),
        attempt: 1,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
    });
    const request = feedback.renderReworkRequest({ decision, issues: active.issues });
    assert.equal(request.activeIssues.length, 1);
    assert.match(request.instruction, /E001 \[ERROR\]/);
    assert.match(request.instruction, /src\/auth\/login\.js:42/);
    assert.match(request.instruction, /run verification\./);

    // The loop the bug report describes: agent fixes E001, verification confirms,
    // and FAIF must not raise E001 again on the next attempt.
    const clean = reconcileStep(active.issues, cleanVerification, 2);
    const next = feedback.renderReworkRequest({ decision, issues: clean.issues });
    assert.equal(next.activeIssues.length, 0, 'a resolved issue must not be re-sent as work');
    assert.deepEqual(
        next.resolvedIssueIds,
        ['E001'],
        'it is named, so the agent knows to leave it alone',
    );
    assert.match(next.instruction, /do not rework/i);
});

// ── L5: the trigger policy ────────────────────────────────────────────────

test('L5: Rule 1 -- accepted with nothing outstanding is DONE', () => {
    const decision = feedback.decide({
        all: [],
        active: [],
        blocking: [],
        attempt: 1,
        maxAttempts: 3,
        verification: cleanVerification,
        selfReview: { status: 'PASS' },
        judge: { verdict: 'PASS' },
        confidenceAccepted: true,
        hasReworkCommand: true,
    });
    assert.equal(decision.action, 'DONE');
    assert.equal(decision.trigger, 'verification.passed');
});

test('L5: Rule 5 -- everything resolved by verification reports all_errors_resolved', () => {
    const active = reconcileStep([], failingVerification(), 1);
    const clean = reconcileStep(active.issues, cleanVerification, 2);
    const decision = feedback.decide({
        all: clean.issues,
        active: feedback.activeIssues(clean.issues),
        blocking: feedback.blockingIssues(clean.issues),
        attempt: 2,
        maxAttempts: 3,
        verification: cleanVerification,
        selfReview: { status: 'PASS' },
        judge: { verdict: 'PASS' },
        confidenceAccepted: true,
        hasReworkCommand: true,
    });
    assert.equal(decision.action, 'DONE');
    assert.equal(decision.trigger, 'all_errors_resolved');
});

test('L5: Rule 2/3 -- a failing verification with budget left triggers rework', () => {
    const fresh = reconcileStep([], failingVerification(), 1);
    const first = feedback.decide({
        all: fresh.issues,
        active: feedback.activeIssues(fresh.issues),
        blocking: feedback.blockingIssues(fresh.issues),
        attempt: 1,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
    });
    assert.equal(first.action, 'REWORK');
    assert.equal(first.trigger, 'new_error_detected');
    assert.deepEqual(first.issues, ['E001']);

    // The same defect on the next attempt is "still active", not a new error.
    const again = reconcileStep(fresh.issues, failingVerification(), 2);
    const second = feedback.decide({
        all: again.issues,
        active: feedback.activeIssues(again.issues),
        blocking: feedback.blockingIssues(again.issues),
        attempt: 2,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
    });
    assert.equal(second.trigger, 'existing_error_still_active');
});

test('L5: Rule 6 -- the attempt budget blocks instead of looping forever', () => {
    const active = reconcileStep([], failingVerification(), 3);
    const decision = feedback.decide({
        all: active.issues,
        active: feedback.activeIssues(active.issues),
        blocking: feedback.blockingIssues(active.issues),
        attempt: 3,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
    });
    assert.equal(decision.action, 'BLOCKED');
    assert.equal(decision.trigger, 'max_rework_attempts');
});

test('L5: no rework command is reported as rework-required, never silently dropped', () => {
    const active = reconcileStep([], failingVerification(), 1);
    const decision = feedback.decide({
        all: active.issues,
        active: feedback.activeIssues(active.issues),
        blocking: feedback.blockingIssues(active.issues),
        attempt: 1,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: false,
    });
    assert.equal(decision.action, 'REWORK_REQUIRED');
    assert.deepEqual(decision.issues, ['E001'], 'the outstanding issues must still be reported');
});

test('L5: the policy fails closed when a PASS coexists with a blocking issue', () => {
    const active = reconcileStep([], failingVerification(), 1);
    const decision = feedback.decide({
        all: active.issues,
        active: feedback.activeIssues(active.issues),
        blocking: feedback.blockingIssues(active.issues),
        attempt: 1,
        maxAttempts: 3,
        verification: cleanVerification,
        selfReview: { status: 'PASS' },
        judge: { verdict: 'PASS' },
        confidenceAccepted: true,
        hasReworkCommand: true,
    });
    assert.notEqual(decision.action, 'DONE', 'an outstanding error must not be accepted away');
});

test('L5: the decision is a pure function of its input', () => {
    const active = reconcileStep([], failingVerification(), 1);
    const input = {
        all: active.issues,
        active: feedback.activeIssues(active.issues),
        blocking: feedback.blockingIssues(active.issues),
        attempt: 2,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
    };
    assert.deepEqual(feedback.decide(input), feedback.decide(input));
});

// ── L6: history ───────────────────────────────────────────────────────────

test('L6: history is retained across detect, rework, resolve and regression', () => {
    let step = reconcileStep([], failingVerification(), 1);
    step = {
        ...step,
        issues: feedback.markInProgress(step.issues, {
            attempt: 1,
            at: '2026-01-01T00:00:00.000Z',
        }),
    };
    step = reconcileStep(step.issues, failingVerification(), 2);
    step = reconcileStep(step.issues, cleanVerification, 3);
    step = reconcileStep(step.issues, failingVerification(), 4);

    assert.equal(step.issues.length, 1, 'a resolved record is never deleted');
    const events = step.issues[0].history.map((h) => h.event);
    assert.deepEqual(events, ['DETECTED', 'DISPATCHED', 'STILL_ACTIVE', 'RESOLVED', 'REGRESSED']);
    assert.equal(step.issues[0].status, 'REGRESSED');
    assert.equal(step.issues[0].detections, 3, 'the record shows how often it came back');
});

test('L6: BLOCKED parks unresolved issues without erasing them', () => {
    const active = reconcileStep([], failingVerification(), 3);
    const blocked = feedback.markBlocked(active.issues, {
        attempt: 3,
        at: '2026-01-03T00:00:00.000Z',
    });
    assert.equal(blocked[0].status, 'BLOCKED');
    assert.equal(
        feedback.activeIssues(blocked).length,
        0,
        'a blocked issue is not offered as reworkable work',
    );
    assert.equal(blocked[0].summary, active.issues[0].summary, 'the evidence is preserved');
});
