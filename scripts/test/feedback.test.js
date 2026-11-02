// scripts/test/feedback.test.js — Host → Framework feedback loop (A9).
//
// Covers: create, full record structure, unique sequential ids, no duplicate
// ids on rerun, local storage, export, framework unavailable (DEFERRED, no
// data loss), idempotent re-export, corrupt records, missing store directory,
// and the real E2E loop: install → report-gap → .faif/feedback → export →
// framework inbox → verify → re-export stays idempotent.
//
// All runs use temp stores / a temp framework fixture (FAIF_FEEDBACK_DIR,
// FAIF_HOME) so the real repo inbox is never touched by tests.
//
// Run: node --test scripts/test/feedback.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const node = process.execPath;
const REPORT = path.join(SCRIPTS, 'report-gap.js');
const COMMAND = path.join(SCRIPTS, 'feedback-command.js');
const INSTALL = path.join(SCRIPTS, 'install-agent.js');
const store = require(path.join(SCRIPTS, 'feedback-store.js'));

function tmpDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// Children never inherit ambient FAIF_* overrides from the outer runner.
function envFor(overrides) {
    const env = { ...process.env };
    delete env.FAIF_FEEDBACK_DIR;
    delete env.FAIF_HOME;
    delete env.FAIF_GAPS_FILE;
    return { ...env, ...(overrides || {}) };
}

// Default child cwd. Framework resolution walks env -> project config ->
// "a FAIF checkout next to the project" (agent-paths.discoverFrameworkNear),
// which scans the PARENT directory. Running children with cwd=ROOT therefore
// made the suite depend on the developer's disk: a stale sibling checkout
// (e.g. an older benchmark fixture left in the parent folder) was discovered
// as "the framework", so GAP ids continued from that inbox and the
// "framework unavailable" case silently exported instead of deferring.
//
// A dedicated temp dir whose parent we control removes that ambient input:
// discovery finds nothing, and the two cases that care about the framework
// (export/id-collision) pass FAIF_HOME explicitly anyway.
const ISOLATED = path.join(tmpDir('faif-fb-cwd-'), 'project');
fs.mkdirSync(ISOLATED, { recursive: true });

function run(script, args, opts) {
    opts = opts || {};
    return spawnSync(node, [script, ...args], {
        cwd: opts.cwd || ISOLATED,
        encoding: 'utf8',
        env: envFor(opts.env),
    });
}

function today() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
}

function freshStore() {
    return path.join(tmpDir('faif-fb-store-'), 'feedback');
}

function addGap(storeRoot, label) {
    return run(
        REPORT,
        ['--add', label || 'task under test', 'missing piece', 'some context', 'expected fix'],
        {
            env: { FAIF_FEEDBACK_DIR: storeRoot },
        },
    );
}

test('feedback: creates a GAP record in the local store', () => {
    const storeRoot = freshStore();
    const r = addGap(storeRoot, 'install drops report-gap');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Recorded GAP-\d{8}-\d{3}/);
    assert.equal(fs.existsSync(path.join(storeRoot, 'gaps', `GAP-${today()}-001.json`)), true);
});

test('feedback: GAP record carries the full required structure', () => {
    const storeRoot = freshStore();
    addGap(storeRoot, 'structural check');
    const file = path.join(storeRoot, 'gaps', `GAP-${today()}-001.json`);
    const entry = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const field of store.FIELDS) {
        assert.equal(typeof entry[field], 'string', `field ${field} must be a string`);
        assert.notEqual(entry[field].trim(), '', `field ${field} must be non-empty`);
    }
    assert.equal(entry.schemaVersion, store.SCHEMA_VERSION);
    assert.match(entry.id, store.ID_RE);
    assert.equal(entry.type, 'gap');
    assert.equal(entry.status, 'open');
    assert.ok(store.SEVERITIES.includes(entry.severity));
    assert.ok(!Number.isNaN(Date.parse(entry.createdAt)));
    assert.equal(store.validateEntry(entry).length, 0);
});

test('feedback: ids are unique, sequential and type-prefixed', () => {
    const storeRoot = freshStore();
    addGap(storeRoot, 'first gap');
    addGap(storeRoot, 'second gap');
    addGap(storeRoot, 'third gap');
    const lesson = run(REPORT, ['--add', 'a lesson', 'a lesson detail', '', '', '--type=lesson'], {
        env: { FAIF_FEEDBACK_DIR: storeRoot },
    });
    assert.equal(lesson.status, 0, lesson.stderr);
    const files = [
        ...fs.readdirSync(path.join(storeRoot, 'gaps')),
        ...fs.readdirSync(path.join(storeRoot, 'lessons')),
    ];
    assert.deepEqual(
        files.sort(),
        [
            `GAP-${today()}-001.json`,
            `GAP-${today()}-002.json`,
            `GAP-${today()}-003.json`,
            `LES-${today()}-001.json`,
        ].sort(),
    );
    assert.equal(new Set(files).size, files.length, 'ids must never repeat');
});

test('feedback: rerunning create never reuses an id', () => {
    const storeRoot = freshStore();
    addGap(storeRoot, 'rerun one');
    addGap(storeRoot, 'rerun two');
    const { entries } = store.listEntries(storeRoot);
    const ids = entries.map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(ids.length, 2);
});

test('feedback: records are stored locally under the project store only', () => {
    const storeRoot = freshStore();
    const r = addGap(storeRoot, 'local only');
    assert.equal(r.status, 0, r.stderr);
    const rel = path.relative(storeRoot, path.join(storeRoot, 'gaps', `GAP-${today()}-001.json`));
    assert.equal(rel.startsWith('..'), false, 'record must live inside the store');
    // the framework repo inbox must be untouched by local creation
    assert.equal(r.stdout.includes(path.join(ROOT, 'feedback')), false);
});

test('feedback: export delivers records to the framework inbox', () => {
    const storeRoot = freshStore();
    addGap(storeRoot, 'export me');
    const fw = tmpDir('faif-fb-fw-');
    const r = run(COMMAND, ['export'], { env: { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /export: exported 1/);
    const inboxFile = path.join(fw, 'feedback', 'inbox', `GAP-${today()}-001.json`);
    assert.equal(fs.existsSync(inboxFile), true);
    const source = JSON.parse(
        fs.readFileSync(path.join(storeRoot, 'gaps', `GAP-${today()}-001.json`), 'utf8'),
    );
    const delivered = JSON.parse(fs.readFileSync(inboxFile, 'utf8'));
    assert.deepEqual(delivered, source);
});

test('feedback: export defers without data loss when framework is unavailable', () => {
    const storeRoot = freshStore();
    addGap(storeRoot, 'deferred export');
    const r = run(COMMAND, ['export'], { env: { FAIF_FEEDBACK_DIR: storeRoot } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /DEFERRED/);
    assert.match(r.stdout, /records stay local/);
    assert.equal(
        fs.existsSync(path.join(storeRoot, 'gaps', `GAP-${today()}-001.json`)),
        true,
        'local record must survive',
    );
});

test('feedback: repeated export is idempotent', () => {
    const storeRoot = freshStore();
    addGap(storeRoot, 'idempotent');
    const fw = tmpDir('faif-fb-fw-');
    const env = { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw };
    const first = run(COMMAND, ['export'], { env });
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, /exported 1/);
    const second = run(COMMAND, ['export'], { env });
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /exported 0/);
    assert.match(second.stdout, /skipped 1/);
    const inbox = path.join(fw, 'feedback', 'inbox');
    assert.equal(fs.readdirSync(inbox).length, 1, 'inbox must not accumulate duplicates');
});

// --- Export promises idempotency by CONTENT: an inbox file with the same id and
// --- identical content is skipped, and only different content is a conflict for
// --- a human. Key order in a JSON object carries no meaning, so a record that
// --- any editor or formatter re-serialised is still the same record — reporting
// --- it as a conflict puts a routine export in front of a reviewer for nothing.
test('feedback: a re-serialised inbox record is still the same record', () => {
    const storeRoot = freshStore();
    addGap(storeRoot, 'key order must not decide identity');
    const fw = tmpDir('faif-fb-fw-order-');
    const env = { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw };
    const first = run(COMMAND, ['export'], { env });
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, /exported 1/);

    const inbox = path.join(fw, 'feedback', 'inbox');
    const file = path.join(inbox, `GAP-${today()}-001.json`);
    const entry = JSON.parse(fs.readFileSync(file, 'utf8'));
    const reordered = {};
    for (const key of Object.keys(entry).reverse()) reordered[key] = entry[key];
    fs.writeFileSync(file, JSON.stringify(reordered, null, 2) + '\n', 'utf8');

    const second = run(COMMAND, ['export'], { env });
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /exported 0/, second.stdout);
    assert.match(second.stdout, /skipped 1/, second.stdout);
    assert.doesNotMatch(second.stdout, /conflicts 1/, second.stdout);
    assert.equal(fs.readdirSync(inbox).length, 1, 'inbox must not accumulate duplicates');
});

// --- The other half of the same rule: content that really differs is still a
// --- conflict, and the inbox copy is never overwritten. Normalising key order
// --- must not soften this into a silent skip.
test('feedback: a genuinely changed inbox record stays a conflict', () => {
    const storeRoot = freshStore();
    addGap(storeRoot, 'conflicting edit');
    const fw = tmpDir('faif-fb-fw-conflict-');
    const env = { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw };
    const first = run(COMMAND, ['export'], { env });
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, /exported 1/);

    const inbox = path.join(fw, 'feedback', 'inbox');
    const file = path.join(inbox, `GAP-${today()}-001.json`);
    const entry = JSON.parse(fs.readFileSync(file, 'utf8'));
    entry.problem = 'a reviewer edited this record';
    fs.writeFileSync(file, JSON.stringify(entry, null, 2) + '\n', 'utf8');

    const second = run(COMMAND, ['export'], { env });
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /conflicts 1/, second.stdout);
    assert.match(second.stdout, /skipped 0/, second.stdout);
    const kept = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(
        kept.problem,
        'a reviewer edited this record',
        'the inbox copy must never be overwritten',
    );
});

test('feedback: corrupt records are reported and skipped, valid ones still export', () => {
    const storeRoot = freshStore();
    addGap(storeRoot, 'valid record');
    fs.mkdirSync(path.join(storeRoot, 'gaps'), { recursive: true });
    fs.writeFileSync(path.join(storeRoot, 'gaps', 'GARBAGE.json'), '{ this is not json', 'utf8');
    const fw = tmpDir('faif-fb-fw-');
    const r = run(COMMAND, ['export'], { env: { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /corrupt record skipped/);
    assert.match(r.stdout, /corrupt 1/);
    assert.match(r.stdout, /exported 1/);
    const inbox = path.join(fw, 'feedback', 'inbox');
    assert.deepEqual(fs.readdirSync(inbox), [`GAP-${today()}-001.json`]);
});

test('feedback: missing store directory is handled without crashing', () => {
    const missing = path.join(tmpDir('faif-fb-none-'), 'does-not-exist');
    const list = run(COMMAND, ['list'], { env: { FAIF_FEEDBACK_DIR: missing } });
    assert.equal(list.status, 0, list.stderr);
    assert.match(list.stdout, /No feedback store found/);
    const exp = run(COMMAND, ['export'], { env: { FAIF_FEEDBACK_DIR: missing } });
    assert.equal(exp.status, 0, exp.stderr);
    assert.match(exp.stdout, /NO_FEEDBACK/);
    assert.equal(fs.existsSync(missing), false, 'no store may be created by a read-only command');
});

test('feedback: ids never collide with records already in the framework inbox', () => {
    const storeRoot = freshStore();
    const fw = tmpDir('faif-fb-fw-');
    const inbox = path.join(fw, 'feedback', 'inbox');
    fs.mkdirSync(inbox, { recursive: true });
    // Another host already reported GAP-<today>-001 into the shared inbox.
    fs.writeFileSync(
        path.join(inbox, `GAP-${today()}-001.json`),
        JSON.stringify({ id: `GAP-${today()}-001`, type: 'gap' }, null, 2) + '\n',
        'utf8',
    );
    // The host resolves the framework from cwd (framework-location.json in a real
    // host; the FAIF_HOME fixture here), so numbering sees the shared inbox.
    const r = run(
        REPORT,
        ['--add', 'second host report', 'missing piece', 'some context', 'expected fix'],
        {
            env: { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw },
        },
    );
    assert.equal(r.status, 0, r.stderr);
    // The local store must continue numbering instead of reissuing the id.
    assert.match(r.stdout, new RegExp(`Recorded GAP-${today()}-002`));
    const exported = run(COMMAND, ['export'], {
        env: { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw },
    });
    assert.equal(exported.status, 0, exported.stderr);
    assert.match(exported.stdout, /exported 1/);
    assert.match(exported.stdout, /conflicts 0/);
});

test('feedback E2E: install → report-gap → store → export → framework inbox', () => {
    const tmp = tmpDir('faif-fb-e2e-');
    const host = path.join(tmp, 'host');
    fs.mkdirSync(host, { recursive: true });
    fs.writeFileSync(
        path.join(host, 'package.json'),
        JSON.stringify({ name: 'feedback-e2e-host', version: '0.0.0', private: true }, null, 2) +
            '\n',
        'utf8',
    );
    const fw = path.join(tmp, 'framework-fixture');
    fs.mkdirSync(path.join(fw, 'feedback', 'inbox'), { recursive: true });
    const env = envFor({
        FAIF_HOME: fw,
        CLINE_HOME: path.join(tmp, 'cline-home'),
        CLAUDE_HOME: path.join(tmp, 'claude-home'),
        CURSOR_HOME: path.join(tmp, 'cursor-home'),
        CODEX_HOME: path.join(tmp, 'codex-home'),
        GEMINI_HOME: path.join(tmp, 'gemini-home'),
    });

    // 1. clean project install
    const install = spawnSync(node, [INSTALL, 'cline', `--cwd=${host}`], {
        cwd: ROOT,
        encoding: 'utf8',
        env,
    });
    assert.equal(install.status, 0, install.stdout + install.stderr);

    // 2. everything needed for `npm run report-gap` exists in the host
    const pkg = JSON.parse(fs.readFileSync(path.join(host, 'package.json'), 'utf8'));
    assert.ok(
        pkg.scripts && pkg.scripts['report-gap'],
        'report-gap npm script must be added by the installer',
    );
    assert.match(pkg.scripts['report-gap'], /^node\s+\S*runtime\/scripts\/report-gap\.js$/);
    for (const name of [
        'report-gap.js',
        'feedback-store.js',
        'feedback-command.js',
        'agent-paths.js',
    ]) {
        assert.equal(
            fs.existsSync(path.join(host, '.cline', 'runtime', 'scripts', name)),
            true,
            name + ' must be shipped',
        );
    }
    for (const dir of ['gaps', 'lessons', 'incidents']) {
        assert.equal(
            fs.existsSync(path.join(host, '.faif', 'feedback', dir)),
            true,
            dir + ' store must be provisioned',
        );
    }
    // The framework target lives only in framework-location.json (one fact, one
    // place) and never as an absolute path — hosts stay portable.
    const fbConfig = JSON.parse(
        fs.readFileSync(path.join(host, '.faif', 'config', 'feedback.json'), 'utf8'),
    );
    assert.equal(
        fbConfig.frameworkRoot,
        undefined,
        'feedback.json must not carry the framework target',
    );
    const location = JSON.parse(
        fs.readFileSync(path.join(host, '.faif', 'config', 'framework-location.json'), 'utf8'),
    );
    assert.equal(location.packageName, 'frontend-ai-framework');
    assert.equal(
        location.version,
        JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version,
    );
    assert.equal(
        location.root === null || !/[A-Za-z]:[\\/]/.test(location.root),
        true,
        'framework-location.json must not persist an absolute path',
    );

    // 3. create a GAP through the wired npm script command line
    const scriptPath = pkg.scripts['report-gap'].replace(/^node\s+/, '');
    const add = spawnSync(
        node,
        [scriptPath, '--add', 'e2e task', 'e2e missing', 'e2e context', 'e2e expected'],
        {
            cwd: host,
            encoding: 'utf8',
            env,
        },
    );
    assert.equal(add.status, 0, add.stderr);
    assert.match(add.stdout, /Recorded GAP-\d{8}-001/);
    const gapFiles = fs.readdirSync(path.join(host, '.faif', 'feedback', 'gaps'));
    assert.equal(gapFiles.length, 1);

    // 4. export from the host to the framework fixture inbox
    const exportCmd = path.join(host, '.cline', 'runtime', 'scripts', 'feedback-command.js');
    const first = spawnSync(node, [exportCmd, 'export'], { cwd: host, encoding: 'utf8', env });
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, /exported 1/);
    assert.equal(fs.existsSync(path.join(fw, 'feedback', 'inbox', gapFiles[0])), true);

    // 5. repeated export stays idempotent
    const second = spawnSync(node, [exportCmd, 'export'], { cwd: host, encoding: 'utf8', env });
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /exported 0/);
    assert.match(second.stdout, /skipped 1/);
    assert.equal(fs.readdirSync(path.join(fw, 'feedback', 'inbox')).length, 1);

    // 6. doctor reports the feedback capability (informational, still healthy)
    const doctor = spawnSync(node, [path.join(SCRIPTS, 'doctor.js'), path.join(host, '.cline')], {
        cwd: host,
        encoding: 'utf8',
        env,
    });
    assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
    assert.match(doctor.stdout, /feedback storage: OK/);
    assert.match(doctor.stdout, /report-gap: OK/);
    assert.match(doctor.stdout, /export capability: OK/);
    assert.match(doctor.stdout, /framework source: OK/);
    assert.match(doctor.stdout, /runtime bootstrap: \d+\.\d+\.\d+/);
});

// ── Review: triage + resolve ────────────────────────────────────────────────
// The gap these cover: a record in the FLAT framework inbox could not be
// closed at all, because findEntry() only looked in the host's type
// subdirectories. Review had no terminal state it could actually reach.

function seedInbox(dir, records) {
    fs.mkdirSync(dir, { recursive: true });
    for (const r of records) {
        fs.writeFileSync(path.join(dir, r.id + '.json'), JSON.stringify(r, null, 2) + '\n', 'utf8');
    }
    return dir;
}

function inboxRecord(id, over) {
    return Object.assign(
        {
            schemaVersion: 1,
            id: id,
            createdAt: '2026-09-01T00:00:00.000Z',
            source: 'report-gap',
            project: 'p',
            type: 'gap',
            severity: 'medium',
            // The problem text must NOT repeat the id: the triage test scans stdout for
            // ids, and an id inside the text would read as a second queue entry.
            component: 'c',
            problem: 'a finding worth reading',
            evidence: 'e',
            impact: 'i',
            proposedResolution: 'r',
            status: 'open',
        },
        over || {},
    );
}

test('feedback: triage lists the inbox worst-first and hides nothing silently', () => {
    const fw = tmpDir('faif-fb-triage-');
    // Distinct components: this test reads ids out of stdout to prove the ordering,
    // and identical wording across the queue would (correctly) trip the duplicate
    // check and print each id a second time.
    seedInbox(path.join(fw, 'feedback', 'inbox'), [
        inboxRecord('GAP-20260901-001', { severity: 'low', component: 'c1' }),
        inboxRecord('GAP-20260901-002', { severity: 'critical', component: 'c2' }),
        inboxRecord('GAP-20260901-003', { severity: 'high', component: 'c3' }),
        inboxRecord('GAP-20260901-004', { status: 'resolved', component: 'c4' }),
    ]);
    const r = run(COMMAND, ['triage', '--inbox'], { env: envFor({ FAIF_HOME: fw }) });
    assert.equal(r.status, 0, r.stderr);
    const order = r.stdout.match(/GAP-20260901-\d+/g) || [];
    // critical → high → low, and an already-closed record is not in the queue.
    assert.deepEqual(order, ['GAP-20260901-002', 'GAP-20260901-003', 'GAP-20260901-001']);
    assert.match(r.stdout, /open: 3, terminal: 1/);
});

test('feedback: triage points at a finding that was already closed', () => {
    const fw = tmpDir('faif-fb-triage-dup-');
    // One closed in the archive, one newly reported with the same wording. The
    // reviewer must be told, because that pair is exactly how the repository ended
    // up with three duplicate gaps closed by hand.
    seedInbox(path.join(fw, 'feedback', 'inbox'), [
        inboxRecord('GAP-20260901-002', {
            component: 'policies/deps',
            problem: 'no rule for ranges',
        }),
    ]);
    seedInbox(path.join(fw, 'feedback', 'archive'), [
        inboxRecord('GAP-20260901-001', {
            component: 'policies/deps',
            problem: 'no rule for ranges',
            status: 'resolved',
            resolvedBy: { files: ['policies/dependencies/version-policy.md'] },
        }),
    ]);
    const r = run(COMMAND, ['triage', '--inbox'], { env: envFor({ FAIF_HOME: fw }) });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /already recorded as GAP-20260901-001 \[resolved\]/);
    assert.match(r.stdout, /fixed in policies\/dependencies\/version-policy\.md/);
});

test('feedback: a resolved record moves to the archive instead of vanishing', () => {
    const fw = tmpDir('faif-fb-archive-');
    const store = require(path.join(ROOT, 'scripts', 'feedback-store.js'));
    const inboxDir = path.join(fw, 'feedback', 'inbox');
    const archiveDir = path.join(fw, 'feedback', 'archive');
    seedInbox(inboxDir, [inboxRecord('GAP-20260901-001', { component: 'c1' })]);
    const r = run(
        COMMAND,
        ['resolve', 'GAP-20260901-001', '--inbox', '--note=fixed', '--file=rules/a.md'],
        { env: envFor({ FAIF_HOME: fw }) },
    );
    assert.equal(r.status, 0, r.stderr);
    assert.equal(
        store.listInbox(inboxDir).entries.length,
        0,
        'the live queue keeps only open work',
    );
    const archived = store.listInbox(archiveDir).entries;
    assert.equal(archived.length, 1, 'the record is kept, not deleted');
    assert.equal(archived[0].status, 'resolved');
    // The file pointer is what the archive is for: "already fixed, and here".
    assert.deepEqual(archived[0].resolvedBy.files, ['rules/a.md']);
});

test('feedback: a duplicate must name the record it repeats', () => {
    const fw = tmpDir('faif-fb-duporig-');
    seedInbox(path.join(fw, 'feedback', 'inbox'), [
        inboxRecord('GAP-20260901-001', { component: 'c1' }),
    ]);
    const r = run(
        COMMAND,
        ['resolve', 'GAP-20260901-001', '--inbox', '--status=duplicate', '--note=dup'],
        { env: envFor({ FAIF_HOME: fw }) },
    );
    assert.equal(r.status, 1, 'a duplicate with no original is an untraceable decision');
    assert.match(r.stderr, /--duplicate-of/);
});

test('feedback: a record in the flat inbox can be resolved', () => {
    const fw = tmpDir('faif-fb-resolve-');
    const store = require(path.join(ROOT, 'scripts', 'feedback-store.js'));
    const archiveDir = path.join(fw, 'feedback', 'archive');
    seedInbox(path.join(fw, 'feedback', 'inbox'), [
        inboxRecord('GAP-20260901-001', { component: 'c1' }),
    ]);
    const r = run(
        COMMAND,
        ['resolve', 'GAP-20260901-001', '--inbox', '--note=fixed in rules/styling.md'],
        { env: envFor({ FAIF_HOME: fw }) },
    );
    assert.equal(r.status, 0, r.stderr);
    // A closed record leaves the queue for the archive; the decision it carries is
    // still readable afterwards.
    const after = JSON.parse(
        fs.readFileSync(path.join(archiveDir, 'GAP-20260901-001.json'), 'utf8'),
    );
    assert.equal(after.status, 'resolved');
    assert.equal(after.resolution, 'fixed in rules/styling.md');
    assert.ok(after.resolvedAt, 'a resolution must be dated');
    assert.deepEqual(
        after.resolvedBy.files,
        ['rules/styling.md'],
        'a file named in the note becomes a pointer',
    );
    assert.equal(store.listInbox(path.join(fw, 'feedback', 'inbox')).entries.length, 0);
});

test('feedback: a non-resolved outcome refuses to happen without a reason', () => {
    const fw = tmpDir('faif-fb-note-');
    const inbox = path.join(fw, 'feedback', 'inbox');
    const archiveDir = path.join(fw, 'feedback', 'archive');
    seedInbox(inbox, [inboxRecord('GAP-20260901-001', { component: 'c1' })]);
    const env = envFor({ FAIF_HOME: fw });
    const bare = run(COMMAND, ['resolve', 'GAP-20260901-001', '--inbox', '--status=rejected'], {
        env,
    });
    assert.equal(bare.status, 1, 'a rejection without a note must be refused');
    assert.match(bare.stderr, /FEEDBACK_NOTE_REQUIRED/);
    // A refused call must write nothing at all.
    assert.equal(
        JSON.parse(fs.readFileSync(path.join(inbox, 'GAP-20260901-001.json'), 'utf8')).status,
        'open',
    );

    const withNote = run(
        COMMAND,
        ['resolve', 'GAP-20260901-001', '--inbox', '--status=rejected', '--note=not reproducible'],
        { env },
    );
    assert.equal(withNote.status, 0, withNote.stderr);
    assert.equal(
        JSON.parse(fs.readFileSync(path.join(archiveDir, 'GAP-20260901-001.json'), 'utf8')).status,
        'rejected',
    );
});

test('feedback: resolve rejects an unknown status and an unknown id', () => {
    const fw = tmpDir('faif-fb-bad-');
    seedInbox(path.join(fw, 'feedback', 'inbox'), [inboxRecord('GAP-20260901-001')]);
    const env = envFor({ FAIF_HOME: fw });
    const badStatus = run(COMMAND, ['resolve', 'GAP-20260901-001', '--inbox', '--status=banana'], {
        env,
    });
    assert.equal(badStatus.status, 1);
    assert.match(badStatus.stderr, /FEEDBACK_BAD_STATUS/);
    const missing = run(COMMAND, ['resolve', 'GAP-19700101-999', '--inbox'], { env });
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /No record found/);
});

// ── The three defects the archive introduced ───────────────────────────────
// Splitting queue from memory created a path by which a closed record could
// re-enter the queue. These are regression tests for the exact scenarios.

test('feedback: re-export does not resurrect a record that was closed upstream', () => {
    const storeRoot = freshStore();
    const fw = tmpDir('faif-fb-revive-fw-');
    const env = { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw };
    const store = require(path.join(ROOT, 'scripts', 'feedback-store.js'));
    const inboxDir = path.join(fw, 'feedback', 'inbox');
    const archiveDir = path.join(fw, 'feedback', 'archive');

    // The host reports a finding and exports it.
    addGap(storeRoot, 'the finding', 'c');
    let r = run(COMMAND, ['export'], { env });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /exported 1/);
    assert.equal(store.listInbox(inboxDir).entries.length, 1);

    // A reviewer closes it. It leaves the queue for the archive.
    const id = `GAP-${today()}-001`;
    const closed = run(COMMAND, ['resolve', id, '--inbox', '--note=fixed'], { env });
    assert.equal(closed.status, 0, closed.stderr);
    assert.equal(store.listInbox(inboxDir).entries.length, 0);
    assert.equal(store.listInbox(archiveDir).entries.length, 1);

    // The host reports again, on routine. Its local copy is still `open`, so
    // without the archive check the record comes back to the queue as open work.
    r = run(COMMAND, ['export'], { env });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /exported 0/);
    assert.match(
        r.stdout,
        /already closed upstream 1/,
        'the closed record must be reported, not silently dropped',
    );
    assert.equal(
        store.listInbox(inboxDir).entries.length,
        0,
        'a closed record must not re-enter the queue',
    );
});

test('feedback: a fresh host does not reuse an id that only exists in the archive', () => {
    const fw = tmpDir('faif-fb-fresh-fw-');
    const store = require(path.join(ROOT, 'scripts', 'feedback-store.js'));
    const env = { FAIF_HOME: fw };
    fs.mkdirSync(store.archiveOf(fw), { recursive: true });
    fs.writeFileSync(
        path.join(store.archiveOf(fw), `GAP-${today()}-001.json`),
        JSON.stringify(inboxRecord(`GAP-${today()}-001`, { component: 'c', status: 'resolved' })),
    );
    // A host with no local records must not mint an id the archive already holds.
    // nextId reads the framework from the process environment, so point it at the
    // fixture rather than at the repository running the tests.
    const storeRoot = freshStore();
    const previous = process.env.FAIF_HOME;
    process.env.FAIF_HOME = fw;
    let made;
    try {
        made = store.createEntry(storeRoot, 'gap', {
            component: 'c',
            problem: 'a different finding',
            severity: 'low',
        });
    } finally {
        if (previous === undefined) delete process.env.FAIF_HOME;
        else process.env.FAIF_HOME = previous;
    }
    assert.notEqual(made.entry.id, `GAP-${today()}-001`, 'an archived id must never be reissued');

    // And exporting it must land, not collide.
    const r = run(COMMAND, ['export'], { env: { ...env, FAIF_FEEDBACK_DIR: storeRoot } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /exported 1/);
    assert.match(r.stdout, /conflicts 0/);
});

test('feedback: report-gap warns that a finding is already on record', () => {
    const fw = tmpDir('faif-fb-warn-fw-');
    const store = require(path.join(ROOT, 'scripts', 'feedback-store.js'));
    const storeRoot = freshStore();
    fs.mkdirSync(store.archiveOf(fw), { recursive: true });
    fs.writeFileSync(
        path.join(store.archiveOf(fw), `GAP-${today()}-001.json`),
        JSON.stringify(
            inboxRecord(`GAP-${today()}-001`, {
                component: 'policies/deps',
                problem: 'no rule for ranges',
                status: 'resolved',
                resolvedBy: { files: ['policies/dependencies/version-policy.md'] },
            }),
        ),
    );
    const r = run(
        REPORT,
        ['--add', 'no rule for ranges', 'missing', 'ctx', 'exp', '--component=policies/deps'],
        {
            env: { FAIF_FEEDBACK_DIR: storeRoot, FAIF_HOME: fw },
        },
    );
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /already recorded as GAP-/);
    assert.match(r.stdout, /closed by: policies\/dependencies\/version-policy\.md/);
});

test('feedback: a duplicate is recorded as one, not deleted', () => {
    const fw = tmpDir('faif-fb-dup-');
    const store = require(path.join(ROOT, 'scripts', 'feedback-store.js'));
    const inboxDir = path.join(fw, 'feedback', 'inbox');
    const archiveDir = path.join(fw, 'feedback', 'archive');
    seedInbox(inboxDir, [
        inboxRecord('GAP-20260901-002', { problem: 'same finding', component: 'c2' }),
        inboxRecord('GAP-20260901-003', { problem: 'same finding', component: 'c3' }),
    ]);
    const r = run(
        COMMAND,
        [
            'resolve',
            'GAP-20260901-003',
            '--inbox',
            '--status=duplicate',
            '--note=duplicate of GAP-20260901-002',
            '--duplicate-of=GAP-20260901-002',
        ],
        { env: envFor({ FAIF_HOME: fw }) },
    );
    assert.equal(r.status, 0, r.stderr);
    // The record is still there — in the archive, pointing at what it repeats. A
    // deleted duplicate is a silently re-reportable finding.
    assert.equal(store.listInbox(inboxDir).entries.length, 1, 'only the open record stays queued');
    const archived = store.listInbox(archiveDir).entries;
    assert.equal(archived.length, 1, 'closing a duplicate must not delete the record');
    assert.equal(archived[0].resolvedBy.duplicateOf, 'GAP-20260901-002');
});

// ── doctor surfaces the review queue ───────────────────────────────────────
// A queue nobody reviews grows until it stops being a signal: 12 records sat
// open here, and 8 of them were already fixed by unrelated work. Nothing in the
// system mentioned it. This is the check that would have said so.

const DOCTOR = path.join(SCRIPTS, 'doctor.js');

function hostWithStamp(tag) {
    const host = tmpDir('faif-doc-' + tag + '-');
    fs.mkdirSync(path.join(host, '.cline'), { recursive: true });
    fs.writeFileSync(
        path.join(host, '.cline', 'agent-version.json'),
        JSON.stringify({
            framework: '1.5.1',
            adapter: 'cline',
            installedAt: '2026-01-01T00:00:00.000Z',
            gitSha: 'x',
            layers: {},
            installationScope: 'project',
            canonicalRoot: '.agent',
        }),
        'utf8',
    );
    return host;
}

function queueLine(fw, host) {
    const r = spawnSync(node, [DOCTOR, path.join(host, '.cline')], {
        encoding: 'utf8',
        env: envFor({ FAIF_ROOT: fw }),
    });
    return {
        status: r.status,
        line: r.stdout.split('\n').find((l) => l.includes('feedback queue')) || '',
    };
}

test('doctor: a clean feedback queue says so, and never fails the install', () => {
    const fw = tmpDir('faif-doc-fw-');
    fs.writeFileSync(
        path.join(fw, 'package.json'),
        JSON.stringify({ name: 'frontend-ai-framework' }),
    );
    seedInbox(path.join(fw, 'feedback', 'inbox'), []);
    const host = hostWithStamp('clean');
    const out = queueLine(fw, host);
    assert.match(out.line, /feedback queue: OK .*none open/);
    assert.equal(out.status, 0, 'a clean queue is a healthy install');
});

test('doctor: a backlog is reported with its age, and stays non-fatal', () => {
    const fw = tmpDir('faif-doc-fw-');
    fs.writeFileSync(
        path.join(fw, 'package.json'),
        JSON.stringify({ name: 'frontend-ai-framework' }),
    );
    const inbox = seedInbox(path.join(fw, 'feedback', 'inbox'), [
        inboxRecord('GAP-20260901-001', {
            createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
        }),
        inboxRecord('GAP-20260101-001', {
            createdAt: new Date(Date.now() - 240 * 86400000).toISOString(),
        }),
    ]);
    const host = hostWithStamp('backlog');
    const out = queueLine(fw, host);
    // The OLDEST record decides the wording, so a fresh entry cannot hide a stale one.
    assert.match(out.line, /STALE/);
    assert.match(out.line, /2 open of 2/);
    assert.match(out.line, /oldest 2\d\dd/);
    assert.match(out.line, /triage --inbox/, 'the note must say how to act on it');
    // The point of the check: a backed-up queue is a process problem, not a broken
    // install, so it must never turn a green doctor red.
    assert.equal(out.status, 0, 'a backlog must not make the install look broken');

    // Closing the stale record calms the line without touching the fresh one.
    const closed = JSON.parse(fs.readFileSync(path.join(inbox, 'GAP-20260101-001.json'), 'utf8'));
    closed.status = 'resolved';
    fs.writeFileSync(
        path.join(inbox, 'GAP-20260101-001.json'),
        JSON.stringify(closed, null, 2) + '\n',
    );
    const after = queueLine(fw, host);
    assert.match(after.line, /1 open of 2/);
    assert.equal(
        /STALE/.test(after.line),
        false,
        'a resolved record must stop ageing in the queue',
    );
});

// ── Review: triage + resolve ────────────────────────────────────────────────
// The gap these cover: a record in the FLAT framework inbox could not be
// closed at all, because findEntry() only looked in the host's type
// subdirectories. Review had no terminal state it could actually reach.
