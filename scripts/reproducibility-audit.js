#!/usr/bin/env node
// FAIF Reproducibility Audit v1 — validates reproducibility manifests without re-running agents.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
function arg(name, fallback = null) {
    const p = `${name}=`;
    const x = process.argv.find((a) => a.startsWith(p));
    return x ? x.slice(p.length) : fallback;
}
function sha(v) {
    return crypto.createHash('sha256').update(v).digest('hex');
}
function load(ref) {
    const p = path.resolve(ref);
    if (!fs.existsSync(p)) throw new Error(`manifest not found: ${p}`);
    return JSON.parse(fs.readFileSync(p, 'utf8'));
}
function audit(m) {
    const problems = [];
    const required = [
        'schemaVersion',
        'deterministic',
        'runId',
        'source',
        'environment',
        'runtime',
        'agent',
        'configFiles',
        'contextSnapshot',
        'task',
        'state',
        'snapshotHash',
    ];
    for (const k of required)
        if (m[k] === undefined || m[k] === null) problems.push(`missing ${k}`);
    if (m.schemaVersion !== 1) problems.push(`unsupported schemaVersion: ${m.schemaVersion}`);
    if (m.deterministic !== true) problems.push('manifest is not deterministic');
    const canonical = { ...m, generatedAt: undefined };
    delete canonical.snapshotHash;
    const expected = sha(JSON.stringify(canonical));
    if (m.snapshotHash && m.snapshotHash !== expected) problems.push('snapshotHash mismatch');
    if (!m.runtime?.configSha256) problems.push('runtime.configSha256 missing');
    if (!m.state?.schemaVersion) problems.push('state.schemaVersion missing');
    if (!Array.isArray(m.configFiles)) problems.push('configFiles must be an array');
    for (const f of m.configFiles || [])
        if (!f.path || !f.sha256 || typeof f.bytes !== 'number')
            problems.push(`invalid config file metadata: ${f.path || '<unknown>'}`);
    if (!m.environment?.node || !m.environment?.platform || !m.environment?.arch)
        problems.push('incomplete environment snapshot');
    if (!m.source || typeof m.source.project !== 'string') problems.push('source.project missing');
    return {
        schemaVersion: 1,
        auditType: 'FAIF_REPRODUCIBILITY_AUDIT',
        status: problems.length ? 'FAIL' : 'PASS',
        runId: m.runId || null,
        checks: {
            requiredFields: problems.filter((x) => x.startsWith('missing ')).length === 0,
            schemaVersion: m.schemaVersion === 1,
            deterministic: m.deterministic === true,
            snapshotHash: !problems.some((x) => x.includes('snapshotHash')),
            configEvidence: Array.isArray(m.configFiles),
            environmentEvidence: Boolean(
                m.environment?.node && m.environment?.platform && m.environment?.arch,
            ),
        },
        problems,
    };
}
function main() {
    const ref = arg('--manifest');
    if (!ref) throw new Error('Usage: --manifest=<reproducibility-manifest.json>');
    const r = audit(load(ref));
    console.log(JSON.stringify(r, null, 2));
    if (r.status === 'FAIL') process.exit(1);
}
if (require.main === module)
    try {
        main();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
module.exports = { audit, load, sha };
