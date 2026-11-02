#!/usr/bin/env node
// scripts/policy-index.js — the bridge from a reported rule id to the canonical
// document that defines it.
//
// The problem this exists to solve: every static check in this repository reports
// an internal id (`SHELL_TRUE_REVIEW`, `declared-vs-resolved`) and nothing else.
// That id is meaningful only inside the script that produced it, so three
// things follow from it:
//
//   1. an agent shown a failing check cannot look up what the rule actually says;
//   2. a document under policies/ that no check cites is not enforced, it is
//      decoration — and nothing in the repository could tell the difference;
//   3. a check id that has no policy entry is invisible drift, because neither
//      side knows the other is supposed to exist.
//
// `config/audit-rules-v1.json` is the single place that joins the two sides.
// It is data, not prose, so it can be checked: every id a check can emit must
// have an entry, and every policy path must exist.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const REGISTRY_REL = path.join('config', 'audit-rules-v1.json');

let cached = null;

function load() {
    if (cached) return cached;
    const file = path.join(ROOT, REGISTRY_REL);
    cached = { file: file, rules: {}, errors: [] };
    let parsed;
    try {
        parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
        cached.errors.push('cannot read ' + REGISTRY_REL + ': ' + err.message);
        return cached;
    }
    for (const [id, entry] of Object.entries(parsed.rules || {})) {
        cached.rules[id] = {
            id: id,
            policy: entry.policy,
            title: entry.title || id,
            exists: entry.policy ? fs.existsSync(path.join(ROOT, entry.policy)) : false,
        };
    }
    return cached;
}

/** The canonical document for a rule id, or null when nothing declares it. */
function policyFor(ruleId) {
    if (!ruleId) return null;
    const hit = load().rules[ruleId];
    return hit ? hit : null;
}

/**
 * Attach the canonical policy to a finding, in place.
 * A finding that cannot be traced to a document says so rather than implying
 * there is nothing to read — silence would read as "no rule applies".
 */
function annotate(finding) {
    if (!finding || !finding.rule) return finding;
    const hit = policyFor(finding.rule);
    if (!hit) {
        finding.policy = null;
        finding.policyNote = 'no canonical policy is registered for this rule id';
        return finding;
    }
    finding.policy = hit.policy;
    finding.policyTitle = hit.title;
    if (hit.exists === false)
        finding.policyNote = 'registered policy file is missing: ' + hit.policy;
    return finding;
}

/** Annotate a list of findings, returning the same array. */
function annotateAll(findings) {
    for (const finding of findings || []) annotate(finding);
    return findings;
}

/**
 * Every canonical document cited by the registry. Used to load the rules that
 * actually govern the current task, rather than all of them.
 */
function policyFilesFor(ruleIds) {
    const out = [];
    for (const id of ruleIds || []) {
        const hit = policyFor(id);
        if (hit && hit.exists && out.includes(hit.policy) === false) out.push(hit.policy);
    }
    return out;
}

/**
 * Self-check: the registry and the repository must agree.
 * Returns findings rather than throwing, so a caller decides how loudly to fail.
 */
function audit() {
    const { rules, errors } = load();
    const findings = [];
    for (const err of errors)
        findings.push({ severity: 'ERROR', rule: 'POLICY_INDEX_UNREADABLE', reason: err });
    for (const [id, entry] of Object.entries(rules)) {
        if (!entry.policy) {
            findings.push({
                severity: 'ERROR',
                rule: 'POLICY_NO_DOCUMENT',
                reason: id + ' has no policy path',
            });
            continue;
        }
        if (entry.exists === false) {
            findings.push({
                severity: 'ERROR',
                rule: 'POLICY_FILE_MISSING',
                reason: id + ' -> ' + entry.policy,
            });
        }
    }
    return {
        schemaVersion: 1,
        engine: 'policy-index-v1',
        registry: REGISTRY_REL.replace(/\\/g, '/'),
        ruleCount: Object.keys(rules).length,
        findings: findings,
    };
}

/**
 * Canonical documents a task plausibly needs, matched on the task wording.
 *
 * This is the half that actually reaches an agent. A rule linked to a failing
 * check helps whoever reads the report; pulling the document into the context
 * selection helps the agent that has to satisfy the check in the first place.
 * The match is intentionally coarse and additive — a document that turns out to
 * be unnecessary costs a few hundred tokens, while a missing one costs a rework
 * cycle in which the agent never learns what the rule says.
 */
// Word boundaries, not bare substrings: `major` and `minor` appear inside
// "majority" and "minority", and a context engine that pulls the version policy
// for a majority bug is a context engine nobody trusts.
const TASK_SIGNALS = [
    {
        re: /\b(secrets?|credentials?|passwords?|tokens?|api[ -]?keys?|private key|leaks?|redact|exfiltrat)/i,
        rules: ['PRIVATE_KEY', 'AWS_ACCESS_KEY', 'GENERIC_SECRET_ASSIGNMENT'],
    },
    {
        re: /\b(shell|spawn|exec|execute|command line|injection|child_process|subprocess)\b/i,
        rules: ['SHELL_TRUE_REVIEW'],
    },
    {
        re: /\b(versions?|outdated|dependencies|dependency|upgrade|downgrade|bump|major|minor|patch|semver|react 19|next\.js 15)\b/i,
        rules: ['react-next', 'declared-vs-resolved'],
    },
];

function policiesForTask(task) {
    const text = String(task || '');
    // Always the same shape, so a caller can read `.files` without guarding.
    const ids = [];
    for (const signal of TASK_SIGNALS) {
        if (text === '' || !signal.re.test(text)) continue;
        for (const id of signal.rules) if (ids.includes(id) === false) ids.push(id);
    }
    return { ruleIds: ids, files: policyFilesFor(ids) };
}

module.exports = {
    load,
    policyFor,
    annotate,
    annotateAll,
    policyFilesFor,
    policiesForTask,
    audit,
};

if (require.main === module) {
    const report = audit();
    console.log(JSON.stringify(report, null, 2));
    process.exit(report.findings.length === 0 ? 0 : 1);
}
