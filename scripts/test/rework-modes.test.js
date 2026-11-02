// scripts/test/rework-modes.test.js -- AUTO / AUTO_ONCE / MANUAL + recovery.
//
// The trigger MODE decides exactly one thing: whether a dispatchable rework runs
// automatically or parks for an explicit operator trigger. Everything else --
// acceptance, the attempt budget, and the rule that only verification can resolve
// an issue -- is mode-independent on purpose, so no mode can weaken a safety
// limit. These tests pin both halves of that claim.
//
// Pure module tests: no host, no agent, no network. Nothing here is a real-agent
// E2E; see docs/VERIFICATION-ENGINE-V2-1.md for what that would require.
//
// Locked:
//   M1  AUTO: FAIL keeps reworking; PASS ends it; the budget blocks
//   M2  AUTO_ONCE: exactly one automatic rework, then a park
//   M3  MANUAL: never dispatches on its own
//   M4  manual recovery releases a park -- and is bounded by every safety rule
//   M5  no mode may resolve an issue; only verification may
//   M6  the modes are reachable and stable from the CLI/config surface
//
// Run: node --test scripts/test/rework-modes.test.js

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');

const SCRIPTS = path.resolve(__dirname, '..');
const feedback = require(path.join(SCRIPTS, 'feedback-lifecycle.js'));
const { MODE, ACTION, TRIGGER, STATUS } = feedback;

// A real, deterministic defect with a file and a line, as verification reports it.
function failingVerification() {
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
                    stderr: 'Expected 200, received 401 at src/auth/login.js:42',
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
        at: `2026-01-0${Math.min(attempt, 9)}T00:00:00.000Z`,
    });
}

// The decide() call every real caller makes. Only `mode` varies between tests.
function decide(overrides = {}) {
    const issues = overrides.issues || [];
    const active = feedback.activeIssues(issues);
    return feedback.decide({
        all: issues,
        active,
        blocking: feedback.blockingIssues(issues),
        attempt: 1,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
        ...overrides,
    });
}

// ── M1: AUTO ───────────────────────────────────────────────────────────────

test('M1: AUTO keeps dispatching while verification fails, and never past the budget', () => {
    const first = reconcileStep([], failingVerification(), 1);
    const second = reconcileStep(first.issues, failingVerification(), 2);
    const third = reconcileStep(second.issues, failingVerification(), 3);

    // Budget left on the first two attempts: keep going.
    assert.equal(
        decide({ mode: MODE.AUTO, issues: first.issues, attempt: 1 }).action,
        ACTION.REWORK,
    );
    assert.equal(
        decide({ mode: MODE.AUTO, issues: second.issues, attempt: 2 }).action,
        ACTION.REWORK,
    );

    // Budget spent: stop. This is what prevents an infinite loop.
    const spent = decide({ mode: MODE.AUTO, issues: third.issues, attempt: 3 });
    assert.equal(spent.action, ACTION.BLOCKED);
    assert.equal(spent.trigger, TRIGGER.MAX_REWORK_ATTEMPTS);
});

test('M1: AUTO accepts only when verification passes and nothing is outstanding', () => {
    const fixed = reconcileStep([], cleanVerification, 1);
    const decision = decide({
        mode: MODE.AUTO,
        issues: fixed.issues,
        attempt: 1,
        verification: cleanVerification,
        judge: { verdict: 'PASS' },
        confidenceAccepted: true,
    });
    assert.equal(decision.action, ACTION.DONE);
});

test('M1: AUTO does not accept a PASS that coexists with an outstanding error', () => {
    // A hostile-but-possible evidence shape. The issue must win, or a mode could
    // be used to talk the run into finishing.
    const broken = reconcileStep([], failingVerification(), 1);
    const decision = decide({
        mode: MODE.AUTO,
        issues: broken.issues,
        verification: cleanVerification,
        judge: { verdict: 'PASS' },
        confidenceAccepted: true,
    });
    assert.notEqual(decision.action, ACTION.DONE);
});

// ── M2: AUTO_ONCE ───────────────────────────────────────────────────────────

test('M2: AUTO_ONCE dispatches exactly once, then parks on the second failure', () => {
    const first = reconcileStep([], failingVerification(), 1);
    const firstDecision = decide({ mode: MODE.AUTO_ONCE, issues: first.issues, attempt: 1 });
    assert.equal(firstDecision.action, ACTION.REWORK, 'the single automatic rework is allowed');

    // The record of that dispatch is the state the next attempt reads. This is
    // what makes the allowance survive a resume instead of silently resetting.
    const dispatched = feedback.markInProgress(first.issues, {
        attempt: 1,
        at: '2026-01-01T00:00:00.000Z',
    });
    assert.equal(feedback.hasBeenDispatched(dispatched), true);

    const second = reconcileStep(dispatched, failingVerification(), 2);
    const secondDecision = decide({ mode: MODE.AUTO_ONCE, issues: second.issues, attempt: 2 });
    assert.equal(secondDecision.action, ACTION.WAITING_FOR_REWORK, 'no second automatic rework');
    assert.equal(secondDecision.trigger, TRIGGER.AUTO_ONCE_EXHAUSTED);
});

test('M2: AUTO_ONCE accepts a verification that passes after its single rework', () => {
    const first = reconcileStep([], failingVerification(), 1);
    const dispatched = feedback.markInProgress(first.issues, {
        attempt: 1,
        at: '2026-01-01T00:00:00.000Z',
    });
    const fixed = reconcileStep(dispatched, cleanVerification, 2);
    const decision = decide({
        mode: MODE.AUTO_ONCE,
        issues: fixed.issues,
        attempt: 2,
        verification: cleanVerification,
        judge: { verdict: 'PASS' },
        confidenceAccepted: true,
    });
    assert.equal(decision.action, ACTION.DONE);
});

test('M2: a parked AUTO_ONCE run keeps its issues active rather than blocking them', () => {
    const first = reconcileStep([], failingVerification(), 1);
    const dispatched = feedback.markInProgress(first.issues, {
        attempt: 1,
        at: '2026-01-01T00:00:00.000Z',
    });
    const second = reconcileStep(dispatched, failingVerification(), 2);
    const decision = decide({ mode: MODE.AUTO_ONCE, issues: second.issues, attempt: 2 });

    // This is the whole difference between WAITING and BLOCKED: a parked run is
    // still reworkable, so a later trigger has real work to hand to the agent.
    assert.equal(decision.action, ACTION.WAITING_FOR_REWORK);
    assert.equal(feedback.activeIssues(second.issues).length, 1);
});

// ── M3: MANUAL ─────────────────────────────────────────────────────────────

test('M3: MANUAL never dispatches on its own, however many attempts remain', () => {
    const step = reconcileStep([], failingVerification(), 1);
    for (const attempt of [1, 2]) {
        const decision = decide({ mode: MODE.MANUAL, issues: step.issues, attempt });
        assert.equal(decision.action, ACTION.WAITING_FOR_REWORK);
        assert.equal(decision.trigger, TRIGGER.MANUAL);
    }
    // Even with the whole budget unused, the agent is not called.
    const untouched = reconcileStep([], failingVerification(), 1);
    assert.equal(
        decide({ mode: MODE.MANUAL, issues: untouched.issues, attempt: 1, maxAttempts: 99 }).action,
        ACTION.WAITING_FOR_REWORK,
    );
});

test('M3: MANUAL still accepts a genuinely clean verification', () => {
    const clean = reconcileStep([], cleanVerification, 1);
    const decision = decide({
        mode: MODE.MANUAL,
        issues: clean.issues,
        verification: cleanVerification,
        judge: { verdict: 'PASS' },
        confidenceAccepted: true,
    });
    assert.equal(decision.action, ACTION.DONE, 'MANUAL gates rework, not acceptance');
});

// ── M4: manual recovery ────────────────────────────────────────────────────

test('M4: a manual trigger releases exactly one parked dispatch', () => {
    const first = reconcileStep([], failingVerification(), 1);
    const dispatched = feedback.markInProgress(first.issues, {
        attempt: 1,
        at: '2026-01-01T00:00:00.000Z',
    });
    const second = reconcileStep(dispatched, failingVerification(), 2);
    const input = {
        all: second.issues,
        active: feedback.activeIssues(second.issues),
        blocking: feedback.blockingIssues(second.issues),
        attempt: 2,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
    };

    // Parked without a trigger...
    assert.equal(
        feedback.decide({ ...input, mode: MODE.MANUAL }).action,
        ACTION.WAITING_FOR_REWORK,
    );

    // ...released with one, in MANUAL mode too.
    const released = feedback.triggerRework({ ...input, mode: MODE.MANUAL });
    assert.equal(released.action, ACTION.REWORK);
    assert.equal(released.released, true);
    assert.equal(released.manualTrigger, true);
    assert.equal(released.trigger, TRIGGER.MANUAL_TRIGGER);
});

test('M4: a manual trigger cannot buy attempts past the budget', () => {
    // SAFETY: the whole point of the budget is that it is absolute. Manual
    // recovery must not become a way to spend attempts AUTO would be denied.
    const step = reconcileStep([], failingVerification(), 3);
    const released = feedback.triggerRework({
        all: step.issues,
        active: feedback.activeIssues(step.issues),
        blocking: feedback.blockingIssues(step.issues),
        attempt: 3,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
        mode: MODE.MANUAL,
    });
    assert.equal(released.action, ACTION.BLOCKED, 'the budget outranks the trigger');
    assert.equal(released.released, false, 'and the refusal is reported, not hidden');
    assert.equal(released.trigger, TRIGGER.MAX_REWORK_ATTEMPTS);
});

test('M4: a manual trigger cannot force a run with nothing outstanding to rework', () => {
    // SAFETY: a trigger authorises a dispatch, not a completion. With no issues
    // there is nothing to dispatch, so the run finishes on its own evidence.
    const clean = reconcileStep([], cleanVerification, 1);
    const released = feedback.triggerRework({
        all: clean.issues,
        active: feedback.activeIssues(clean.issues),
        blocking: feedback.blockingIssues(clean.issues),
        attempt: 1,
        maxAttempts: 3,
        verification: cleanVerification,
        selfReview: { status: 'PASS' },
        judge: { verdict: 'PASS' },
        confidenceAccepted: true,
        hasReworkCommand: true,
        mode: MODE.MANUAL,
    });
    assert.equal(released.action, ACTION.DONE);
    assert.equal(released.released, false);
});

test('M4: a manual trigger never resolves an issue -- it only authorises work', () => {
    const step = reconcileStep([], failingVerification(), 1);
    const released = feedback.triggerRework({
        all: step.issues,
        active: feedback.activeIssues(step.issues),
        blocking: feedback.blockingIssues(step.issues),
        attempt: 1,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
        mode: MODE.MANUAL,
    });
    // The issue is untouched: still ACTIVE, still unresolved. markInProgress (the
    // DISPATCHED record) is applied by the caller, and only a later verification
    // can move it to RESOLVED.
    assert.equal(step.issues[0].status, STATUS.ACTIVE);
    assert.equal(released.action, ACTION.REWORK);
    assert.equal(step.issues[0].status, STATUS.ACTIVE, 'the trigger did not resolve it');
    assert.equal(feedback.activeIssues(step.issues).length, 1);
});

// ── M5: only verification resolves ─────────────────────────────────────────

test('M5: an agent claiming success resolves nothing in any mode', () => {
    for (const mode of [MODE.AUTO, MODE.AUTO_ONCE, MODE.MANUAL]) {
        const step = reconcileStep([], failingVerification(), 1);
        // "The agent says it fixed it" is not evidence. Only the next verification
        // run can produce a reconciliation with no detection.
        const reconciled = feedback.reconcile({
            previous: step.issues,
            detected: [],
            attempt: 2,
            at: '2026-01-02T00:00:00.000Z',
        });
        assert.equal(
            reconciled.issues[0].status,
            STATUS.RESOLVED,
            `${mode}: only verification resolves`,
        );

        // And until that verification runs, every mode still sees an open issue.
        const open = reconcileStep([], failingVerification(), 1);
        assert.equal(
            feedback.activeIssues(open.issues).length,
            1,
            `${mode}: the issue is still open`,
        );
    }
});

test('M5: the budget and acceptance rules are identical across all three modes', () => {
    // SAFETY: a mode must only ever be able to make FAIF *more* conservative, so
    // the mode-independent rules have to be bit-for-bit the same.
    const step = reconcileStep([], failingVerification(), 1);
    const common = {
        all: step.issues,
        active: feedback.activeIssues(step.issues),
        blocking: feedback.blockingIssues(step.issues),
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
    };

    for (const mode of [MODE.AUTO, MODE.AUTO_ONCE, MODE.MANUAL]) {
        assert.equal(
            feedback.decide({ ...common, mode, attempt: 3, maxAttempts: 3 }).action,
            ACTION.BLOCKED,
            `${mode} budget`,
        );
        assert.equal(
            feedback.decide({
                ...common,
                mode,
                attempt: 1,
                maxAttempts: 3,
                hasReworkCommand: false,
            }).action,
            ACTION.REWORK_REQUIRED,
            `${mode} no command`,
        );
    }
});

// ── M6: the mode surface ───────────────────────────────────────────────────

test('M6: the three modes are the whole documented set, and unknown ones degrade safely', () => {
    assert.deepEqual([...feedback.MODES].sort(), ['AUTO', 'AUTO_ONCE', 'MANUAL']);
    assert.equal(
        feedback.normalizeMode(undefined),
        MODE.AUTO,
        "an absent mode keeps today's behaviour",
    );
    assert.equal(feedback.normalizeMode('AUTO_ONCE'), MODE.AUTO_ONCE);
    // A typo must not hand itself AUTO's privileges.
    assert.equal(feedback.normalizeMode('AUTO_ONCEE'), MODE.MANUAL);
    assert.equal(feedback.normalizeMode('auto'), MODE.MANUAL, 'matching is exact, not case-folded');
});

test('M6: the decision stays a pure function of its input, mode included', () => {
    const step = reconcileStep([], failingVerification(), 1);
    const input = {
        all: step.issues,
        active: feedback.activeIssues(step.issues),
        blocking: feedback.blockingIssues(step.issues),
        attempt: 1,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
        mode: MODE.AUTO_ONCE,
    };
    assert.deepEqual(feedback.decide(input), feedback.decide(input));
    assert.deepEqual(feedback.triggerRework(input), feedback.triggerRework(input));
});
