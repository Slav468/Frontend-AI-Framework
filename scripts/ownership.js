// ownership.js — who wrote a file, and has it changed since?
//
// A project install writes the same content twice: once into the canonical
// `.agent/` root and once into the adapter's native projection. Both are
// GENERATED, and both are rewritten on the next install. That creates the one
// problem this module exists to solve:
//
//   A human edits a rule. They may do it in the projection (what their agent
//   actually opens) or in the canonical root. Either way, the next install
//   overwrites it, because "generated" and "owned by the framework" are not the
//   same thing once a human has touched the file.
//
// The only way to tell those apart without guessing is to remember what was
// written. The manifest stores a content hash per file at install time, which
// yields three states instead of two:
//
//   UNCHANGED  disk matches the manifest → safe to overwrite
//   MODIFIED   disk differs            → a human changed it; never overwrite
//   UNKNOWN    not in the manifest     → written by a human, not by us
//
// Without the manifest, a bidirectional sync is a coin flip and a wrong guess
// silently deletes someone's rules. So the manifest is the whole safety story.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MANIFEST_VERSION = 1;
// A short, fixed-length hash. This is an integrity marker for "did this change",
// not a security control, so a truncated digest is enough and keeps the stamp
// readable in a diff.
const HASH_ALGORITHM = 'sha256';
const HASH_LENGTH = 16;

const STATES = {
    UNCHANGED: 'UNCHANGED',
    MODIFIED: 'MODIFIED',
    UNKNOWN: 'UNKNOWN',
};

function hashContent(text) {
    return crypto
        .createHash(HASH_ALGORITHM)
        .update(text, 'utf8')
        .digest('hex')
        .slice(0, HASH_LENGTH);
}

function hashFile(file) {
    return hashContent(fs.readFileSync(file, 'utf8'));
}

/** Every file under `dir`, as POSIX paths relative to `dir`, sorted for stability. */
function listFiles(dir) {
    const out = [];
    if (fs.existsSync(dir) === false) return out;
    const walk = (current) => {
        for (const entry of fs
            .readdirSync(current, { withFileTypes: true })
            .sort((a, b) => a.name.localeCompare(b.name))) {
            const full = path.join(current, entry.name);
            if (entry.isDirectory()) walk(full);
            else out.push(path.relative(dir, full).split(path.sep).join('/'));
        }
    };
    walk(dir);
    return out.sort();
}

/**
 * Hash a whole tree into { "<rel>": "<hash>" }.
 * Used for both roots so the two sides are always measured the same way.
 */
function hashTree(dir) {
    const out = {};
    for (const rel of listFiles(dir)) {
        try {
            out[rel] = hashFile(path.join(dir, rel));
        } catch {
            // A file that vanished between listing and reading is simply absent; the
            // next install or doctor run resolves it.
        }
    }
    return out;
}

function readManifest(file) {
    if (fs.existsSync(file) === false) return null;
    try {
        const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (parsed?.manifestVersion !== MANIFEST_VERSION) return null;
        return parsed;
    } catch {
        // A corrupt manifest is treated as absent: the next install rebuilds it.
        // That degrades to "everything is UNKNOWN", which never overwrites.
        return null;
    }
}

function writeManifest(file, data) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(
        file,
        JSON.stringify({ manifestVersion: MANIFEST_VERSION, ...data }, null, 2) + '\n',
        'utf8',
    );
    return file;
}

/**
 * Classify one tree against what the manifest says we wrote there.
 * Returns { UNCHANGED|MODIFIED|UNKNOWN, added, removed } — `added` is present
 * on disk but not in the manifest (a human's new file), `removed` the reverse.
 */
function classify(dir, expected) {
    const actual = hashTree(dir);
    const state = { state: STATES.UNCHANGED, added: [], removed: [], modified: [] };
    for (const [rel, hash] of Object.entries(actual)) {
        if (expected[rel] === undefined) state.added.push(rel);
        else if (expected[rel] !== hash) state.modified.push(rel);
    }
    for (const rel of Object.keys(expected || {})) {
        if (actual[rel] === undefined) state.removed.push(rel);
    }
    if (state.modified.length > 0) state.state = STATES.MODIFIED;
    else if (state.added.length > 0 || state.removed.length > 0) state.state = STATES.UNKNOWN;
    return state;
}

module.exports = {
    MANIFEST_VERSION,
    STATES,
    hashContent,
    hashFile,
    listFiles,
    hashTree,
    readManifest,
    writeManifest,
    classify,
};
