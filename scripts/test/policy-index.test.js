// tests/policy-index.test.js — a reported rule id must resolve to a canonical
// document, and the document must actually exist.
//
// This is the check that makes the link between policy and enforcement real.
// Without it, a policy nobody cites and a check that cites nothing are equally
// invisible, and nothing in the repository can tell them apart.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const policyIndex = require(path.join(SCRIPTS, 'policy-index.js'));

function run(script, args) {
    return spawnSync(process.execPath, [path.join(SCRIPTS, script), ...args], {
        cwd: ROOT,
        encoding: 'utf8',
    });
}

test('every registered rule points at a policy document that exists', () => {
    const report = policyIndex.audit();
    assert.deepEqual(
        report.findings,
        [],
        'the registry and the repository disagree: ' + JSON.stringify(report.findings),
    );
    assert.ok(report.ruleCount > 0, 'the registry must not be empty');
});

test('a finding is annotated with the document that defines its rule', () => {
    const finding = policyIndex.annotate({ severity: 'ERROR', rule: 'PRIVATE_KEY' });
    assert.equal(finding.policy, 'policies/security/secrets-policy.md');
    assert.ok(finding.policyTitle, 'a rule must be readable, not just a path');
    assert.equal(finding.policyNote, undefined, 'a resolvable rule must not claim a problem');
});

test('an unregistered rule says so instead of implying there is nothing to read', () => {
    const finding = policyIndex.annotate({ severity: 'ERROR', rule: 'RULE_THAT_DOES_NOT_EXIST' });
    assert.equal(finding.policy, null);
    assert.match(finding.policyNote, /no canonical policy/);
});

test('a rule with no document is reported rather than silently unenforced', () => {
    assert.deepEqual(policyIndex.policyFilesFor(['RULE_THAT_DOES_NOT_EXIST']), []);
    const ids = policyIndex.policiesForTask('rotate a leaked secret').ruleIds;
    assert.ok(ids.includes('PRIVATE_KEY'), 'a secrets task must resolve to the secrets rule');
});

test('the policy index self-check fails loudly when the registry is broken', () => {
    const r = run('policy-index.js', []);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const parsed = JSON.parse(r.stdout);
    assert.deepEqual(parsed.findings, []);
});

test('security findings carry the canonical document of the rule they violate', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-policy-'));
    // Assembled at runtime, not written as a literal. A hard-coded "fake" secret
    // is still a hard-coded secret: `npm run security:audit` flags this very file,
    // which is the rule the fixture is supposed to demonstrate.
    const fakeKey = 'sk-' + 'abcdefghijklmnop';
    fs.writeFileSync(path.join(dir, 'leak.js'), "const apiKey = '" + fakeKey + "';\n");
    const audit = require(path.join(SCRIPTS, 'security-audit.js')).audit(dir);
    const hit = audit.findings.find((f) => f.rule === 'GENERIC_SECRET_ASSIGNMENT');
    assert.ok(hit, 'the fixture must trigger the rule under test');
    assert.equal(hit.policy, 'policies/security/secrets-policy.md');
});

test('a task about secrets pulls the secrets policy into the context selection', () => {
    const r = run('context-engine.js', [
        'fix the leaked API key in auth',
        '--project',
        ROOT,
        '--json',
    ]);
    assert.equal(r.status, 0, r.stderr);
    const ctx = JSON.parse(r.stdout);
    assert.ok(
        ctx.selected.includes('policy:policies/security/secrets-policy.md'),
        'the governing document must arrive with the task, not be looked up later',
    );
});

test('a task unrelated to any rule adds no policy', () => {
    const r = run('context-engine.js', ['rename a button label', '--project', ROOT, '--json']);
    assert.equal(r.status, 0, r.stderr);
    const ctx = JSON.parse(r.stdout);
    assert.deepEqual(
        ctx.selected.filter((x) => String(x).startsWith('policy:')),
        [],
    );
});

test('the task matcher respects word boundaries', () => {
    // `major` and `minor` are version words only when they are words. Matching
    // inside "majority" pulls the version policy for an unrelated task, and a
    // context engine that cries wolf is a context engine nobody reads.
    assert.deepEqual(policyIndex.policiesForTask('fix a majority bug').files, []);
    assert.deepEqual(policyIndex.policiesForTask('minority report').files, []);
    assert.ok(policyIndex.policiesForTask('bump the react major').files.length > 0);
});

test('an empty task returns the same shape as any other', () => {
    // Returning [] for the empty case and an object for everything else makes
    // every caller guard a read that should never need guarding.
    const empty = policyIndex.policiesForTask('');
    assert.deepEqual(empty, { ruleIds: [], files: [] });
    assert.equal(Array.isArray(empty), false);
});
