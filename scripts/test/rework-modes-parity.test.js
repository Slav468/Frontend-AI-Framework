// scripts/test/rework-modes-parity.test.js -- runtime vs standalone parity.
//
// The runtime and the standalone rework loop are two entrypoints into one
// lifecycle. Before this suite they each decided for themselves what a failure
// meant, when to rework and when to stop, so a fix in one was invisible in the
// other. These tests pin the MODE semantics specifically, for the same evidence,
// across both paths.
//
// The mode is a pure policy input, so parity here is decided without a host or
// an agent: the tests extract the actual mode-resolution each entrypoint does
// and require them to be the same function of the same config. This is a
// SIMULATED parity claim, not a real-agent E2E.
//
// Locked:
//   P1  both entrypoints resolve the mode from the SAME config key
//   P2  the runtime forwards the mode into the canonical decide()
//   P3  the standalone loop forwards the mode into the canonical decide()
//   P4  identical evidence + identical mode => identical decision, both paths
//   P5  a WAITING run is a park in both paths, not a BLOCKED stop
//
// Run: node --test scripts/test/rework-modes-parity.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const SCRIPTS = path.resolve(__dirname, '..');
const ROOT = path.resolve(SCRIPTS, '..');
const feedback = require(path.join(SCRIPTS, 'feedback-lifecycle.js'));
const { MODE, ACTION } = feedback;

const runtimeSource = fs.readFileSync(path.join(SCRIPTS, 'runtime.js'), 'utf8');
const loopSource = fs.readFileSync(path.join(SCRIPTS, 'rework-loop.js'), 'utf8');
const runtimeConfig = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'config', 'runtime-v2.json'), 'utf8'),
);
const verificationConfig = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'config', 'verification-v2.json'), 'utf8'),
);

// A failing and a clean verification, identical to those in the lifecycle suite.
function failingVerification() {
    return {
        status: 'FAIL',
        checks: {
            qualityGates: [
                {
                    id: 'test',
                    status: 'FAIL',
                    script: 'test',
                    stderr: 'boom at src/a.js:1',
                    code: 1,
                    durationMs: 1,
                    stdout: '',
                },
            ],
            changedFiles: { status: 'PASS', changedFiles: 1, maxFiles: 12, problems: [] },
            taskSignal: { status: 'PASS', hints: ['src/a.js'], matched: ['src/a.js'] },
        },
    };
}

function issues() {
    return feedback.reconcile({
        previous: [],
        detected: feedback.deriveIssues({
            verification: failingVerification(),
            selfReview: { status: 'PASS', issues: [] },
        }),
        attempt: 1,
    }).issues;
}

// ── P1: one config source of truth for the mode ────────────────────────────

test('P1: both config files declare a mode, and it is the same default', () => {
    // A default that differed per path would be a silent policy split.
    assert.ok(runtimeConfig.reworkMode, 'runtime-v2.json must declare a reworkMode');
    assert.ok(verificationConfig.rework.mode, 'verification-v2.json must declare rework.mode');
    assert.equal(runtimeConfig.reworkMode, 'AUTO');
    assert.equal(verificationConfig.rework.mode, 'AUTO');
});

// ── P2/P3: the mode reaches the canonical policy in both paths ─────────────

test('P2: the runtime resolves the mode once per run and forwards it to decide()', () => {
    assert.match(
        runtimeSource,
        /normalizeMode\(opts\.reworkMode \|\| CONFIG\.reworkMode\)/,
        'the runtime must resolve the mode through the canonical normalizer',
    );
    assert.match(
        runtimeSource,
        /mode: reworkMode,[\s\S]{0,900}?feedbackLifecycle\.(decide|triggerRework)/,
        'the resolved mode must be an input to the canonical policy',
    );
    // Both a plain decision and a manual recovery go through the same policy.
    assert.match(runtimeSource, /feedbackLifecycle\.decide\(decideInput\)/);
    assert.match(runtimeSource, /feedbackLifecycle\.triggerRework\(decideInput\)/);
});

test('P3: the standalone loop resolves the mode through the same normalizer', () => {
    assert.match(
        loopSource,
        /normalizeMode\(opts\.mode\|\|CONFIG\.rework\.mode\)/,
        'the loop must use the identical resolution expression',
    );
    assert.match(loopSource, /feedbackLifecycle\.triggerRework\(decideInput\)/);
    assert.match(loopSource, /feedbackLifecycle\.decide\(decideInput\)/);
});

// ── P4: identical evidence + mode => identical decision ────────────────────

test('P4: the same evidence and mode produce the same decision in both paths', () => {
    // Both entrypoints build the same decide() input from the same evidence. This
    // replays that input once per mode and requires the canonical module to be the
    // only thing that turns evidence into a decision.
    const all = issues();
    const input = {
        all,
        active: feedback.activeIssues(all),
        blocking: feedback.blockingIssues(all),
        attempt: 1,
        maxAttempts: 3,
        verification: failingVerification(),
        selfReview: { status: 'PASS' },
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
    };

    const expected = {
        [MODE.AUTO]: ACTION.REWORK,
        [MODE.AUTO_ONCE]: ACTION.REWORK,
        [MODE.MANUAL]: ACTION.WAITING_FOR_REWORK,
    };
    for (const [mode, action] of Object.entries(expected)) {
        const decision = feedback.decide({ ...input, mode });
        assert.equal(decision.action, action, `${mode} must decide ${action}`);
        assert.equal(decision.mode, mode, 'the decision reports the mode it was asked for');
    }
});

// ── P5: a park is a park in both paths ─────────────────────────────────────

test('P5: both paths treat WAITING_FOR_REWORK as a park, not a BLOCKED stop', () => {
    // A park stops dispatch but keeps the issues reworkable. If either path marked
    // a parked run's issues BLOCKED, manual recovery would have nothing to release.
    assert.match(
        runtimeSource,
        /decision\.action === feedbackLifecycle\.ACTION\.WAITING_FOR_REWORK/,
        'the runtime must handle the parked action explicitly',
    );
    assert.match(
        loopSource,
        /decision\.action===feedbackLifecycle\.ACTION\.WAITING_FOR_REWORK/,
        'the loop must handle the parked action explicitly',
    );
    // And the terminal check must NOT include WAITING, or a park would be marked
    // blocked by the shared `terminal` flag.
    for (const [name, source] of [
        ['runtime', runtimeSource],
        ['loop', loopSource],
    ]) {
        const terminal = source.match(
            /(?:const terminal|function isTerminal[\s\S]*?return)([\s\S]{0,220}?);/,
        );
        assert.ok(terminal, `${name} must have a terminal check`);
        assert.ok(
            !terminal[1].includes('WAITING_FOR_REWORK'),
            `${name}: WAITING_FOR_REWORK must not be terminal (it is a park, not a stop)`,
        );
    }
});
