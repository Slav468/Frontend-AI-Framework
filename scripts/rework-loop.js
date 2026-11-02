// Verification -> Feedback -> Trigger -> Rework orchestration loop (standalone).
//
// This loop is the entrypoint documented for a host that wants verification +
// rework WITHOUT the full runtime (no context/router/implementation stage).
// The runtime performs the same loop inline; both call the SAME canonical
// feedback lifecycle, so the two paths cannot drift apart.
//
// FAIF does not mutate source code itself. A caller supplies --rework-command;
// that command is responsible for asking the coding agent to apply the
// feedback. What FAIF guarantees is the part around it: an issue is only ever
// resolved by a verification run that no longer detects it, never by the agent
// claiming it fixed.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { tokenize, resolveSpawn } = require('./secure-command');
const { buildReport } = require('./verification');
const { judge } = require('./verification-judge');
const feedbackLifecycle = require('./feedback-lifecycle');

const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'config', 'verification-v2.json'), 'utf8'),
);
function arg(name, fallback = null) {
    const p = `${name}=`;
    const x = process.argv.find((a) => a.startsWith(p));
    return x ? x.slice(p.length) : fallback;
}
function flag(name) {
    return process.argv.includes(name);
}
function runShell(command, cwd) {
    const [program, ...rest] = tokenize(command);
    const { file, args } = resolveSpawn(program, rest);
    return spawnSync(file, args, { cwd, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
}
function gitDiffText(root) {
    const r = spawnSync('git', ['diff', 'HEAD', '--'], {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 8 * 1024 * 1024,
    });
    return r.status === 0 ? r.stdout : '';
}

// The canonical decision is expressed in the lifecycle's own vocabulary
// (DONE / REWORK / REWORK_REQUIRED / WAITING_FOR_REWORK / BLOCKED). This
// loop's public contract is the older, coarser one
// (PASS / FAIL / REWORK_REQUIRED / WAITING_FOR_REWORK), so the mapping lives
// here and only here: BLOCKED is the "ran out of attempts" case, which the CLI
// has always reported as FAIL.
function toLoopStatus(action) {
    if (action === feedbackLifecycle.ACTION.DONE) return 'PASS';
    if (action === feedbackLifecycle.ACTION.REWORK_REQUIRED) return 'REWORK_REQUIRED';
    if (action === feedbackLifecycle.ACTION.WAITING_FOR_REWORK) return 'WAITING_FOR_REWORK';
    if (action === feedbackLifecycle.ACTION.BLOCKED) return 'FAIL';
    return 'REWORK_REQUIRED';
}

// A parked run is continuable but needs an explicit operator trigger, so it is
// NOT terminal the way BLOCKED is: the loop simply stops dispatching. That
// difference is what keeps WAITING_FOR_REWORK distinct from BLOCKED.
function isTerminal(action) {
    return (
        action === feedbackLifecycle.ACTION.BLOCKED ||
        action === feedbackLifecycle.ACTION.REWORK_REQUIRED
    );
}

async function run(root, task, opts = {}) {
    const maxAttempts = Number(opts.maxAttempts || CONFIG.rework.maxAttempts);
    // One mode for the whole run, taken from CLI > config > AUTO. Resolved once
    // here so every attempt is decided under the same policy.
    const mode = feedbackLifecycle.normalizeMode(opts.mode || CONFIG.rework.mode);
    // The explicit manual recovery trigger. It is the same decide() call with one
    // extra input, so it cannot bypass verification, the attempt budget, or the
    // "only verification resolves" invariant.
    const manualTrigger = Boolean(opts.manualTrigger);
    const attempts = [];
    // The single lifecycle state for this run. It is threaded through the loop
    // and is the only representation of "what is still wrong" -- the loop keeps
    // no issue model of its own.
    let feedbackState = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const verification = buildReport(root, task, {
            noRun: false,
            maxFiles: opts.maxFiles || 12,
        });
        const evidence = { task, verification, diff: gitDiffText(root) };
        const row = { attempt, mode, verification };
        if (verification.status === 'FAIL' && CONFIG.rework.stopOnDeterministicFail) {
            row.judge = {
                verdict: 'REWORK',
                score: 0,
                issues: [
                    'Deterministic verification failed; deterministic evidence is authoritative.',
                ],
                reasoning_summary:
                    'Fix deterministic verification failures before accepting the implementation.',
            };
        } else if (opts.judge) {
            try {
                row.judge = await judge(evidence, { provider: opts.provider, model: opts.model });
            } catch (err) {
                row.judge = {
                    verdict: 'INSUFFICIENT_EVIDENCE',
                    score: 0,
                    issues: [err.message],
                    reasoning_summary: 'Judge unavailable.',
                };
            }
        } else {
            row.judge = {
                verdict: verification.status === 'PASS' ? 'PASS' : 'INSUFFICIENT_EVIDENCE',
                score: verification.status === 'PASS' ? 10 : 0,
                issues: [],
                reasoning_summary: 'LLM judge disabled.',
            };
        }

        // Canonical lifecycle: derive this attempt's issues, reconcile them with
        // what earlier attempts saw, then ask the one policy what happens next.
        const detected = feedbackLifecycle.deriveIssues({
            verification,
            selfReview: null,
            judge: row.judge,
        });
        const reconciled = feedbackLifecycle.reconcile({
            previous: (feedbackState && feedbackState.issues) || [],
            detected,
            attempt,
        });
        const active = feedbackLifecycle.activeIssues(reconciled.issues);
        const blocking = feedbackLifecycle.blockingIssues(reconciled.issues);
        // Acceptance here mirrors this loop's own long-standing rule (verification
        // not FAIL and the judge not withholding a pass); the runtime additionally
        // gates on self-review and confidence, which this standalone entrypoint
        // does not compute.
        const decideInput = {
            mode,
            all: reconciled.issues,
            active,
            blocking,
            attempt,
            maxAttempts,
            verification,
            selfReview: null,
            judge: row.judge,
            confidenceAccepted: true,
            hasReworkCommand: Boolean(opts.reworkCommand),
        };
        // The manual trigger goes through the identical policy rather than around
        // it: same function, same rules, one documented extra input.
        const decision = manualTrigger
            ? feedbackLifecycle.triggerRework(decideInput)
            : feedbackLifecycle.decide(decideInput);
        const terminal = isTerminal(decision.action);
        // Only a genuinely stopped run parks the issues as BLOCKED. A WAITING run
        // keeps them active, so a later trigger still has real work to hand over.
        const decided = terminal
            ? {
                  ...reconciled,
                  issues: feedbackLifecycle.markBlocked(reconciled.issues, { attempt }),
              }
            : reconciled;
        feedbackState = feedbackLifecycle.summarize(decided, decision);
        row.feedback = feedbackState;
        row.decision = decision;
        attempts.push(row);

        if (decision.action === feedbackLifecycle.ACTION.DONE)
            return { status: 'PASS', mode, attempts, feedback: feedbackState };
        // Parked: report it and stop dispatching, but mark nothing blocked. An
        // operator re-runs with --manual-rework to release exactly one dispatch.
        if (decision.action === feedbackLifecycle.ACTION.WAITING_FOR_REWORK)
            return {
                status: 'WAITING_FOR_REWORK',
                mode,
                attempts,
                feedback: feedbackState,
                manualTrigger,
            };
        if (terminal)
            return {
                status: toLoopStatus(decision.action),
                mode,
                attempts,
                feedback: feedbackState,
            };

        // Only unresolved issues are handed to the agent; resolved ones travel as
        // ids alone so it can tell "already fixed" from "never seen". The agent
        // reporting success does not resolve anything: the next verification does.
        const request = feedbackLifecycle.renderReworkRequest({
            decision,
            issues: feedbackState.issues,
        });
        row.reworkRequest = request;
        feedbackState.issues = feedbackLifecycle.markInProgress(feedbackState.issues, { attempt });
        const context = JSON.stringify({
            attempt,
            verification: row.verification,
            judge: row.judge,
            feedback: request,
        });
        const command = opts.reworkCommand
            .replaceAll('{task}', task || '')
            .replaceAll('{evidence}', context)
            .replaceAll('{feedback}', request.instruction);
        const r = runShell(command, root);
        // evidencePayload is recorded separately from the command: the command is a
        // rendered shell string, while this is the record a consumer parses. A
        // command carrying {evidence} inline is not tokenizable (JSON braces are
        // metacharacters by design), so the payload is observable here instead of
        // only by reverse-engineering the command line.
        row.rework = {
            command,
            evidencePayload: context,
            running: true,
            status: r.status,
            stdout: (r.stdout || '').slice(-4000),
            stderr: (r.stderr || '').slice(-4000),
        };
        if (r.status !== 0) return { status: 'FAIL', attempts, feedback: feedbackState };
    }
    return { status: 'FAIL', attempts, feedback: feedbackState };
}

async function main() {
    const positional = process.argv.slice(2).filter((a) => !a.startsWith('--') && !a.includes('='));
    const root = path.resolve(positional[0] || process.cwd());
    const task = arg('--task');
    const manualTrigger = flag('--manual-rework');
    const result = await run(root, task, {
        judge: flag('--judge'),
        provider: arg('--provider'),
        model: arg('--model'),
        maxAttempts: arg('--max-attempts'),
        maxFiles: Number(arg('--max-files', 12)),
        reworkCommand: arg('--rework-command'),
        mode: arg('--rework-mode'),
        manualTrigger,
    });
    if (flag('--json')) console.log(JSON.stringify(result, null, 2));
    else {
        console.log(
            `Rework Loop: ${result.status} after ${result.attempts.length} attempt(s) [mode: ${result.mode}]`,
        );
        // A parked run is not a failure: it is continuable and says exactly how.
        if (result.status === 'WAITING_FOR_REWORK')
            console.log(
                'Rework is parked. Re-run the same command with --manual-rework to release one rework.',
            );
    }
    // WAITING_FOR_REWORK exits 0: it is a continuable park, not a failed run, and
    // a non-zero code would make every caller treat it as terminal.
    process.exit(['PASS', 'WAITING_FOR_REWORK'].includes(result.status) ? 0 : 1);
}
if (require.main === module)
    main().catch((e) => {
        console.error(e.message);
        process.exit(1);
    });
module.exports = { run };
