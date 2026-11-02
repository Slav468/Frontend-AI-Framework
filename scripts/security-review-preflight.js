#!/usr/bin/env node
// Machine-checkable preflight for the human security review. This never claims
// human sign-off; it only verifies that the automated prerequisites are ready.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');

function run(args) {
    const r = spawnSync(process.execPath, args, {
        cwd: ROOT,
        encoding: 'utf8',
        maxBuffer: 16 * 1024 * 1024,
    });
    return { exitCode: r.status, stdout: (r.stdout || '').trim(), stderr: (r.stderr || '').trim() };
}
function parseJson(r) {
    try {
        return JSON.parse(r.stdout);
    } catch {
        return null;
    }
}
const checks = [];
const security = run(['scripts/security-audit.js']);
const securityJson = parseJson(security);
checks.push({
    name: 'static-security-audit',
    status: securityJson?.status === 'PASS' ? 'PASS' : 'FAIL',
    findings: securityJson?.findings?.length ?? null,
});
const architecture = run(['scripts/architecture-audit.js']);
checks.push({ name: 'architecture-audit', status: architecture.exitCode === 0 ? 'PASS' : 'FAIL' });
const hardening = run(['scripts/hardening-audit.js']);
checks.push({ name: 'hardening-audit', status: hardening.exitCode === 0 ? 'PASS' : 'FAIL' });
const validation = run(['scripts/validate-parallel.js', '--check']);
checks.push({
    name: 'validator-suite',
    status: validation.exitCode === 0 ? 'PASS' : 'FAIL',
    outputTail: validation.stdout.slice(-1000),
});
// A missing checklist must produce failing checklist checks, not an ENOENT that
// discards every check this preflight has already recorded.
const checklistPath = path.join(ROOT, 'docs', 'SECURITY-REVIEW-CHECKLIST.md');
const checklist = fs.existsSync(checklistPath) ? fs.readFileSync(checklistPath, 'utf8') : '';
const requiredSections = [
    'Host command boundary',
    'Filesystem and repository',
    'Agent isolation',
    'Deployment',
    'Sign-off',
];
for (const section of requiredSections)
    checks.push({
        name: `checklist:${section}`,
        status: checklist.includes(`## ${section}`) ? 'PASS' : 'FAIL',
    });
const automatedPass = checks.every((x) => x.status === 'PASS');
const report = {
    schemaVersion: 1,
    audit: 'FAIF_SECURITY_REVIEW_PREFLIGHT',
    status: automatedPass ? 'READY_FOR_HUMAN_REVIEW' : 'BLOCKED',
    humanReviewCompleted: false,
    automatedPrerequisites: checks,
    note: 'This report is not a human security sign-off and must not be treated as one.',
};
console.log(JSON.stringify(report, null, 2));
process.exit(automatedPass ? 0 : 1);
