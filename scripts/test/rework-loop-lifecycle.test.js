// scripts/test/rework-loop-lifecycle.test.js -- the STANDALONE rework path.
//
// The runtime and the standalone rework loop are two entrypoints into one
// lifecycle. Before this suite each decided for itself what a failure meant,
// when to rework and when to stop, so a fix in one was invisible in the other.
// These tests pin the standalone path to the canonical module
// (scripts/feedback-lifecycle.js) so the two cannot drift again.
//
// The agent is a deterministic local script standing in for a coding agent: it
// edits fixture files and is driven only by their contents, so a rerun
// reproduces the same lifecycle. No external provider is involved, and nothing
// here is a real-agent E2E.
//
// Locked:
//   S1  FAIL produces an identified issue and asks for rework
//   S2  an unresolved issue stays ACTIVE under the same id across attempts
//   S3  only verification resolves; an agent claim resolves nothing
//   S4  a resolved issue leaves the active payload
//   S5  only active issues reach the agent
//   S6  a returning issue keeps its id and is REGRESSED
//   S7  the attempt budget blocks instead of looping
//   S8  the documented CLI/API contract is unchanged
//   S9  parity with the canonical module / the runtime
//
// Run: node --test scripts/test/rework-loop-lifecycle.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const SCRIPTS = path.resolve(__dirname, '..');
const loop = require(path.join(SCRIPTS, 'rework-loop.js'));
const feedback = require(path.join(SCRIPTS, 'feedback-lifecycle.js'));

// The task must carry a path signal: the task-signal check tokenizes on
// [a-z0-9@#/_-], so a bare file name is not a signal but a path segment is.
const TASK = 'Repair src/artifact.ts so the project test passes.';

const quote = (v) => `"${String(v).replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;

// -- fixture ----------------------------------------------------------------
// A git-initialised host with all four verification gate scripts present, so
// verification can genuinely reach PASS once the work is done. A host that is
// not a git repository reports SKIP/WARN checks and therefore never reaches
// PASS -- in this loop and in the previous implementation alike -- which would
// make a "fixed" fixture look like a permanent failure.
const GATES = {
    typecheck: 'node noop.js',
    lint: 'node lint.js',
    test: 'node check.js',
    build: 'node noop.js',
};

// Two independent problems at once, so a test can watch one be resolved while
// the other stays open. The gates short-circuit at the first failure, so the
// second problem is the changed-files policy check rather than a second gate:
// an untracked file under node_modules/ is forbidden while the test gate fails.
function makeHost(opts = {}) {
    const host = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-rework-'));
    const git = (...args) => spawnSync('git', args, { cwd: host, encoding: 'utf8' });
    fs.writeFileSync(path.join(host, 'noop.js'), 'process.exit(0);\n');
    fs.writeFileSync(
        path.join(host, 'check.js'),
        "const fs=require('fs');process.exit(fs.readFileSync('src/artifact.ts','utf8').trim()==='PASS'?0:1);\n",
    );
    // lint.js must exist either way: verification runs the gates in a fixed order
    // and stops at the first failure, so a declared-but-absent script would fail
    // with "missing script" instead of the gate the test is actually about.
    fs.writeFileSync(path.join(host, 'lint.js'), 'process.exit(0);\n');
    fs.mkdirSync(path.join(host, 'src'));
    fs.writeFileSync(path.join(host, 'src', 'artifact.ts'), 'BROKEN\n');
    fs.writeFileSync(
        path.join(host, 'package.json'),
        JSON.stringify(
            {
                name: 'host',
                version: '1.0.0',
                scripts: { ...GATES },
            },
            null,
            2,
        ),
    );
    git('init');
    git('config', 'user.email', 'faif-rework@example.invalid');
    git('config', 'user.name', 'FAIF Rework Test');
    git('add', '-A');
    git('commit', '-m', 'base');
    if (opts.forbiddenPath) {
        fs.mkdirSync(path.join(host, 'node_modules'), { recursive: true });
        fs.writeFileSync(path.join(host, 'node_modules', 'junk.js'), 'module.exports=1;\n');
    }
    return host;
}

// A stand-in agent whose repair is decided by an explicit argument, so a test
// can model an agent that fixes things and one that only claims to.
function agentScript(host, body) {
    const file = path.join(host, `agent-${Math.random().toString(36).slice(2)}.js`);
    fs.writeFileSync(file, body);
    return file;
}

const FIXES_ARTIFACT = [
    "const fs=require('fs');",
    "if(process.argv.find(a=>a.startsWith('--fix='))){fs.writeFileSync('src/artifact.ts','PASS\\n');}",
    'process.exit(0);',
].join('\n');

const FIXES_NOTHING = 'process.exit(0);\n';

async function runLoop(host, opts = {}) {
    const agent = agentScript(host, opts.agentBody || FIXES_ARTIFACT);
    return loop.run(host, TASK, {
        reworkCommand: `${quote(process.execPath)} ${quote(agent)} --fix=yes`,
        judge: false,
        maxFiles: 12,
        maxAttempts: 3,
        ...opts.loop,
    });
}

// -- S1: FAIL -> identified issue -> rework ---------------------------------

test('S1: a verification FAIL yields an identified issue and requests rework', async () => {
    const host = makeHost();
    const result = await runLoop(host, { loop: { maxAttempts: 2 } });

    const first = result.attempts[0];
    assert.equal(first.verification.status, 'FAIL');
    assert.equal(first.decision.action, 'REWORK', 'an outstanding failure must ask for rework');
    assert.equal(first.decision.trigger, 'new_error_detected');
    assert.ok(first.feedback.issues.length > 0, 'the failure must be recorded as feedback');

    const gate = first.feedback.issues.find((i) => i.checkId === 'test');
    assert.ok(
        gate,
        `the failing gate must be represented, saw ${JSON.stringify(first.feedback.issues.map((i) => i.checkId))}`,
    );
    assert.match(gate.id, /^E\d{3}$/, 'every issue needs a stable id');
    assert.equal(gate.source, 'verification');
    assert.equal(gate.severity, 'error');
    assert.equal(gate.status, 'IN_PROGRESS', 'it was handed to the agent in this attempt');
    assert.ok(first.decision.issues.includes(gate.id), 'the decision names the blocking issue');
    assert.ok(first.reworkRequest, 'a rework request was produced');
    assert.ok(
        first.reworkRequest.activeIssues.some((i) => i.id === gate.id),
        'the failing issue must be sent to the agent as work',
    );
});

// -- S2: an unresolved issue stays active, same id --------------------------

test('S2: an issue the agent could not fix stays open under the same id', async () => {
    const host = makeHost();
    const result = await runLoop(host, {
        agentBody: FIXES_NOTHING,
        loop: { maxAttempts: 3 },
    });

    assert.equal(result.status, 'FAIL');
    const id = result.attempts[0].feedback.issues.find((i) => i.checkId === 'test').id;
    for (const row of result.attempts) {
        assert.ok(
            row.feedback.issues.some((i) => i.id === id),
            'the same defect keeps one id across attempts',
        );
    }
    const last = result.feedback.issues.find((i) => i.id === id);
    assert.ok(['ACTIVE', 'BLOCKED'].includes(last.status));
    assert.equal(last.detections, 3, 'detected on every attempt');
    assert.equal(
        result.attempts[1].decision.trigger,
        'existing_error_still_active',
        'a carried issue is reported as still active, not as a new error',
    );
});

// -- S3/S4: only verification resolves --------------------------------------

test('S3: an agent claiming success does not resolve; verification does', async () => {
    const host = makeHost();
    const result = await runLoop(host);
    assert.equal(result.status, 'PASS');

    const id = result.attempts[0].feedback.issues.find((i) => i.checkId === 'test').id;
    const issue = result.feedback.issues.find((i) => i.id === id);
    assert.equal(issue.status, 'RESOLVED');
    assert.equal(result.attempts[1].decision.action, 'DONE');
    assert.equal(result.attempts[1].decision.trigger, 'all_errors_resolved');

    // The DISPATCHED entry records the handoff in attempt 1; the RESOLVED entry
    // exists only in attempt 2, because only that verification run saw the
    // problem disappear. The agent's own report appears nowhere as a transition.
    const events = issue.history.map((h) => h.event);
    assert.deepEqual(
        events,
        ['DETECTED', 'DISPATCHED', 'RESOLVED'],
        'a single fix resolves on the next verification, with no intermediate retry',
    );
    assert.equal(issue.history.find((h) => h.event === 'DISPATCHED').attempt, 1);
    assert.equal(
        issue.history.find((h) => h.event === 'RESOLVED').attempt,
        2,
        'only the verifying attempt may resolve an issue',
    );
    assert.equal(
        issue.history.filter((h) => h.event === 'RESOLVED').length,
        1,
        'an issue is never resolved twice',
    );
    assert.equal(result.attempts.length, 2, 'the loop stops as soon as verification is clean');
});

test('S4: a resolved issue is absent from the next active rework payload', async () => {
    // Two problems at once: the test gate and a forbidden changed path. The agent
    // repairs only the first, so the run cannot finish -- which is exactly what
    // makes the second dispatch observable.
    const host = makeHost({ forbiddenPath: true });
    const result = await runLoop(host, { loop: { maxAttempts: 3 } });

    assert.equal(result.status, 'FAIL', 'the forbidden path never goes away');
    const first = result.attempts[0].feedback.issues;
    const testId = first.find((i) => i.checkId === 'test').id;
    const policyId = first.find((i) => i.checkId === 'changed-files').id;
    assert.notEqual(testId, policyId, 'two distinct problems get two ids');

    // After the repair the test gate is clean; the policy problem is not.
    const second = result.attempts[1];
    const byId = Object.fromEntries(second.feedback.issues.map((i) => [i.id, i]));
    assert.equal(byId[testId].status, 'RESOLVED', 'a clean verification resolves that issue');
    assert.equal(byId[testId].checkId, 'test');
    assert.ok(
        ['ACTIVE', 'IN_PROGRESS', 'BLOCKED'].includes(byId[policyId].status),
        'the untouched policy problem is still open',
    );

    // The next dispatch offers the open problem and names -- never re-sends --
    // the resolved one.
    const request = second.reworkRequest;
    assert.ok(request, 'attempt 2 must dispatch rework');
    assert.ok(request.resolvedIssueIds.includes(testId), 'the resolved issue is named');
    assert.ok(
        !request.activeIssues.some((i) => i.id === testId),
        'the resolved issue must not be active work',
    );
    assert.ok(
        request.activeIssues.some((i) => i.id === policyId),
        'the still-broken issue must still be reported as work',
    );
});

// -- S5: only active issues reach the agent ---------------------------------

test('S5: the agent payload contains active issues only', async () => {
    const host = makeHost({ forbiddenPath: true });
    const result = await runLoop(host, { loop: { maxAttempts: 3 } });

    // Attempt 1: everything is open, nothing is resolved yet.
    const first = result.attempts[0].reworkRequest;
    assert.ok(first.activeIssues.length >= 2, 'both problems are open initially');
    assert.deepEqual(first.resolvedIssueIds, []);
    assert.match(first.instruction, /Active issues \(/);
    assert.match(first.instruction, /E001 \[ERROR\]/);

    // Every dispatch must keep the two sets disjoint, and the rendered text must
    // agree with the structured payload.
    let sawResolved = false;
    for (const row of result.attempts) {
        if (!row.reworkRequest) continue;
        const active = new Set(row.reworkRequest.activeIssues.map((i) => i.id));
        for (const id of row.reworkRequest.resolvedIssueIds) {
            sawResolved = true;
            assert.ok(!active.has(id), `${id} is resolved and must never be active work`);
        }
        const resolvedBlock = row.reworkRequest.instruction.split(
            'Already resolved by verification',
        )[0];
        for (const id of row.reworkRequest.resolvedIssueIds) {
            assert.ok(
                !new RegExp('^' + id + ' \\[', 'm').test(resolvedBlock),
                `${id} must not be presented as a current failure`,
            );
        }
    }
    assert.ok(sawResolved, 'the fixture must exercise a mixed active/resolved payload');
});
test('S6: a resolved issue that returns is REGRESSED and keeps its id', async () => {
    const host = makeHost();
    const result = await runLoop(host);
    assert.equal(result.status, 'PASS');

    const failedRow = result.attempts[0];
    const gate = failedRow.feedback.issues.find((i) => i.checkId === 'test');
    assert.equal(result.feedback.issues.find((i) => i.id === gate.id).status, 'RESOLVED');

    // The same evidence seen again by the canonical module -- which is what both
    // entrypoints call -- must be a regression of that same issue.
    const detected = feedback.deriveIssues({
        verification: failedRow.verification,
        selfReview: null,
        judge: failedRow.judge,
    });
    const again = feedback.reconcile({ previous: result.feedback.issues, detected, attempt: 1 });
    const regressed = again.issues.find((i) => i.id === gate.id);
    assert.equal(regressed.status, 'REGRESSED');
    assert.equal(regressed.id, gate.id, 'a regression keeps the original stable id');
    // The deterministic FAIL also brings back the loop's synthesised judge issue,
    // so assert on the gate itself rather than on the total count.
    assert.ok(
        feedback.activeIssues(again.issues).some((i) => i.id === gate.id),
        'the regressed issue is active work again',
    );
    assert.ok(
        again.issues.some((i) => i.status === 'REGRESSED'),
        'a returning problem is marked REGRESSED, not silently restarted',
    );

    const decision = feedback.decide({
        all: again.issues,
        active: feedback.activeIssues(again.issues),
        blocking: feedback.blockingIssues(again.issues),
        attempt: 1,
        maxAttempts: 3,
        verification: { status: 'FAIL' },
        selfReview: null,
        judge: { verdict: 'REWORK' },
        confidenceAccepted: false,
        hasReworkCommand: true,
    });
    assert.equal(decision.action, 'REWORK', 'a regression must be reworked');
});

// -- S7: bounded attempts ---------------------------------------------------

test('S7: repeated failure stops at the budget instead of looping', async () => {
    const host = makeHost();
    const result = await runLoop(host, {
        agentBody: FIXES_NOTHING,
        loop: { maxAttempts: 3 },
    });

    assert.equal(result.status, 'FAIL');
    assert.equal(result.attempts.length, 3, 'exactly the configured budget, no more');
    assert.equal(result.attempts[2].decision.action, 'BLOCKED');
    assert.equal(result.attempts[2].decision.trigger, 'max_rework_attempts');
    for (const issue of result.feedback.issues) {
        if (issue.status === 'RESOLVED') continue;
        assert.equal(issue.status, 'BLOCKED', 'unresolved work is parked, not left retrying');
    }
    // Termination is the property under test: a loop that returned would hang the
    // runner, so simply reaching this assertion is half of it.
    assert.ok(result.attempts.every((row) => row.attempt <= 3));
});

// -- S8: the public contract is unchanged -----------------------------------

test('S8: the documented CLI/API contract is preserved', async () => {
    const host = makeHost();
    const result = await runLoop(host, { loop: { maxAttempts: 2 } });
    assert.ok(
        ['PASS', 'FAIL', 'REWORK_REQUIRED'].includes(result.status),
        `unexpected status vocabulary: ${result.status}`,
    );
    assert.ok(Array.isArray(result.attempts));
    assert.ok(result.attempts.every((row) => typeof row.attempt === 'number' && row.verification));
    assert.ok(
        result.attempts.every((row) => row.judge && typeof row.judge.verdict === 'string'),
        'the original per-attempt judge field is still present',
    );

    // No rework command => REWORK_REQUIRED, exactly as before.
    const bare = makeHost();
    const pending = await loop.run(bare, TASK, { judge: false, maxFiles: 12, maxAttempts: 3 });
    assert.equal(pending.status, 'REWORK_REQUIRED');
    assert.equal(pending.attempts[0].decision.trigger, 'blocked');

    // {task} substitutes and reaches the agent verbatim.
    const capture = path.join(bare, 'capture.js');
    const sink = path.join(bare, 'captured.txt');
    fs.writeFileSync(capture, "require('fs').writeFileSync(process.argv[2],process.argv[3]);\n");
    const built = await loop.run(bare, TASK, {
        reworkCommand: `${quote(process.execPath)} ${quote(capture)} ${quote(sink)} "{task}"`,
        judge: false,
        maxFiles: 12,
        maxAttempts: 2,
    });

    const command = built.attempts[0].rework.command;
    assert.ok(!command.includes('{task}'), '{task} must be substituted, not left literal');
    // The placeholder is quoted, so the task arrives as ONE argument: an unquoted
    // substitution is split by tokenize into separate argv entries, which is the
    // documented, unchanged behaviour. Quoting is what preserves it verbatim.
    assert.equal(fs.readFileSync(sink, 'utf8'), TASK, '{task} must reach the agent verbatim');

    // The rework request is the canonical contract, exposed structurally on the
    // attempt row: an agent that cannot take a rendered block on argv still gets
    // the machine-readable, active-only feedback.
    const request = built.attempts[0].reworkRequest;
    assert.equal(typeof request.instruction, 'string');
    assert.ok(request.activeIssues.length > 0, 'the request lists active issues');
    assert.ok(Array.isArray(request.resolvedIssueIds), 'and keeps resolved ids separate');
    assert.equal(request.trigger, 'new_error_detected');
    assert.equal(request.action, 'REWORK');

    // {evidence} keeps the shape an existing consumer already parsed, plus the
    // canonical feedback. It is recorded as a payload rather than only spliced
    // into the command line because a JSON blob contains braces, quotes and
    // parentheses, which secure-command.tokenize rejects by design -- a
    // pre-existing constraint, unchanged by this task. The rendered {feedback}
    // block has the same property, so the machine-readable payload is the
    // transport a strict host can rely on.
    // The key set is exactly the pre-existing one -- {attempt, verification, judge} --
    // plus the canonical feedback. Asserting the key set (not a subset) is what
    // makes this a compatibility check: a dropped key is a breaking change.
    const payload = JSON.parse(built.attempts[0].rework.evidencePayload);
    assert.deepEqual(
        Object.keys(payload).sort(),
        ['attempt', 'feedback', 'judge', 'verification'],
        '{evidence} keeps its original keys and gains only the canonical feedback',
    );
    assert.ok(payload.verification, '{evidence} still carries the verification record');
    assert.equal(payload.judge.verdict, 'REWORK', 'and the judge record');
    assert.equal(payload.attempt, 1, 'the attempt number is still part of the record');
    assert.equal(payload.feedback.action, 'REWORK', 'and now the canonical decision');
    assert.ok(Array.isArray(payload.feedback.activeIssues), 'with the active issues');
    assert.ok(Array.isArray(payload.feedback.resolvedIssueIds), 'and resolved ids kept separate');
});

// -- S9: single source of truth ---------------------------------------------

test('S9: the standalone path uses the canonical module, not a private copy', () => {
    const source = fs.readFileSync(path.join(SCRIPTS, 'rework-loop.js'), 'utf8');
    assert.match(
        source,
        /require\(['"]\.\/feedback-lifecycle['"]\)/,
        'the loop must delegate to the canonical lifecycle',
    );
    for (const forbidden of [
        /function\s+fingerprint/,
        /crypto\.createHash/,
        /sha256/,
        /'RESOLVED'|"RESOLVED"/,
        /'REGRESSED'|"REGRESSED"/,
        /'IN_PROGRESS'|"IN_PROGRESS"/,
    ]) {
        assert.ok(
            !forbidden.test(source),
            `rework-loop.js must not re-implement lifecycle logic (matched ${forbidden})`,
        );
    }
    // The pre-existing inline acceptance test is gone; the decision is the module's.
    assert.ok(
        !/verification\.status==='PASS' && row\.judge\.verdict==='PASS'/.test(source),
        'the old inline acceptance test must be gone',
    );
    assert.ok(
        !/if\(attempt===maxAttempts\)/.test(source),
        'max-attempt handling must come from the canonical policy',
    );
});

test('S9: the standalone decisions equal the canonical decisions for the same evidence', async () => {
    const host = makeHost();
    const result = await runLoop(host);

    // Replay what the loop does, threading state exactly as the loop threads its
    // own -- including the transitions the loop applies after deciding, since
    // those are part of the contract being compared.
    let previous = [];
    for (const row of result.attempts) {
        const detected = feedback.deriveIssues({
            verification: row.verification,
            selfReview: null,
            judge: row.judge,
        });
        const reconciled = feedback.reconcile({ previous, detected, attempt: row.attempt });
        const blocking = feedback.blockingIssues(reconciled.issues);
        const decision = feedback.decide({
            all: reconciled.issues,
            active: feedback.activeIssues(reconciled.issues),
            blocking,
            attempt: row.attempt,
            maxAttempts: 3,
            verification: row.verification,
            selfReview: null,
            judge: row.judge,
            confidenceAccepted: true,
            hasReworkCommand: true,
        });

        // Compare the contract, not the formatting.
        assert.equal(row.decision.action, decision.action, `same action (attempt ${row.attempt})`);
        assert.equal(
            row.decision.trigger,
            decision.trigger,
            `same trigger (attempt ${row.attempt})`,
        );
        assert.deepEqual(
            row.decision.issues,
            decision.issues,
            `same issue ids (attempt ${row.attempt})`,
        );
        assert.deepEqual(
            row.feedback.issues.map((i) => i.id),
            reconciled.issues.map((i) => i.id),
            `same identity from the same evidence (attempt ${row.attempt})`,
        );
        assert.deepEqual(
            row.feedback.activeIssueIds,
            feedback.activeIssues(reconciled.issues).map((i) => i.id),
            `same active set (attempt ${row.attempt})`,
        );

        // Reproduce the loop's post-decision transitions, then require the same
        // lifecycle status. A terminal decision parks the open issues; a rework
        // dispatch marks the ones handed to the agent as in progress.
        const terminal =
            decision.action === feedback.ACTION.BLOCKED ||
            decision.action === feedback.ACTION.REWORK_REQUIRED;
        let expected = reconciled.issues;
        if (terminal) {
            expected = feedback.markBlocked(expected, { attempt: row.attempt });
        } else if (row.reworkRequest) {
            expected = feedback.markInProgress(expected, { attempt: row.attempt });
        }
        assert.deepEqual(
            row.feedback.issues.map((i) => i.status),
            expected.map((i) => i.status),
            `same lifecycle status (attempt ${row.attempt})`,
        );

        previous = expected;
    }
});
