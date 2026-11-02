// scripts/report-gap.js — record skill/rule gaps discovered during real tasks.
// Gaps are collected in docs/gaps.md so the framework can be improved where
// it actually falls short.
//
// Usage:
//   node scripts/report-gap.js                          interactive prompt (readline)
//   node scripts/report-gap.js --add "<task>" "<missing>" ["<context>"] ["<expected>"]
//   node scripts/report-gap.js --list
//   node scripts/report-gap.js --resolve <id>          marks the entry resolved
//
// Record format in docs/gaps.md:
//   ## GAP-<YYYYMMDD>-<n> — <task>            (id: GAP-...)
//   - **Missing**: ...
//   - **Context**: ...
//   - **Expected**: ...
//   - **Status**: open | resolved

const fs = require('fs');
const path = require('path');
const readline = require('readline/promises');
const feedback = require('./feedback-store');

const ROOT = path.resolve(__dirname, '..');
const GAPS_FILE = process.env.FAIF_GAPS_FILE
    ? path.resolve(process.env.FAIF_GAPS_FILE)
    : path.join(ROOT, 'docs', 'gaps.md');

// Mode detection: this script exists in two installations.
//   - framework repo  → ROOT/package.json is frontend-ai-framework and the
//     canonical log docs/gaps.md is the target (legacy behavior, unchanged).
//   - installed host  → the copy under <adapter>/runtime/scripts/ has no
//     framework package.json next to it; records go to the local, structured
//     feedback store (.faif/feedback/<type>/) for later export to FAIF.
function hostMode() {
    if (process.env.FAIF_FEEDBACK_DIR) return true;
    if (process.env.FAIF_GAPS_FILE) return false;
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
        return pkg.name !== 'frontend-ai-framework';
    } catch (err) {
        return true;
    }
}

// ── Helpers ───────────────────────────────────────────────────────────────

function pad(n, width) {
    return String(n).padStart(width, '0');
}

function today() {
    const d = new Date();
    const mm = pad(d.getMonth() + 1, 2);
    const dd = pad(d.getDate(), 2);
    return d.getFullYear() + mm + dd;
}

function loadLines() {
    if (!fs.existsSync(GAPS_FILE)) return [];
    return fs.readFileSync(GAPS_FILE, 'utf8').split(/\r?\n/);
}

function nextId(date) {
    const prefix = 'GAP-' + date + '-';
    const lines = loadLines();
    let max = 0;
    for (const line of lines) {
        const m = line.match(new RegExp('## ' + prefix + '(\\d+)'));
        if (m) max = Math.max(max, Number(m[1]));
    }
    return prefix + pad(max + 1, 3);
}

function appendEntry(entry) {
    let text = '';
    if (fs.existsSync(GAPS_FILE)) text = fs.readFileSync(GAPS_FILE, 'utf8').trimEnd();
    const block =
        '\n\n## ' +
        entry.id +
        ' — ' +
        entry.task +
        '\n' +
        '\n- **Missing**: ' +
        entry.missing +
        '\n' +
        '- **Context**: ' +
        (entry.context || '_not provided_') +
        '\n' +
        '- **Expected**: ' +
        (entry.expected || '_not provided_') +
        '\n' +
        '- **Status**: open\n' +
        '- **Reported**: ' +
        entry.date +
        '\n';
    fs.writeFileSync(GAPS_FILE, text + block, 'utf8');
    return entry.id;
}

function listGaps() {
    const lines = loadLines();
    const entries = [];
    let current = null;
    for (const raw of lines) {
        const line = raw.trim();
        const head = line.match(/^##\s*(GAP-[\d-]+\d+)\s*—\s*(.+)$/);
        if (head) {
            current = {
                id: head[1],
                task: head[2],
                missing: '',
                context: '',
                expected: '',
                status: '?',
                date: '?',
            };
            entries.push(current);
        } else if (current) {
            const m = line.match(/^-\s*\*\*(\w+)\*\*:\s*(.+)$/);
            if (m) {
                const key = m[1].toLowerCase();
                if (key in current) current[key] = m[2];
            }
        }
    }
    return entries;
}

function resolveGap(id) {
    const file = GAPS_FILE;
    if (!fs.existsSync(file)) return false;
    const text = fs.readFileSync(file, 'utf8');
    const marker = '## ' + id + ' —';
    const idx = text.indexOf(marker);
    if (idx === -1) return false;
    // The status search must stop at this entry's own end. Searching to EOF meant
    // re-resolving an already-resolved entry found the NEXT entry's "open" status
    // and silently closed that one instead — reported success, wrong record.
    const next = text.indexOf('\n## ', idx + marker.length);
    const section = text.slice(idx, next === -1 ? text.length : next + 1);
    // Entries write "- **Status**: open" (markdown bold), may also be
    // plain "Status: open" if hand-edited. Support both.
    const variants = [
        { find: 'Status**: open', replace: 'Status**: resolved' },
        { find: 'Status: open', replace: 'Status: resolved' },
    ];
    for (const v of variants) {
        const si = section.indexOf(v.find);
        if (si !== -1) {
            const at = idx + si;
            const updated = text.slice(0, at) + v.replace + text.slice(at + v.find.length);
            fs.writeFileSync(file, updated, 'utf8');
            return true;
        }
    }
    return false;
}

// ── Modes ─────────────────────────────────────────────────────────────────

async function interactive() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
        const task = (await rl.question('Task that exposed the gap (one line): ')).trim();
        if (!task) {
            console.error('No task given — nothing recorded.');
            return 1;
        }
        const missing = (await rl.question('Skill/rule that was missing or insufficient: ')).trim();
        const context = (await rl.question('Project context (optional): ')).trim();
        const expected = (
            await rl.question('What you expected the framework to do (optional): ')
        ).trim();
        const id = appendEntry({
            id: nextId(today()),
            date: today(),
            task: task,
            missing: missing || '_not provided_',
            context: context,
            expected: expected,
        });
        console.log('Recorded ' + id + ' -> ' + path.relative(ROOT, GAPS_FILE));
        return 0;
    } finally {
        rl.close();
    }
}

function addNonInteractive(args) {
    const task = args[0];
    const missing = args[1];
    const context = args[2] || '';
    const expected = args[3] || '';
    if (!task || !missing) {
        console.error(
            'Usage: node scripts/report-gap.js --add "<task>" "<missing>" ["<context>"] ["<expected>"]',
        );
        return 1;
    }
    const id = appendEntry({
        id: nextId(today()),
        date: today(),
        task: task,
        missing: missing,
        context: context,
        expected: expected,
    });
    console.log('Recorded ' + id);
    return 0;
}

// ── Host mode (installed projects) ────────────────────────────────────────
// Records land in <project>/.faif/feedback/<type>/ as structured JSON with
// the full feedback schema; `feedback-command.js export` ships them to the
// framework inbox later. Same flags as the framework log for muscle memory:
//   --add "<task>" "<missing>" ["<context>"] ["<expected>"]
//     [--type=gap|lesson|incident] [--component=..] [--severity=..]
//     [--impact=..] [--source=..]

function hostStore() {
    return feedback.resolveStoreRoot(process.cwd());
}

function hostParseArgs(args) {
    const flags = {};
    const positional = [];
    for (const arg of args) {
        const m = arg.match(/^--(type|component|severity|impact|source)=(.*)$/);
        if (m) flags[m[1]] = m[2];
        else positional.push(arg);
    }
    return { flags: flags, positional: positional };
}

function hostAdd(args) {
    const parsed = hostParseArgs(args);
    const task = parsed.positional[0];
    const missing = parsed.positional[1];
    const context = parsed.positional[2] || '';
    const expected = parsed.positional[3] || '';
    if (!task || !missing) {
        console.error(
            'Usage: report-gap --add "<task>" "<missing>" ["<context>"] ["<expected>"] [--type=gap|lesson|incident] [--component=..] [--severity=..]',
        );
        return 1;
    }
    const storeRoot = hostStore();
    if (!storeRoot) {
        console.error(
            'No .faif store found — install FAIF into this project first (npm run install:agent).',
        );
        return 1;
    }
    const type =
        parsed.flags.type && feedback.TYPES.includes(parsed.flags.type) ? parsed.flags.type : 'gap';
    let created;
    try {
        created = feedback.createEntry(storeRoot, type, {
            source: parsed.flags.source || 'report-gap',
            component: parsed.flags.component || 'general',
            severity: parsed.flags.severity || 'medium',
            problem: task,
            evidence: missing + (context ? ' — ' + context : ''),
            impact: parsed.flags.impact || '_not provided_',
            proposedResolution: expected || '_not provided_',
        });
    } catch (err) {
        console.error(err.message);
        return 1;
    }
    console.log(
        'Recorded ' +
            created.entry.id +
            ' -> ' +
            path.relative(process.cwd(), created.file).split(path.sep).join('/'),
    );
    // Say it here, where it is cheap: the alternative is discovering at review time
    // that the same finding was already reported and closed.
    const similar = created.similar || { exact: [], related: [] };
    for (const hit of similar.exact) {
        console.log(
            'WARNING: already recorded as ' +
                hit.id +
                ' [' +
                hit.status +
                '] — this is very likely a duplicate.',
        );
        if (hit.resolvedBy && hit.resolvedBy.files) {
            console.log('  closed by: ' + hit.resolvedBy.files.join(', '));
        }
    }
    for (const hit of similar.related) {
        console.log(
            'NOTE: possibly related to ' + hit.id + ' [' + hit.status + ']: ' + hit.problem,
        );
    }
    console.log(
        'Export to the framework when ready: node ' +
            relativeScript('feedback-command.js') +
            ' export',
    );
    return 0;
}

function relativeScript(name) {
    const rel = path.relative(process.cwd(), path.join(__dirname, name));
    return (rel || name).split(path.sep).join('/');
}

function hostList() {
    const storeRoot = hostStore();
    if (!storeRoot || !fs.existsSync(storeRoot)) {
        console.log('No feedback records yet.');
        return 0;
    }
    const listed = feedback.listEntries(storeRoot);
    if (listed.entries.length === 0) console.log('No feedback records yet.');
    for (const e of listed.entries) {
        console.log('[' + e.status + '] ' + e.id + ' (' + e.type + ') ' + e.problem);
    }
    for (const c of listed.corrupt) {
        console.log('WARNING: corrupt record skipped: ' + c.file + ' (' + c.error + ')');
    }
    return 0;
}

function hostResolve(id) {
    const storeRoot = hostStore();
    if (!storeRoot || !feedback.resolveEntry(storeRoot, id)) {
        console.error('No open record found with id ' + id + '.');
        return 1;
    }
    console.log('Marked ' + id + ' resolved.');
    return 0;
}

async function hostInteractive() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
        const task = (await rl.question('Task that exposed the gap (one line): ')).trim();
        if (!task) {
            console.error('No task given — nothing recorded.');
            return 1;
        }
        const missing = (await rl.question('Skill/rule that was missing or insufficient: ')).trim();
        const context = (await rl.question('Project context (optional): ')).trim();
        const expected = (
            await rl.question('What you expected the framework to do (optional): ')
        ).trim();
        return hostAdd([task, missing || '_not provided_', context, expected]);
    } finally {
        rl.close();
    }
}

// ── Entry point ─────────────────────────────────────────────────────────────

async function main() {
    const args = process.argv.slice(2);
    if (hostMode()) {
        if (args[0] === '--add') return hostAdd(args.slice(1));
        if (args[0] === '--list') return hostList();
        if (args[0] === '--resolve') {
            const id = args[1];
            if (!id) {
                console.error('Usage: report-gap --resolve <id>');
                return 1;
            }
            return hostResolve(id);
        }
        return hostInteractive();
    }
    if (args[0] === '--add') return addNonInteractive(args.slice(1));
    if (args[0] === '--list') {
        const entries = listGaps();
        if (entries.length === 0) {
            console.log('No gaps recorded yet.');
            return 0;
        }
        for (const e of entries) {
            console.log(
                '[' + e.status + '] ' + e.id + ' — ' + e.task + ' (missing: ' + e.missing + ')',
            );
        }
        return 0;
    }
    if (args[0] === '--resolve') {
        const id = args[1];
        if (!id) {
            console.error('Usage: node scripts/report-gap.js --resolve <id>');
            return 1;
        }
        if (!resolveGap(id)) {
            console.error('No open gap found with id ' + id + '.');
            return 1;
        }
        console.log('Marked ' + id + ' resolved.');
        return 0;
    }
    return interactive();
}

module.exports = {
    appendEntry: appendEntry,
    listGaps: listGaps,
    resolveGap: resolveGap,
    nextId: nextId,
    today: today,
};

if (require.main === module) {
    main()
        .then(function (code) {
            process.exit(code);
        })
        .catch(function (err) {
            console.error(err);
            process.exit(1);
        });
}
