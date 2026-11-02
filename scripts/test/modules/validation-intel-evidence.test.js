// scripts/test/modules/validation-intel-evidence.test.js
// Tests extracted from the monolith scripts/test/run-tests.js:
//  - adaptive validation + evidence quality v2.12
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, fs, path, test, ROOT, SCRIPTS, makeTmp, os } = require('./helpers.js');

// ------------------------------------------------- adaptive validation + evidence quality v2.12

test('evidence quality scores strong deterministic evidence as high', () => {
    const eq = require(path.join(SCRIPTS, 'evidence.js')).evidenceQuality;
    const r = eq.scoreEvidence({
        verification: {
            status: 'PASS',
            checks: { taskSignal: { status: 'PASS' } },
        },
        selfReview: { status: 'PASS' },
        judge: { verdict: 'PASS' },
    });
    assert.equal(r.level, 'HIGH');
    assert.ok(r.score >= 0.75);
});

test('adaptive validation recommends profiles with repeated catches', () => {
    const adaptive = require(path.join(SCRIPTS, 'validation-intel.js')).adaptiveValidation;
    const tmp = makeTmp();
    adaptive.record(tmp, {
        profiles: ['forms'],
        outcome: 'CAUGHT',
        task: 'form regression',
    });
    adaptive.record(tmp, {
        profiles: ['forms'],
        outcome: 'CAUGHT',
        task: 'form regression',
    });
    const r = adaptive.recommend(tmp, ['forms', 'routing']);
    assert.ok(r.recommended.includes('forms'));
    assert.ok(r.profiles.find((x) => x.profile === 'forms').catchRate >= 0.7);
});

test('adaptive validation marks low-yield profiles for review', () => {
    const adaptive = require(path.join(SCRIPTS, 'validation-intel.js')).adaptiveValidation;
    const tmp = makeTmp();
    adaptive.record(tmp, { profiles: ['styling'], outcome: 'MISSED' });
    adaptive.record(tmp, { profiles: ['styling'], outcome: 'MISSED' });
    const r = adaptive.recommend(tmp, ['styling']);
    assert.ok(r.review.includes('styling'));
});

// Same silent-drop family as attribution/causal, seventh instance: `readHistory`
// maps unparseable lines to null and filters them out before `validate`'s loop
// ever sees them, so a history file whose every record was garbage validated as
// PASS with observations 0 — a validator certifying a file it could not read.
// Windowing legitimately drops the oldest lines past maxHistory, so only the
// shortfall inside the window counts.
test('adaptive validation validate fails on history lines it cannot read', () => {
    const adaptive = require(path.join(SCRIPTS, 'validation-intel.js')).adaptiveValidation;
    const cfg = require(path.join(ROOT, 'config', 'adaptive-validation-v2.json'));
    const fixture = (lines) => {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-adaptive-read-'));
        fs.mkdirSync(path.join(root, cfg.root), { recursive: true });
        if (lines !== null) fs.writeFileSync(path.join(root, cfg.root, cfg.historyFile), lines);
        return root;
    };
    const good =
        JSON.stringify({
            at: '2026-01-01T00:00:00.000Z',
            profiles: ['forms'],
            outcome: 'CAUGHT',
        }) + '\n';
    const truncated = '{"profiles":["forms"\n';

    const absent = fixture(null);
    const absentReport = adaptive.validate(absent);
    assert.equal(absentReport.unreadableRecords, 0, 'no history file is not an unreadable one');
    assert.equal(absentReport.status, 'PASS', 'an absent history stays a clean PASS');

    const healthy = fixture(good);
    const healthyReport = adaptive.validate(healthy);
    assert.equal(
        healthyReport.status,
        'PASS',
        'a readable history still passes: ' + JSON.stringify(healthyReport),
    );
    assert.equal(healthyReport.unreadableRecords, 0);

    const allUnreadable = fixture(truncated);
    const bad = adaptive.validate(allUnreadable);
    assert.equal(
        bad.status,
        'FAIL',
        'a history file with no readable record must not validate as PASS',
    );
    assert.equal(bad.unreadableRecords, 1);
    assert.equal(bad.observations, 0);
    assert.ok(
        bad.problems.some((p) => /history line\(s\) are unreadable JSON/.test(p)),
        `the shortfall must be named: ${JSON.stringify(bad.problems)}`,
    );

    const mixed = fixture(good + truncated);
    const mixedReport = adaptive.validate(mixed);
    assert.equal(mixedReport.status, 'FAIL', 'one unreadable line is enough to fail the file');
    assert.equal(mixedReport.unreadableRecords, 1);
    assert.equal(mixedReport.observations, 1, 'the intact record is still counted');

    for (const root of [absent, healthy, allUnreadable, mixed])
        fs.rmSync(root, { recursive: true, force: true });
});
