#!/usr/bin/env node
// FAIF Runtime Evidence Integrity v1 — hashes terminal runtime state and event evidence.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CONFIG = {
    root: '.faif',
    stateFile: 'runtime-state.json',
    eventsFile: 'runtime-events.jsonl',
    manifestFile: 'runtime-integrity.json',
};
function file(root, name) {
    return path.join(root, CONFIG.root, name);
}
function sha256Buffer(buffer) {
    return crypto.createHash('sha256').update(buffer).digest('hex');
}
function hashFile(root, name) {
    const p = file(root, name);
    if (!fs.existsSync(p)) return null;
    return sha256Buffer(fs.readFileSync(p));
}
function readJson(p) {
    try {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
        return null;
    }
}
function finalize(root, runId) {
    const state = readJson(file(root, CONFIG.stateFile));
    if (!state || !state.runId) throw new Error('runtime state is missing or invalid');
    if (runId && state.runId !== runId)
        throw new Error(`runId mismatch: expected ${runId}, got ${state.runId}`);
    const manifest = {
        schemaVersion: 1,
        runId: state.runId,
        status: state.status,
        generatedAt: new Date().toISOString(),
        files: {
            state: { name: CONFIG.stateFile, sha256: hashFile(root, CONFIG.stateFile) },
            events: { name: CONFIG.eventsFile, sha256: hashFile(root, CONFIG.eventsFile) },
        },
        algorithm: 'sha256',
    };
    fs.mkdirSync(path.dirname(file(root, CONFIG.manifestFile)), { recursive: true });
    fs.writeFileSync(file(root, CONFIG.manifestFile), JSON.stringify(manifest, null, 2) + '\n');
    return { status: 'PASS', manifest };
}
// A manifest that is absent, empty, truncated mid-write, or valid JSON of the
// wrong shape are four different failures. readJson collapsed all four into
// null, so an interrupted write reported itself as INTEGRITY_MANIFEST_MISSING —
// the exact "a truncated file looked like one that never existed" confusion this
// module exists to prevent. The state file cannot be separated this way because
// its hash is in the manifest; the manifest is the reference, so it must speak up.
function readManifest(p) {
    if (!fs.existsSync(p)) return { value: null, state: 'missing' };
    let raw;
    try {
        raw = fs.readFileSync(p, 'utf8');
    } catch {
        return { value: null, state: 'unreadable' };
    }
    if (!raw.trim()) return { value: null, state: 'empty' };
    try {
        return { value: JSON.parse(raw), state: 'ok' };
    } catch {
        return { value: null, state: 'unparseable' };
    }
}

function check(root) {
    const read = readManifest(file(root, CONFIG.manifestFile));
    if (read.state !== 'ok') {
        return {
            schemaVersion: 1,
            status: 'FAIL',
            reason:
                read.state === 'missing'
                    ? 'INTEGRITY_MANIFEST_MISSING'
                    : `INTEGRITY_MANIFEST_${read.state.toUpperCase()}`,
            manifestState: read.state,
        };
    }
    const manifest = read.value;
    const state = readJson(file(root, CONFIG.stateFile));
    const problems = [];
    if (!state) problems.push('runtime state missing or invalid');
    if (state && state.runId !== manifest.runId) problems.push('runId mismatch');
    for (const key of ['state', 'events']) {
        const entry = manifest.files?.[key];
        // A manifest that does not describe this evidence is a manifest defect. The
        // old code fell back to the default filename, then reported "evidence file
        // missing" — blaming files that were present and intact for a bad manifest.
        if (!entry || typeof entry.sha256 !== 'string' || typeof entry.name !== 'string') {
            problems.push(`manifest does not describe ${key} evidence`);
            continue;
        }
        const actual = hashFile(root, entry.name);
        if (!actual) problems.push(`${key}: evidence file missing`);
        else if (entry.sha256 !== actual) problems.push(`${key}: sha256 mismatch`);
    }
    return {
        schemaVersion: 1,
        status: problems.length ? 'FAIL' : 'PASS',
        runId: manifest.runId,
        problems,
        checked: ['state', 'events'],
    };
}
function invalidate(root) {
    try {
        fs.unlinkSync(file(root, CONFIG.manifestFile));
    } catch {}
}
function main() {
    const args = process.argv.slice(2);
    const projectArg = args.find((a) => a.startsWith('--project='));
    const root = path.resolve(projectArg ? projectArg.slice('--project='.length) : process.cwd());
    const result = args.includes('--check')
        ? check(root)
        : finalize(root, args.find((a) => a.startsWith('--run-id='))?.slice('--run-id='.length));
    console.log(JSON.stringify(result, null, 2));
    if (result.status === 'FAIL') process.exit(1);
}
if (require.main === module) main();
module.exports = { finalize, check, invalidate, hashFile };
