#!/usr/bin/env node
// FAIF Feedback Lifecycle v1 -- the structured, agent-agnostic feedback layer
// that sits between Verification and Rework.
//
//   Verification -> deriveIssues()        one normalized record per real problem
//                -> reconcile()          deterministic lifecycle transitions
//                -> decide()             the rework trigger policy
//                -> renderReworkRequest() what the agent is told
//
// This module is deliberately pure: no filesystem, no spawning, no knowledge of
// any agent. The runtime owns persistence, so every lifecycle decision is
// testable in isolation and identical for all adapters (Cline, Copilot,
// Cursor, and any host added later).
//
// INVARIANT -- the rule this feature exists to enforce:
//   only a re-run of Verification may move an issue to RESOLVED.
//   An agent claiming "fixed E001" is recorded as an ATTEMPT, never as a
//   resolution. There is deliberately no public resolve() entry point, and
//   reconciliation is the single place a status may change on its own.

const crypto = require('crypto');

const SCHEMA_VERSION = 1;

const STATUS = {
    ACTIVE: 'ACTIVE',
    IN_PROGRESS: 'IN_PROGRESS',
    RESOLVED: 'RESOLVED',
    BLOCKED: 'BLOCKED',
    REGRESSED: 'REGRESSED',
};

// Statuses that still represent an unresolved problem. These, and only these,
// are ever handed to an agent as work.
const UNRESOLVED = new Set([STATUS.ACTIVE, STATUS.IN_PROGRESS, STATUS.REGRESSED]);

const SEVERITY = { ERROR: 'error', WARNING: 'warning' };

const TRIGGER = {
    VERIFICATION_PASSED: 'verification.passed',
    ALL_ERRORS_RESOLVED: 'all_errors_resolved',
    VERIFICATION_FAILED: 'verification.failed',
    NEW_ERROR_DETECTED: 'new_error_detected',
    EXISTING_ERROR_STILL_ACTIVE: 'existing_error_still_active',
    MAX_REWORK_ATTEMPTS: 'max_rework_attempts',
    BLOCKED: 'blocked',
    // Reachable only when acceptance is withheld without a named cause.
    JUDGE_REWORK_REQUIRED: 'judge_rework_required',
    // AUTO_ONCE already spent its single automatic rework.
    AUTO_ONCE_EXHAUSTED: 'auto_once_exhausted',
    // MANUAL never dispatches on its own; recovery needs an explicit trigger.
    MANUAL: 'manual',
    // An explicit manual trigger authorised one dispatch out of a parked state.
    MANUAL_TRIGGER: 'manual_trigger',
};

const ACTION = {
    DONE: 'DONE',
    REWORK: 'REWORK',
    REWORK_REQUIRED: 'REWORK_REQUIRED',
    BLOCKED: 'BLOCKED',
    // Continuable, but only by an explicit trigger. Deliberately NOT BLOCKED:
    // BLOCKED means a safety limit forbids further progress, while this state
    // means the work is still reworkable and a manual trigger releases it.
    WAITING_FOR_REWORK: 'WAITING_FOR_REWORK',
};

// Rework trigger modes. The mode decides ONE thing only: whether a dispatchable
// rework is dispatched automatically or parked for an explicit trigger. Every
// other rule (acceptance, the attempt budget, verification-only resolution) is
// mode-independent, so no mode can weaken a safety limit.
const MODE = {
    // Rework until verification passes or the attempt budget is spent.
    AUTO: 'AUTO',
    // Exactly one automatic rework; a second failure parks.
    AUTO_ONCE: 'AUTO_ONCE',
    // Never automatic; always parked for an explicit trigger.
    MANUAL: 'MANUAL',
};

const MODES = new Set([MODE.AUTO, MODE.AUTO_ONCE, MODE.MANUAL]);

// An absent mode keeps the pre-existing behaviour (AUTO), so a caller that has
// not opted into a mode is unchanged. A mode that was NAMED but is not
// recognised must not silently gain privileges, so it degrades to the strictest
// one rather than to AUTO.
function normalizeMode(mode) {
    if (mode === undefined || mode === null || mode === '') return MODE.AUTO;
    return MODES.has(mode) ? mode : MODE.MANUAL;
}

const MAX_MESSAGE = 400;
const MAX_EVIDENCE = 4000;
const MAX_HISTORY = 50;

// -- decision mode configuration -------------------------------------------

// Rework trigger modes determine how the system responds to verification failures.
// Mode is passed via input.mode to the decide() function.

// AUTO: rework until PASS or maxAttempts reached
// AUTO_ONCE: allow exactly one rework; second FAIL parks as WAITING_FOR_REWORK
// MANUAL: FAIL parks as WAITING_FOR_REWORK; agent is not called automatically

function fingerprint(parts) {
    return crypto
        .createHash('sha256')
        .update(parts.filter((x) => x !== null && x !== undefined && x !== '').join('|'))
        .digest('hex')
        .slice(0, 16);
}

// Strip terminal colour codes and collapse whitespace, so the same defect
// yields the same identity whether it was captured in a terminal or a log.
function normalizeText(value) {
    return String(value === null || value === undefined ? '' : value)
        .replace(/\u001B\[[0-9;]*[A-Za-z]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, MAX_MESSAGE);
}

function tail(value) {
    const text = String(value === null || value === undefined ? '' : value).trim();
    return text.length > MAX_EVIDENCE ? text.slice(-MAX_EVIDENCE) : text;
}

function firstMeaningfulLine(value) {
    for (const line of String(value || '').split(/\r?\n/)) {
        const text = line.trim();
        if (text) return text;
    }
    return '';
}

// Best-effort file/line attribution, so a record points at something actionable.
function locate(text) {
    const match = /([\w./@\\-]+\.[a-z]{1,6}):(\d+)(?::(\d+))?/i.exec(String(text || ''));
    if (!match) return { file: null, line: null };
    return { file: match[1], line: Number(match[2]) };
}

function makeIssue(input) {
    const summary = normalizeText(input.summary || input.message);
    const message = normalizeText(input.message || input.summary);
    const located = input.file
        ? { file: input.file, line: input.line || null }
        : locate(message || summary);
    return {
        id: null,
        // Identity derives only from the stable facts of a defect -- never from its
        // status, timestamps or free-form output -- so one problem keeps one id
        // across attempts and across runs.
        fingerprint: fingerprint([
            input.source,
            input.type,
            input.checkId,
            summary,
            located.file,
            located.line,
        ]),
        status: STATUS.ACTIVE,
        source: input.source,
        type: input.type,
        severity: input.severity,
        summary: summary || 'unspecified problem',
        checkId: input.checkId || null,
        file: located.file,
        line: located.line,
        message,
        evidence: input.evidence || null,
        firstDetectedAt: null,
        lastDetectedAt: null,
        resolvedAt: null,
        attempts: 0,
        detections: 0,
        reworks: 0,
        history: [],
    };
}
// -- PHASE 2/4: derive structured feedback from verification evidence -------
//
// Sources are the deterministic ones the runtime already computes: verification
// quality gates, the changed-files policy check, self-review issues, and a
// REWORK judge verdict. Nothing here invents a problem the evidence did not
// report, and nothing here can report one the evidence did not.

function deriveIssues(input = {}) {
    const verification = input.verification || null;
    const selfReview = input.selfReview || null;
    const judge = input.judge || null;
    const found = [];

    for (const gate of (verification && verification.checks && verification.checks.qualityGates) ||
        []) {
        if (!gate || gate.status !== 'FAIL') continue;
        const code = Number.isInteger(gate.code) ? gate.code : null;
        found.push(
            makeIssue({
                source: 'verification',
                type: 'quality_gate_failure',
                severity: SEVERITY.ERROR,
                checkId: gate.id || null,
                // Deliberately stable wording: volatile command output belongs in
                // evidence only. Were the output part of the summary, a re-run printing
                // different output would look like a brand new defect and the id would
                // churn on every attempt.
                summary: `quality gate "${gate.id || 'unknown'}" failed${code === null ? '' : ` (exit ${code})`}`,
                message:
                    firstMeaningfulLine(gate.stderr) ||
                    firstMeaningfulLine(gate.stdout) ||
                    gate.reason ||
                    '',
                evidence: {
                    script: gate.script || null,
                    command: gate.command || null,
                    code,
                    durationMs: gate.durationMs || null,
                    stderr: tail(gate.stderr),
                    stdout: tail(gate.stdout),
                },
            }),
        );
    }

    const diff = (verification && verification.checks && verification.checks.changedFiles) || null;
    for (const problem of diff && Array.isArray(diff.problems) ? diff.problems : []) {
        found.push(
            makeIssue({
                source: 'verification',
                type: 'policy_violation',
                severity: SEVERITY.ERROR,
                checkId: 'changed-files',
                summary: problem,
                message: problem,
                evidence: { changedFiles: diff.changedFiles, maxFiles: diff.maxFiles },
            }),
        );
    }

    const signal = (verification && verification.checks && verification.checks.taskSignal) || null;
    if (signal && signal.status === 'FAIL') {
        found.push(
            makeIssue({
                source: 'verification',
                type: 'task_signal',
                severity: SEVERITY.ERROR,
                checkId: 'task-signal',
                summary: signal.reason || 'task signal check failed',
                message: signal.reason || '',
                evidence: { hints: signal.hints || [], matched: signal.matched || [] },
            }),
        );
    }

    const reviewIssues =
        selfReview && selfReview.status === 'FAIL' && Array.isArray(selfReview.issues)
            ? selfReview.issues
            : [];
    for (const text of reviewIssues) {
        if (!String(text || '').trim()) continue;
        found.push(
            makeIssue({
                source: 'self_review',
                type: 'self_review_issue',
                severity: SEVERITY.ERROR,
                checkId: 'self-review',
                summary: text,
                message: text,
                evidence: {
                    changedFiles: selfReview.changedFiles || [],
                    risk: selfReview.risk || null,
                },
            }),
        );
    }

    // A judge may withhold acceptance without a deterministic FAIL. Those issues
    // are real feedback and get exactly the same lifecycle as any other.
    if (judge && judge.verdict === 'REWORK') {
        const named = Array.isArray(judge.issues)
            ? judge.issues.filter((x) => String(x || '').trim())
            : [];
        if (named.length === 0) {
            found.push(
                makeIssue({
                    source: 'judge',
                    type: 'judge_rework',
                    severity: SEVERITY.ERROR,
                    checkId: 'judge',
                    summary:
                        normalizeText(judge.reasoning_summary) ||
                        'judge requested rework without naming an issue',
                    message: judge.reasoning_summary || '',
                    evidence: { verdict: judge.verdict, score: judge.score },
                }),
            );
        }
        for (const text of named) {
            found.push(
                makeIssue({
                    source: 'judge',
                    type: 'judge_issue',
                    severity: SEVERITY.ERROR,
                    checkId: 'judge',
                    summary: text,
                    message: text,
                    evidence: { verdict: judge.verdict, score: judge.score },
                }),
            );
        }
    }

    // One record per distinct defect, in a stable order.
    const unique = new Map();
    for (const issue of found) {
        const existing = unique.get(issue.fingerprint);
        if (existing) {
            existing.evidence = existing.evidence || issue.evidence;
            continue;
        }
        unique.set(issue.fingerprint, issue);
    }
    return [...unique.values()];
}
// -- PHASE 3/7/8: lifecycle reconciliation ---------------------------------

function pushHistory(issue, entry) {
    const history = [...(issue.history || []), entry];
    issue.history = history.length > MAX_HISTORY ? history.slice(-MAX_HISTORY) : history;
}

function reconcile(input = {}) {
    const previous = Array.isArray(input.previous) ? input.previous : [];
    const detected = Array.isArray(input.detected) ? input.detected : [];
    const attempt = Number(input.attempt || 1);
    const at = input.at || new Date().toISOString();

    const known = new Map(previous.map((issue) => [issue.fingerprint, issue]));
    const consumed = new Set();
    const issues = [];
    let sequence = previous.length;

    // Detection pass: a detected problem is never silently dropped.
    for (const raw of detected) {
        const prior = known.get(raw.fingerprint);
        if (prior) consumed.add(raw.fingerprint);
        if (!prior) {
            sequence += 1;
            const issue = { ...raw, id: `E${String(sequence).padStart(3, '0')}` };
            issue.firstDetectedAt = at;
            issue.lastDetectedAt = at;
            issue.attempts = 1;
            issue.detections = 1;
            issue.reworks = 0;
            issue.status = STATUS.ACTIVE;
            issue.resolvedAt = null;
            pushHistory(issue, { at, attempt, event: 'DETECTED', from: null, to: STATUS.ACTIVE });
            issues.push(issue);
            continue;
        }

        // Rule 3: a known problem seen again keeps its id, so the agent is told
        // about the same defect rather than a fresh copy of it.
        const issue = {
            ...prior,
            summary: raw.summary,
            message: raw.message,
            evidence: raw.evidence || prior.evidence,
            severity: raw.severity,
        };
        issue.attempts = Number(prior.attempts || 0) + 1;
        issue.detections = Number(prior.detections || 0) + 1;
        issue.lastDetectedAt = at;
        issue.resolvedAt = null;
        const from = prior.status;
        let event = 'STILL_ACTIVE';
        if (from === STATUS.RESOLVED) {
            // PHASE 7: a problem that comes back is a regression, not a new defect.
            issue.status = STATUS.REGRESSED;
            event = 'REGRESSED';
        } else if (from === STATUS.BLOCKED) {
            issue.status = STATUS.ACTIVE;
            event = 'UNBLOCKED';
        } else {
            issue.status = STATUS.ACTIVE;
        }
        pushHistory(issue, { at, attempt, event, from, to: issue.status });
        issues.push(issue);
    }

    // Resolution pass -- Rule 4. Absence from the latest verification is the ONLY
    // evidence that counts. A record is never deleted: it moves to RESOLVED and
    // stays in the ledger as history (PHASE 8).
    for (const prior of previous) {
        if (consumed.has(prior.fingerprint)) continue;
        const issue = { ...prior };
        if (UNRESOLVED.has(prior.status)) {
            issue.status = STATUS.RESOLVED;
            issue.resolvedAt = at;
            pushHistory(issue, {
                at,
                attempt,
                event: 'RESOLVED',
                from: prior.status,
                to: STATUS.RESOLVED,
            });
        }
        issues.push(issue);
    }

    return { issues, attempt, at };
}

// The agent has been handed the issue and is working on it. This records the
// handoff, never a claim that the fix landed.
function markInProgress(issues, context = {}) {
    const at = context.at || new Date().toISOString();
    const attempt = Number(context.attempt || 1);
    return issues.map((issue) => {
        if (!UNRESOLVED.has(issue.status)) return issue;
        const next = { ...issue, status: STATUS.IN_PROGRESS };
        pushHistory(next, {
            at,
            attempt,
            event: 'DISPATCHED',
            from: issue.status,
            to: STATUS.IN_PROGRESS,
        });
        return next;
    });
}

// The attempt budget is exhausted: whatever is still unresolved stops being
// reworkable and is recorded as blocked instead of being retried forever.
function markBlocked(issues, context = {}) {
    const at = context.at || new Date().toISOString();
    const attempt = Number(context.attempt || 1);
    return issues.map((issue) => {
        if (!UNRESOLVED.has(issue.status)) return issue;
        const next = { ...issue, status: STATUS.BLOCKED };
        pushHistory(next, {
            at,
            attempt,
            event: 'BLOCKED',
            from: issue.status,
            to: STATUS.BLOCKED,
        });
        return next;
    });
}

function activeIssues(issues) {
    return (issues || []).filter((issue) => UNRESOLVED.has(issue.status));
}

function blockingIssues(issues) {
    return activeIssues(issues).filter((issue) => issue.severity === SEVERITY.ERROR);
}

// Has the rework already been handed to an agent for this run? The record is
// the answer, not a counter kept beside it, so the same evidence always yields
// the same answer and a resumed run cannot silently regain its one allowance.
function hasBeenDispatched(issues) {
    return activeIssues(issues).some(
        (issue) =>
            issue.status === STATUS.IN_PROGRESS ||
            (Array.isArray(issue.history) &&
                issue.history.some((entry) => entry.event === 'DISPATCHED')),
    );
}

// -- PHASE 4/5: the deterministic trigger policy ----------------------------
//
// decide() is the single rework trigger policy. It is a pure function of the
// evidence plus the requested mode: no clock, no filesystem, no agent, and no
// hidden state beyond the issue records themselves.

function decide(input = {}) {
    const mode = normalizeMode(input.mode);
    const attempt = Number(input.attempt || 1);
    const maxAttempts = Number(input.maxAttempts || 1);
    const all = Array.isArray(input.all) ? input.all : [];
    const active = Array.isArray(input.active) ? input.active : [];
    const blocking = Array.isArray(input.blocking) ? input.blocking : [];
    const manualTrigger = input.manualTrigger === true;
    const base = {
        issues: blocking.map((issue) => issue.id),
        attempt,
        maxAttempts,
        mode,
    };

    // Acceptance mirrors the runtime's own compound condition exactly, so adding
    // this layer cannot change when a run is allowed to finish.
    const accepted =
        input.verification?.status !== 'FAIL' &&
        input.selfReview?.status !== 'FAIL' &&
        input.judge?.verdict === 'PASS' &&
        input.confidenceAccepted === true;

    // Rule 1 and Rule 5: accepted with nothing outstanding means DONE.
    // A PASS can never legitimately coexist with a blocking issue; if the
    // evidence ever says so, the issue wins and the run fails closed.
    if (accepted && blocking.length === 0) {
        return {
            ...base,
            trigger: all.length > 0 ? TRIGGER.ALL_ERRORS_RESOLVED : TRIGGER.VERIFICATION_PASSED,
            action: ACTION.DONE,
            reason:
                all.length > 0
                    ? 'all feedback issues resolved by verification'
                    : 'verification passed with no open issues',
        };
    }

    // Rule 6: never loop forever. The attempt budget is a hard limit in EVERY
    // mode and outranks even an explicit manual trigger, so manual recovery
    // cannot be used to spend attempts that AUTO would have been denied.
    if (attempt >= maxAttempts) {
        return {
            ...base,
            trigger: TRIGGER.MAX_REWORK_ATTEMPTS,
            action: ACTION.BLOCKED,
            reason: `rework attempt budget exhausted (${attempt}/${maxAttempts}) with ${blocking.length} active issue(s)`,
        };
    }

    // Blocked rather than reworked: the caller can still hand the request to a
    // host that has its own way of applying the feedback.
    if (input.hasReworkCommand === false) {
        return {
            ...base,
            trigger: TRIGGER.BLOCKED,
            action: ACTION.REWORK_REQUIRED,
            reason: `rework required but no rework command is configured (${blocking.length} active issue(s))`,
        };
    }

    // The rework is dispatchable. Whether it is dispatched automatically is the
    // only thing the mode is allowed to decide.
    const dispatched = hasBeenDispatched(active);
    const automatic =
        mode === MODE.AUTO || manualTrigger || (mode === MODE.AUTO_ONCE && !dispatched);

    if (!automatic) {
        // Parked: still reworkable, but nothing runs until an explicit trigger.
        // AUTO_ONCE reports which allowance it spent; MANUAL never had one.
        return {
            ...base,
            trigger: mode === MODE.AUTO_ONCE ? TRIGGER.AUTO_ONCE_EXHAUSTED : TRIGGER.MANUAL,
            action: ACTION.WAITING_FOR_REWORK,
            reason:
                mode === MODE.AUTO_ONCE
                    ? `AUTO_ONCE already dispatched its single automatic rework; ${blocking.length} issue(s) still need a manual trigger`
                    : `MANUAL mode never dispatches automatically; ${blocking.length} issue(s) need a manual trigger`,
            // A parked state is not a resolution and not a safety stop: the issues
            // stay active, so a trigger still has work to hand to the agent.
            waiting: true,
        };
    }

    // Rule 2: outstanding issues with budget left means rework.
    const fresh = active.filter((issue) => Number(issue.detections) === 1).map((issue) => issue.id);
    const carried = active.filter((issue) => Number(issue.detections) > 1).map((issue) => issue.id);
    let trigger = TRIGGER.JUDGE_REWORK_REQUIRED;
    if (blocking.length > 0 && input.verification?.status === 'FAIL')
        trigger = TRIGGER.VERIFICATION_FAILED;
    if (carried.length > 0) trigger = TRIGGER.EXISTING_ERROR_STILL_ACTIVE;
    if (fresh.length > 0) trigger = TRIGGER.NEW_ERROR_DETECTED;
    // A manual trigger outranks the descriptive triggers, but only because the
    // operator said so explicitly; it is recorded so the reason is never lost.
    if (manualTrigger) trigger = TRIGGER.MANUAL_TRIGGER;

    return {
        ...base,
        trigger,
        action: ACTION.REWORK,
        reason: `${blocking.length} active feedback issue(s)`,
    };
}

// -- manual recovery -------------------------------------------------------
//
// The one supported way out of WAITING_FOR_REWORK. It is NOT a second rework
// engine and it grants no privilege the automatic path lacks: it re-asks the
// same decide() with manualTrigger set, so the attempt budget still applies, a
// PARKED run with nothing outstanding still cannot be forced, and nothing here
// resolves an issue. Only a later verification run can.
function triggerRework(input = {}) {
    const decision = decide({ ...input, manualTrigger: true });
    return {
        ...decision,
        manualTrigger: true,
        // True only when the trigger actually released a dispatch. A refused
        // trigger (budget spent, nothing outstanding) says so instead of pretending.
        released: decision.action === ACTION.REWORK,
    };
}

// -- PHASE 6: what the agent actually receives ------------------------------
//
// Only unresolved issues are actionable. Resolved ones are named by id alone,
// so the agent can tell "already fixed, leave it alone" from "never seen" and,
// critically, so FAIF can never re-report a fixed problem as open work.

function renderReworkRequest(input = {}) {
    const decision = input.decision || {};
    const all = Array.isArray(input.issues) ? input.issues : [];
    const active = activeIssues(all);
    const resolved = all.filter((issue) => !UNRESOLVED.has(issue.status));
    const lines = [];

    lines.push(`FAIF FEEDBACK (${decision.action || ACTION.REWORK})`);
    lines.push(`Trigger: ${decision.trigger || 'unknown'}`);
    lines.push(`Reason: ${decision.reason || 'verification requires rework'}`);
    lines.push(`Attempt: ${decision.attempt || 1}/${decision.maxAttempts || 1}`);
    lines.push('');
    if (active.length === 0) {
        lines.push('Active issues: none.');
    } else {
        lines.push(`Active issues (${active.length}):`);
        for (const issue of active) {
            lines.push('');
            lines.push(
                `${issue.id} [${String(issue.severity || '').toUpperCase()}] ${issue.summary}`,
            );
            if (issue.file) lines.push(`${issue.file}${issue.line ? `:${issue.line}` : ''}`);
            if (issue.message && issue.message !== issue.summary)
                lines.push(`Message: ${issue.message}`);
            if (issue.evidence)
                lines.push(`Evidence: ${JSON.stringify(issue.evidence).slice(0, MAX_EVIDENCE)}`);
        }
    }
    if (resolved.length > 0) {
        lines.push('');
        lines.push(
            `Already resolved by verification - do not rework: ${resolved.map((issue) => issue.id).join(', ')}`,
        );
    }
    lines.push('');
    lines.push('Required action:');
    lines.push('Fix only the active issues listed above.');
    lines.push('Do not re-report an issue that is already resolved.');
    lines.push('');
    lines.push('After changes:');
    lines.push('run verification.');

    return {
        schemaVersion: SCHEMA_VERSION,
        trigger: decision.trigger || null,
        action: decision.action || ACTION.REWORK,
        reason: decision.reason || '',
        attempt: decision.attempt || 1,
        maxAttempts: decision.maxAttempts || 1,
        activeIssues: active,
        resolvedIssueIds: resolved.map((issue) => issue.id),
        instruction: lines.join('\n'),
    };
}

function summarize(reconciled, decision, extra = {}) {
    const issues = (reconciled && reconciled.issues) || [];
    const active = activeIssues(issues);
    const blocking = blockingIssues(issues);
    const byStatus = {};
    for (const issue of issues) byStatus[issue.status] = (byStatus[issue.status] || 0) + 1;
    return {
        schemaVersion: SCHEMA_VERSION,
        attempt: (reconciled && reconciled.attempt) || 1,
        at: (reconciled && reconciled.at) || null,
        decision: {
            trigger: decision.trigger,
            action: decision.action,
            reason: decision.reason,
            issues: decision.issues,
            attempt: decision.attempt,
            maxAttempts: decision.maxAttempts,
        },
        summary: {
            total: issues.length,
            active: active.length,
            blocking: blocking.length,
            resolved: byStatus[STATUS.RESOLVED] || 0,
            regressed: byStatus[STATUS.REGRESSED] || 0,
            blocked: byStatus[STATUS.BLOCKED] || 0,
            inProgress: byStatus[STATUS.IN_PROGRESS] || 0,
            byStatus,
        },
        activeIssueIds: active.map((issue) => issue.id),
        blockingIssueIds: blocking.map((issue) => issue.id),
        issues,
        ...extra,
    };
}

module.exports = {
    SCHEMA_VERSION,
    STATUS,
    UNRESOLVED,
    SEVERITY,
    TRIGGER,
    ACTION,
    MODE,
    MODES,
    normalizeMode,
    fingerprint,
    normalizeText,
    makeIssue,
    deriveIssues,
    reconcile,
    markInProgress,
    markBlocked,
    activeIssues,
    blockingIssues,
    hasBeenDispatched,
    decide,
    triggerRework,
    renderReworkRequest,
    summarize,
};
