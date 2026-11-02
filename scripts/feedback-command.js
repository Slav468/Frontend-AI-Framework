// scripts/feedback-command.js — CLI for the Host → Framework feedback loop.
//
// Usage:
//   node scripts/feedback-command.js list [--type=gap|lesson|incident]
//   node scripts/feedback-command.js export
//
// Installed hosts reach it through `faif feedback <cmd>` (faif-cli route) or
// `node <adapter>/runtime/scripts/feedback-command.js <cmd>`; the framework
// repo itself runs it directly.
//
// `export` copies local records into the framework inbox
// (feedback/inbox/) idempotently by id:
//   - target configured  → EXPORTED n, SKIPPED n (already there), CONFLICTS n
//   - no target          → DEFERRED; records stay local, exit 0 (retry later)
//   - no store / empty   → NO_FEEDBACK, exit 0
// Exit 1 is reserved for invalid usage. No data is ever removed from the
// host, and nothing in the framework changes beyond adding inbox files —
// the pipeline stays human-in-the-loop.

const fs = require('fs');
const path = require('path');
const store = require('./feedback-store');

function parseTypeFlag(args) {
    for (const arg of args) {
        const m = arg.match(/^--type=(.+)$/);
        if (m) {
            if (!store.TYPES.includes(m[1])) {
                console.error(
                    'unknown --type: ' + m[1] + ' (expected ' + store.TYPES.join('|') + ')',
                );
                return { error: 1 };
            }
            return { type: m[1] };
        }
    }
    return {};
}

function cmdList(args) {
    const parsed = parseTypeFlag(args);
    if (parsed.error) return parsed.error;
    const storeRoot = store.resolveStoreRoot(process.cwd());
    if (!storeRoot || !fs.existsSync(storeRoot)) {
        console.log(
            'No feedback store found — install FAIF into this project first (npm run install:agent).',
        );
        return 0;
    }
    const listed = store.listEntries(storeRoot);
    const entries = parsed.type
        ? listed.entries.filter((e) => e.type === parsed.type)
        : listed.entries;
    if (entries.length === 0) {
        console.log('No feedback records yet in ' + storeRoot);
    }
    for (const e of entries) {
        console.log('[' + e.status + '] ' + e.id + ' (' + e.type + ') ' + e.problem);
    }
    for (const c of listed.corrupt) {
        console.log('WARNING: corrupt record skipped: ' + c.file + ' (' + c.error + ')');
    }
    return 0;
}

function cmdExport() {
    const storeRoot = store.resolveStoreRoot(process.cwd());
    if (!storeRoot || !fs.existsSync(storeRoot)) {
        console.log('export: NO_FEEDBACK — no local feedback store found (nothing to export).');
        return 0;
    }
    const listed = store.listEntries(storeRoot);
    if (listed.entries.length === 0) {
        console.log('export: NO_FEEDBACK — no records in ' + storeRoot);
        return 0;
    }
    const target = store.resolveFrameworkTarget(process.cwd(), storeRoot);
    if (!target) {
        console.log('export: DEFERRED — framework target not configured.');
        console.log('  records stay local: ' + storeRoot);
        console.log(
            '  configure FAIF_HOME=<framework-root>, or reinstall so install-agent writes .faif/config/feedback.json, then rerun export.',
        );
        return 0;
    }
    const result = store.exportEntries(
        storeRoot,
        target.inboxDir,
        store.archiveOf(target.frameworkRoot),
    );
    for (const c of result.corrupt) {
        console.log('WARNING: corrupt record skipped: ' + c.file + ' (' + c.error + ')');
    }
    for (const id of result.conflicts) {
        console.log(
            'WARNING: ' +
                id +
                ' already in inbox with different content — not overwritten (human review resolves it)',
        );
    }
    const parts = [
        'exported ' + result.exported.length,
        'skipped ' + result.skipped.length + ' (already in inbox)',
        'conflicts ' + result.conflicts.length,
    ];
    // A record the reviewer already closed must not reappear as open work on the
    // next routine export, so the count is reported rather than passed over in
    // silence: the host's local copy stays `open` and will offer it again.
    if (result.closed.length > 0) parts.push('already closed upstream ' + result.closed.length);
    if (result.corrupt.length > 0) parts.push('corrupt ' + result.corrupt.length);
    console.log('export: ' + parts.join(', '));
    console.log('  inbox: ' + target.inboxDir);
    return 0;
}

// Where a record lives, and how to read it. `--inbox` addresses the framework's
// own inbox (the review queue); without it, the host's local store.
//
// The inbox has an archive beside it. Review happens in the inbox, but the search
// for "has this been reported before" must also see closed records — otherwise a
// fixed finding returns as a new gap the moment the archive is introduced. The
// archive is therefore always read alongside, never instead of, the queue.
function resolveLocation(args) {
    const inbox = args.includes('--inbox');
    if (inbox) {
        const target = store.resolveFrameworkTarget(process.cwd());
        if (!target) {
            return {
                error: 1,
                message:
                    'Framework root is not resolvable (FAIF_ROOT / FAIF_HOME / the project locator).',
            };
        }
        return {
            inbox: true,
            dir: target.inboxDir,
            root: target.frameworkRoot,
            archiveDir: store.archiveOf(target.frameworkRoot),
        };
    }
    const storeRoot = store.resolveStoreRoot(process.cwd());
    if (!storeRoot || !fs.existsSync(storeRoot)) {
        return {
            error: 0,
            message:
                'No feedback store found — install FAIF into this project first (npm run install:agent).',
        };
    }
    return { inbox: false, dir: storeRoot, root: storeRoot };
}

function readLocation(loc) {
    return loc.inbox ? store.listInbox(loc.dir) : store.listEntries(loc.dir);
}

function printEntry(e) {
    console.log(
        '[' +
            e.status +
            '] ' +
            e.id +
            ' (' +
            e.type +
            ', ' +
            e.severity +
            ') ' +
            (e.component || '-') +
            ': ' +
            e.problem,
    );
}

// `triage` — the review queue, ordered so the decision does not depend on which
// file the OS listed first: critical before high, then oldest first within a
// severity. A reviewer working top-down must meet the worst first.
const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'];
function cmdTriage(args) {
    const loc = resolveLocation(args);
    if (loc.message) {
        console.log(loc.message);
        return loc.error;
    }
    const parsed = parseTypeFlag(args);
    if (parsed.error) return parsed.error;
    const listed = readLocation(loc);
    const entries = (
        parsed.type ? listed.entries.filter((e) => e.type === parsed.type) : listed.entries
    ).filter((e) => e.status === 'open');
    entries.sort(function (a, b) {
        const sa = SEVERITY_ORDER.indexOf(a.severity);
        const sb = SEVERITY_ORDER.indexOf(b.severity);
        if (sa !== sb) return (sa < 0 ? 99 : sa) - (sb < 0 ? 99 : sb);
        if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
        return a.id < b.id ? -1 : 1;
    });
    console.log('review queue: ' + loc.dir);
    console.log(
        'open: ' +
            entries.length +
            ', terminal: ' +
            listed.entries.filter((e) => e.status !== 'open').length,
    );
    for (const e of entries) {
        printEntry(e);
        // Tell the reviewer immediately when the same finding is already on record.
        // Without this the same gap is re-reported and closed a second time by hand —
        // the repository's own inbox carries three such duplicate pairs.
        const similar = store.findSimilar([loc.dir, loc.archiveDir].filter(Boolean), e);
        for (const hit of similar.exact) {
            console.log(
                '    already recorded as ' +
                    hit.id +
                    ' [' +
                    hit.status +
                    ']' +
                    (hit.resolvedBy && hit.resolvedBy.files
                        ? ' fixed in ' + hit.resolvedBy.files.join(', ')
                        : ''),
            );
        }
        for (const hit of similar.related) {
            console.log('    possibly related: ' + hit.id + ' [' + hit.status + '] ' + hit.problem);
        }
    }
    for (const c of listed.corrupt) {
        console.log('WARNING: unreadable record: ' + c.file + ' (' + c.error + ')');
    }
    return 0;
}

function cmdResolve(args) {
    const positional = args.filter((a) => a.startsWith('--') === false);
    const id = positional[0];
    if (!id) {
        console.error(
            'Usage: feedback resolve <id> [--inbox] [--status=resolved|rejected|duplicate|deferred] [--note="..."] [--file=<path>] [--duplicate-of=<id>]',
        );
        return 1;
    }
    const loc = resolveLocation(args);
    if (loc.message) {
        console.log(loc.message);
        return loc.error;
    }
    let status = 'resolved';
    let note = '';
    const files = [];
    let duplicateOf = '';
    for (const arg of args) {
        const s = arg.match(/^--status=(.+)$/);
        if (s) status = s[1];
        const n = arg.match(/^--note=(.*)$/);
        if (n) note = n[1].replace(/^"|"$/g, '');
        const f = arg.match(/^--file=(.*)$/);
        if (f) files.push(f[1].replace(/^"|"$/g, ''));
        const d = arg.match(/^--duplicate-of=(.+)$/);
        if (d) duplicateOf = d[1];
    }
    // A duplicate without its original is an untraceable decision, the same defect
    // the note rule already prevents for rejections.
    if (status === 'duplicate' && duplicateOf === '') {
        console.error(
            '--duplicate-of=<id> is required with --status=duplicate: a duplicate must point at the record it repeats.',
        );
        return 1;
    }
    try {
        if (
            store.resolveEntry(loc.dir, id, {
                status: status,
                note: note,
                files: files,
                duplicateOf: duplicateOf,
                // Closing an inbox record hands it to the archive: the live queue shrinks
                // to what still needs a decision, and the record itself is kept.
                archive: Boolean(loc.archiveDir),
                archiveDir: loc.archiveDir,
            }) === false
        ) {
            console.error('No record found: ' + id + ' in ' + loc.dir);
            return 1;
        }
    } catch (err) {
        console.error(err.message);
        return 1;
    }
    console.log(id + ' -> ' + status + (note === '' ? '' : ' (' + note + ')'));
    if (loc.archiveDir) console.log('  archived: ' + path.join(loc.archiveDir, id + '.json'));
    return 0;
}

function main() {
    const args = process.argv.slice(2);
    const command = args[0];
    if (command === 'list') return cmdList(args.slice(1));
    if (command === 'triage') return cmdTriage(args.slice(1));
    if (command === 'resolve') return cmdResolve(args.slice(1));
    if (command === 'export') return cmdExport();
    console.error(
        'Usage: node scripts/feedback-command.js <list|triage|resolve|export> [--inbox] [--type=…] [--status=…] [--note=…]',
    );
    return 1;
}

module.exports = { main: main };

if (require.main === module) {
    process.exit(main());
}
