// scripts/feedback-store.js — canonical Host → Framework feedback store.
//
// Host projects keep feedback local and agent-agnostic:
//
//   <project>/.faif/feedback/
//   ├── gaps/        GAP-YYYYMMDD-NNN.json
//   ├── lessons/     LES-YYYYMMDD-NNN.json
//   └── incidents/   INC-YYYYMMDD-NNN.json
//
// Every record carries the fixed field set (id, createdAt, source, project,
// type, severity, component, problem, evidence, impact, proposedResolution,
// status) so any agent or human can read it without FAIF-specific tooling.
// Export copies records into the framework inbox (feedback/inbox/)
// idempotently by id; nothing else in the framework is ever modified —
// human review owns the next pipeline step (no automatic framework changes).
//
// Store root resolution (resolveStoreRoot), highest priority first:
//   1. FAIF_FEEDBACK_DIR          — explicit override (tests, CI, odd layouts)
//   2. nearest .faif/ walking up from cwd — installed host mode
//   3. null — no store here (the framework repo itself logs docs/gaps.md)
//
// Framework target resolution is delegated to agent-paths.resolveFrameworkRoot
// (the single source of truth for "where is the canonical FAIF"):
//   FAIF_ROOT → FAIF_HOME → .faif/config/framework-location.json (relative
//   locator) → legacy .faif/config/feedback.json → discovery next to the
//   project → null. Null means DEFERRED, never data loss.

const fs = require('fs');
const path = require('path');
const paths = require('./agent-paths');

const SCHEMA_VERSION = 1;
const TYPES = ['gap', 'lesson', 'incident'];
const TYPE_DIRS = { gap: 'gaps', lesson: 'lessons', incident: 'incidents' };
const TYPE_PREFIX = { gap: 'GAP', lesson: 'LES', incident: 'INC' };
const SEVERITIES = ['low', 'medium', 'high', 'critical'];
// A record moves from `open` to exactly one terminal state. `rejected` and
// `duplicate` exist because "reviewed and found invalid" and "reviewed and
// found invalid" are DIFFERENT outcomes from "fixed" — collapsing them all into
// `resolved` would make the inbox lie about what happened to it.
const STATUSES = ['open', 'resolved', 'rejected', 'duplicate', 'deferred'];
const TERMINAL_STATUSES = STATUSES.filter((s) => s !== 'open');
const DEFAULT_RESOLVE_STATUS = 'resolved';
const FIELDS = [
    'id',
    'createdAt',
    'source',
    'project',
    'type',
    'severity',
    'component',
    'problem',
    'evidence',
    'impact',
    'proposedResolution',
    'status',
];
const ID_RE = /^(GAP|LES|INC)-\d{8}-\d{3}$/;

// Terminal records move out of the inbox into a sibling archive. The inbox is the
// live review queue; the archive is the memory of what was already decided.
// Deleting a closed record would make the same finding rediscoverable — the
// repository already carries three duplicate pairs that were re-reported and
// closed by hand, which is exactly what the archive prevents.
const ARCHIVE_DIRNAME = 'archive';

// ── Helpers ───────────────────────────────────────────────────────────────

function pad(n, width) {
    return String(n).padStart(width, '0');
}

function today(date) {
    const d = date || new Date();
    return d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
}

function resolveStoreRoot(cwd) {
    if (process.env.FAIF_FEEDBACK_DIR) return path.resolve(process.env.FAIF_FEEDBACK_DIR);
    let dir = path.resolve(cwd || process.cwd());
    for (;;) {
        const faif = path.join(dir, '.faif');
        if (fs.existsSync(faif) && fs.statSync(faif).isDirectory()) {
            return path.join(faif, 'feedback');
        }
        const parent = path.dirname(dir);
        if (parent === dir) return null;
        dir = parent;
    }
}

// The store lives at <project>/.faif/feedback; an override dir (tests) is
// treated as its own project container.
function projectRootOf(storeRoot) {
    const marker = path.sep + '.faif' + path.sep + 'feedback';
    if (storeRoot.endsWith(marker)) return storeRoot.slice(0, -marker.length);
    return path.dirname(storeRoot);
}

function validateEntry(entry) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return ['record is not an object'];
    }
    const errors = [];
    for (const field of FIELDS) {
        if (typeof entry[field] !== 'string' || entry[field].trim() === '') {
            errors.push('missing field: ' + field);
        }
    }
    if (entry.id && !ID_RE.test(entry.id)) errors.push('malformed id: ' + entry.id);
    if (entry.type && !TYPES.includes(entry.type)) errors.push('unknown type: ' + entry.type);
    if (entry.severity && !SEVERITIES.includes(entry.severity))
        errors.push('unknown severity: ' + entry.severity);
    if (entry.status && !STATUSES.includes(entry.status))
        errors.push('unknown status: ' + entry.status);
    return errors;
}

function typeDir(storeRoot, type) {
    return path.join(storeRoot, TYPE_DIRS[type]);
}

function ensureStore(storeRoot) {
    for (const type of TYPES) fs.mkdirSync(typeDir(storeRoot, type), { recursive: true });
    return storeRoot;
}

function nextId(storeRoot, type, date) {
    const prefix = TYPE_PREFIX[type] + '-' + date + '-';
    let max = 0;
    const scan = function (dir) {
        if (!fs.existsSync(dir)) return;
        for (const name of fs.readdirSync(dir)) {
            const m = name.match(new RegExp('^' + prefix + '(\\d{3})\\.json$'));
            if (m) max = Math.max(max, Number(m[1]));
        }
    };
    scan(typeDir(storeRoot, type));
    // Several hosts export into one framework inbox. An id already carried by the
    // inbox is never reissued locally — otherwise a fresh host would mint
    // GAP-<today>-001 and every export would land as a CONFLICT. When the
    // framework is not resolvable we simply cannot see the inbox; export then
    // reports the conflict and the record stays local for human resolution.
    // The archive is scanned for the same reason: a closed record leaves the inbox
    // but keeps its id, so an inbox-only scan would reissue it to a fresh host and
    // turn a routine export into a conflict with a decision already taken.
    const target = resolveFrameworkTarget(process.cwd());
    if (target) {
        scan(target.inboxDir);
        scan(archiveOf(target.frameworkRoot));
    }
    return prefix + pad(max + 1, 3);
}

// ── CRUD ──────────────────────────────────────────────────────────────────

function createEntry(storeRoot, type, fields) {
    if (!TYPES.includes(type)) throw new Error('unknown feedback type: ' + type);
    ensureStore(storeRoot);
    const date = today();
    const entry = {
        schemaVersion: SCHEMA_VERSION,
        id: nextId(storeRoot, type, date),
        createdAt: new Date().toISOString(),
        source: fields.source || 'report-gap',
        project: fields.project || path.basename(projectRootOf(storeRoot)),
        type: type,
        severity: SEVERITIES.includes(fields.severity) ? fields.severity : 'medium',
        component: fields.component || 'general',
        problem: String(fields.problem || '').trim(),
        evidence: fields.evidence || '_not provided_',
        impact: fields.impact || '_not provided_',
        proposedResolution: fields.proposedResolution || '_not provided_',
        status: 'open',
    };
    const errors = validateEntry(entry);
    if (errors.length > 0) throw new Error('invalid feedback entry: ' + errors.join('; '));
    const file = path.join(typeDir(storeRoot, type), entry.id + '.json');
    fs.writeFileSync(file, JSON.stringify(entry, null, 2) + '\n', 'utf8');
    // Report what is already on record BEFORE anyone spends time on the finding.
    // The repository's own inbox held three duplicate pairs, all closed by hand,
    // because nothing said "this is already known" at the moment it was written.
    return { entry: entry, file: file, similar: similarFor(entry, storeRoot) };
}

// Where a new record can collide: this host's own store, the framework queue, and
// the archive of everything already decided.
function similarFor(entry, storeRoot) {
    const search = [storeRoot];
    const target = resolveFrameworkTarget(process.cwd());
    if (target) {
        search.push(target.inboxDir);
        search.push(archiveOf(target.frameworkRoot));
    }
    return findSimilar(search, entry);
}

// Read every *.json in ONE directory, validating each. A host store groups
// records into type subdirectories; the framework inbox is flat. Both go through
// here so a record is validated identically wherever it lives.
function readDirEntries(dir) {
    const entries = [];
    const corrupt = [];
    if (!dir || !fs.existsSync(dir)) return { entries: entries, corrupt: corrupt };
    for (const name of fs.readdirSync(dir).sort()) {
        if (!name.endsWith('.json')) continue;
        const file = path.join(dir, name);
        let parsed;
        try {
            parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
        } catch (err) {
            corrupt.push({ file: file, error: 'invalid JSON: ' + err.message });
            continue;
        }
        const errors = validateEntry(parsed);
        if (errors.length > 0) {
            corrupt.push({ file: file, error: errors.join('; ') });
            continue;
        }
        entries.push(parsed);
    }
    return { entries: entries, corrupt: corrupt };
}

function sortEntries(entries) {
    entries.sort(function (a, b) {
        if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
        return a.id < b.id ? -1 : 1;
    });
    return entries;
}

function listEntries(storeRoot) {
    const entries = [];
    const corrupt = [];
    if (!storeRoot || !fs.existsSync(storeRoot)) return { entries: entries, corrupt: corrupt };
    for (const type of TYPES) {
        const read = readDirEntries(typeDir(storeRoot, type));
        entries.push(...read.entries);
        corrupt.push(...read.corrupt);
    }
    return { entries: sortEntries(entries), corrupt: corrupt };
}

/** The framework inbox: a flat directory of records, one JSON per file. */
function listInbox(inboxDir) {
    const read = readDirEntries(inboxDir);
    return { entries: sortEntries(read.entries), corrupt: read.corrupt };
}

// ── Duplicate detection ────────────────────────────────────────────────────
//
// The repository's own inbox carried three duplicate pairs before the archive
// existed: the same finding was reported twice and closed by hand both times.
// These functions make that visible at the moment a record is created, so the
// reviewer is told instead of having to remember.
//
// Two confidence levels, never one: an exact key match is the same wording about
// the same component, which is a duplicate beyond doubt. A token overlap is only
// a hint — the same component can legitimately produce different findings, so a
// partial match must not be presented as a verdict.

function normalizeText(text) {
    return String(text || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

/** Exact identity: same component, same problem wording. */
function duplicateKey(entry) {
    return normalizeText(entry.component) + '|' + normalizeText(entry.problem);
}

function tokensOf(entry) {
    const text = normalizeText(entry.problem);
    return text === '' ? [] : text.split(' ').filter((t) => t.length > 2);
}

// Jaccard overlap on the problem wording, gated by the component so two
// unrelated findings that happen to share a word ("fix", "add") never match.
const RELATED_THRESHOLD = 0.6;

function jaccard(a, b) {
    if (a.length === 0 || b.length === 0) return 0;
    const setB = new Set(b);
    let shared = 0;
    for (const t of new Set(a)) if (setB.has(t)) shared += 1;
    return shared / (new Set(a).size + setB.size - shared);
}

/**
 * Look for records that already cover this one.
 * `dirs` are searched in order, so passing [inbox, archive] prefers a still-open
 * record over an archived one when the same finding appears in both.
 */
function findSimilar(dirs, candidate) {
    const exact = [];
    const related = [];
    const key = duplicateKey(candidate);
    const tokens = tokensOf(candidate);
    const wanted = normalizeText(candidate.component);
    for (const dir of dirs) {
        const read = readDirEntries(dir);
        for (const entry of read.entries) {
            if (entry.id && candidate.id && entry.id === candidate.id) continue;
            if (duplicateKey(entry) === key) {
                exact.push({
                    id: entry.id,
                    status: entry.status,
                    problem: entry.problem,
                    resolvedBy: entry.resolvedBy || null,
                });
                continue;
            }
            if (normalizeText(entry.component) !== wanted) continue;
            if (jaccard(tokens, tokensOf(entry)) >= RELATED_THRESHOLD) {
                related.push({
                    id: entry.id,
                    status: entry.status,
                    problem: entry.problem,
                    resolvedBy: entry.resolvedBy || null,
                });
            }
        }
    }
    return { exact: exact, related: related };
}

function findEntry(storeRoot, id) {
    if (!storeRoot || !fs.existsSync(storeRoot)) return null;
    // A host store groups records by type; the framework inbox is flat. Try the
    // type directories first, then the root itself — otherwise resolve() silently
    // finds nothing in the inbox, which is where review actually happens.
    const candidates = TYPES.map((type) => path.join(typeDir(storeRoot, type), id + '.json'));
    candidates.push(path.join(storeRoot, id + '.json'));
    for (const file of candidates) {
        if (fs.existsSync(file)) {
            try {
                return { entry: JSON.parse(fs.readFileSync(file, 'utf8')), file: file };
            } catch (err) {
                return { entry: null, file: file };
            }
        }
    }
    return null;
}

// Move a record to a terminal status and RECORD WHY. The note is what turns a
// status flip into a review trail; a bare `status: "resolved"` three months
// later tells a reader nothing about the decision. The note is required for
// anything other than a plain resolution, so a rejection always carries a reason.
//
// `opts.files` and `opts.duplicateOf` populate the structured `resolvedBy`
// block. The note stays free text for the human narrative, but a machine-readable
// pointer to the changed file is what lets the archive answer "is this already
// fixed, and where?" without parsing prose.
function resolveEntry(storeRoot, id, options) {
    const opts = options || {};
    const status = opts.status || DEFAULT_RESOLVE_STATUS;
    if (TERMINAL_STATUSES.includes(status) === false) {
        const error = new Error(
            'FEEDBACK_BAD_STATUS: ' +
                status +
                ' (expected one of ' +
                TERMINAL_STATUSES.join(', ') +
                ')',
        );
        error.code = 'FEEDBACK_BAD_STATUS';
        throw error;
    }
    const hit = findEntry(storeRoot, id);
    if (!hit || !hit.entry) return false;
    const note = (opts.note || '').trim();
    if (status !== DEFAULT_RESOLVE_STATUS && note === '') {
        const error = new Error(
            'FEEDBACK_NOTE_REQUIRED: ' + status + ' needs a note explaining the decision',
        );
        error.code = 'FEEDBACK_NOTE_REQUIRED';
        throw error;
    }
    hit.entry.status = status;
    if (note !== '') hit.entry.resolution = note;
    hit.entry.resolvedAt = new Date().toISOString();
    const resolvedBy = buildResolvedBy(opts, note);
    if (resolvedBy) hit.entry.resolvedBy = resolvedBy;
    fs.writeFileSync(hit.file, JSON.stringify(hit.entry, null, 2) + '\n', 'utf8');
    // A terminal record leaves the live queue but is never deleted: it moves to the
    // archive so the finding stays discoverable and deduplication can still find it.
    if (opts.archive && opts.archiveDir) moveToArchive(hit.file, opts.archiveDir);
    return true;
}

// Only write the block when it carries something. A plain rejection has no file
// and no original, so it keeps the shape it always had.
function buildResolvedBy(opts, note) {
    const files = Array.isArray(opts.files)
        ? opts.files.map((f) => String(f).trim()).filter(Boolean)
        : [];
    const duplicateOf = opts.duplicateOf ? String(opts.duplicateOf).trim() : '';
    const block = {};
    if (duplicateOf) block.duplicateOf = duplicateOf;
    // Recover a file pointer from an older note ("... added to version-policy.md")
    // so existing records are not left behind without a machine-readable link.
    const inferred = files.length === 0 ? inferFilesFromNote(note) : files;
    if (inferred.length > 0) block.files = inferred;
    return Object.keys(block).length > 0 ? block : null;
}

// Best-effort upgrade path for records closed before `resolvedBy` existed. It
// only recognises repository-looking paths, so a sentence mentioning "policy" in
// prose is not mistaken for a changed file.
function inferFilesFromNote(note) {
    if (!note) return [];
    const found = note.match(/[\w./-]+\.(?:md|json|js|mjs|cjs|ts|tsx|jsx|yml|yaml)\b/g) || [];
    const unique = [];
    for (const f of found) {
        if (f.includes('/') || /\.[a-z]+$/i.test(f)) {
            if (unique.includes(f) === false) unique.push(f);
        }
    }
    return unique.slice(0, 8);
}

function moveToArchive(file, archiveDir) {
    const target = path.join(archiveDir, path.basename(file));
    if (path.resolve(file) === path.resolve(target)) return target;
    fs.mkdirSync(archiveDir, { recursive: true });
    if (fs.existsSync(target)) {
        // Never clobber an archived record that is not the same bytes; the reviewer
        // resolves it by hand.
        const same = fs.readFileSync(target, 'utf8') === fs.readFileSync(file, 'utf8');
        if (same) {
            fs.unlinkSync(file);
            return target;
        }
        const error = new Error(
            'FEEDBACK_ARCHIVE_CONFLICT: ' +
                path.basename(file) +
                ' already archived with different content',
        );
        error.code = 'FEEDBACK_ARCHIVE_CONFLICT';
        throw error;
    }
    fs.renameSync(file, target);
    return target;
}

// ── Framework target + export ─────────────────────────────────────────────

// The framework inbox lives at <framework>/feedback/inbox/ — a top-level
// directory, not under docs/.
//
// It is deliberately OUTSIDE the content layers that scripts/count.js
// inventories. When the inbox sat under docs/, every feedback record a host
// exported changed the `docs` count, so `npm run health` failed with
// "MANIFEST docs: N != N+1 on disk" and the fix was to re-run `npm run manifest`.
// Routine incoming mail must not be able to invalidate the repository's own
// inventory, so the inbox is a sibling of the layers, not a member of one.
function inboxOf(frameworkRoot) {
    return path.join(frameworkRoot, 'feedback', 'inbox');
}

/** The archive: terminal records, kept beside the inbox, still under version control. */
function archiveOf(frameworkRoot) {
    return path.join(frameworkRoot, 'feedback', ARCHIVE_DIRNAME);
}

function resolveFrameworkTarget(cwd) {
    const resolved = paths.resolveFrameworkRoot(cwd || process.cwd());
    if (!resolved) return null;
    return { frameworkRoot: resolved.root, inboxDir: inboxOf(resolved.root), via: resolved.via };
}

// Identity for the export's "same id, same content" rule. Key order in a JSON
// object carries no meaning, so it must not decide whether a routine export
// hands a human a conflict: comparing raw JSON.stringify output reports every
// record an editor or formatter re-serialised as different content, and the
// reviewer is asked to resolve a difference that does not exist.
function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === 'object') {
        const out = {};
        for (const key of Object.keys(value).sort()) out[key] = canonical(value[key]);
        return out;
    }
    return value;
}
// Copies records into the inbox, idempotently by id. An inbox file with the
// same id and identical content is skipped; different content is reported as
// a conflict and never overwritten (human review resolves it).
//
// `archiveDir` is what makes this safe to run repeatedly. A host keeps its own
// copy of a record and re-exports on every routine report, so a record the
// reviewer has already closed would otherwise be re-created in the queue as
// `open` — the local copy never learns it was resolved. An id already in the
// archive is reported as `closed` and left alone.
function exportEntries(storeRoot, inboxDir, archiveDir) {
    const listed = listEntries(storeRoot);
    const result = {
        exported: [],
        skipped: [],
        closed: [],
        conflicts: [],
        corrupt: listed.corrupt,
    };
    fs.mkdirSync(inboxDir, { recursive: true });
    const archived = new Set();
    if (archiveDir && fs.existsSync(archiveDir)) {
        for (const name of fs.readdirSync(archiveDir)) {
            if (name.endsWith('.json')) archived.add(name);
        }
    }
    for (const entry of listed.entries) {
        if (archived.has(entry.id + '.json')) {
            result.closed.push(entry.id);
            continue;
        }
        const target = path.join(inboxDir, entry.id + '.json');
        if (fs.existsSync(target)) {
            let existing = null;
            try {
                existing = JSON.parse(fs.readFileSync(target, 'utf8'));
            } catch (err) {
                existing = null;
            }
            if (
                existing &&
                JSON.stringify(canonical(existing)) === JSON.stringify(canonical(entry))
            ) {
                result.skipped.push(entry.id);
            } else {
                result.conflicts.push(entry.id);
            }
            continue;
        }
        fs.writeFileSync(target, JSON.stringify(entry, null, 2) + '\n', 'utf8');
        result.exported.push(entry.id);
    }
    return result;
}

module.exports = {
    SCHEMA_VERSION,
    TYPES,
    TYPE_DIRS,
    TYPE_PREFIX,
    SEVERITIES,
    STATUSES,
    TERMINAL_STATUSES,
    FIELDS,
    ID_RE,
    ARCHIVE_DIRNAME,
    pad,
    today,
    resolveStoreRoot,
    projectRootOf,
    validateEntry,
    ensureStore,
    nextId,
    createEntry,
    listEntries,
    listInbox,
    duplicateKey,
    findSimilar,
    inferFilesFromNote,
    findEntry,
    resolveEntry,
    inboxOf,
    archiveOf,
    resolveFrameworkTarget,
    exportEntries,
};
