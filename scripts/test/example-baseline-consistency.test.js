// scripts/test/example-baseline-consistency.test.js — documentation and baselines
// must agree with the canonical runtime plan.
//
// A payload number written in prose drifts silently: the runtime is computed by
// scripts/runtime-payload.js, and a document that quotes a different figure is
// wrong the moment the closure changes — with nothing failing. This suite derives
// every expectation from the planner and from disk, so a document that quotes a
// stale figure fails instead of misleading a reader.
//
// What is locked:
//   C1  no document may state a payload size that the planner contradicts
//   C2  the current-state install doc quotes the plan's own numbers
//   C3  every config/baseline file is valid JSON
//   C4  no config/baseline carries a machine-specific path
//   C5  technology-baseline keeps its declared invariant: it pins no versions
//   C6  the example fixture the baseline points at actually exists
//
// Run: node --test scripts/test/example-baseline-consistency.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const CONFIG = path.join(ROOT, 'config');
const plan = require(path.join(ROOT, 'scripts', 'runtime-payload.js')).plan(ROOT);

const markdownFiles = [];
(function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.md')) markdownFiles.push(full);
    }
})(ROOT);

const read = (file) => fs.readFileSync(file, 'utf8');

// A claim of the form "runtime-payload.js → 61 scripts" is an assertion about the
// *current* payload, so it must equal what the planner computes. Before/after
// tables and historical narratives quote a different shape and are not matched —
// a record of what used to be true stays a record.
const PAYLOAD_CLAIM = /runtime-payload\.js`?\s*(?:→|->)\s*(\d+)\s*scripts/g;

test('C1: no document states a payload size the planner contradicts', () => {
    const claims = [];
    for (const file of markdownFiles) {
        const source = read(file);
        for (const match of source.matchAll(PAYLOAD_CLAIM)) {
            claims.push({ file: path.relative(ROOT, file), stated: Number(match[1]) });
        }
    }
    // At least one document must make such a claim, otherwise this test would pass
    // by never matching anything.
    assert.ok(claims.length > 0, 'expected at least one current payload claim to check');
    for (const claim of claims) {
        assert.equal(
            claim.stated,
            plan.scripts.length,
            `${claim.file} states ${claim.stated} payload scripts, but the planner computes ${plan.scripts.length}`,
        );
    }
});

test("C2: the current-state install doc quotes the plan's own numbers", () => {
    const doc = read(path.join(ROOT, 'docs', 'LITE-HOST-INSTALL.md'));
    // Its status line is the summary a reader trusts first.
    const status = doc.match(/full host (\d+) scripts[^\n]*lite host (\d+) scripts/);
    assert.ok(status, 'LITE-HOST-INSTALL.md must state both host sizes');
    assert.equal(Number(status[1]), plan.scripts.length, 'the full host size must match the plan');
    assert.equal(
        Number(status[2]),
        plan.core.scripts.length,
        'the lite host size must match the core closure',
    );
    // and the core closure it describes must be the one the planner computes
    const core = doc.match(/(\d+) modules: lifecycle/);
    assert.ok(core, 'LITE-HOST-INSTALL.md must state the core closure size');
    assert.equal(
        Number(core[1]),
        plan.core.scripts.length,
        'the stated core closure must match the plan',
    );
});

test('C3: every config baseline is valid JSON', () => {
    const files = [];
    (function walk(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (entry.name.endsWith('.json')) files.push(full);
        }
    })(CONFIG);
    assert.ok(files.length > 0, 'expected config baselines to check');
    for (const file of files) {
        assert.doesNotThrow(
            () => JSON.parse(read(file)),
            `invalid JSON: ${path.relative(ROOT, file)}`,
        );
    }
});

test('C4: no config baseline carries a machine-specific path', () => {
    // The framework ships its config to a host, so a local absolute path would be
    // both a portability bug and a leak of the machine that produced it.
    const machinePath = /[A-Za-z]:[\\/]{1,2}(?:Users|home|PROJECTS)|\/home\/[a-z0-9_-]+\//;
    for (const file of fs.readdirSync(CONFIG).filter((f) => f.endsWith('.json'))) {
        const hit = read(path.join(CONFIG, file)).match(machinePath);
        assert.equal(
            hit,
            null,
            `config/${file} contains a machine-specific path: ${hit && hit[0]}`,
        );
    }
});

test('C5: technology-baseline pins no version numbers', () => {
    // Its own description states the invariant: a project's installed versions win.
    const baseline = JSON.parse(read(path.join(CONFIG, 'technology-baseline.json')));
    for (const [name, tech] of Object.entries(baseline.technologies)) {
        for (const pinned of ['version', 'pinned', 'resolved', 'installed']) {
            assert.equal(
                tech[pinned],
                undefined,
                `technology-baseline must not pin ${pinned} for ${name} (policies/dependencies/version-policy)`,
            );
        }
    }
});

test('C6: the example fixture the baseline points at exists', () => {
    const baseline = JSON.parse(read(path.join(CONFIG, 'technology-baseline.json')));
    const fixture = baseline.exampleFixture && baseline.exampleFixture.path;
    assert.ok(fixture, 'technology-baseline must declare its example fixture');
    assert.ok(fs.existsSync(path.join(ROOT, fixture)), `declared fixture is missing: ${fixture}`);
});

// ── Baseline ↔ repository agreement ─────────────────────────────────────────
//
// C1-C6 check the baseline against itself and against the payload. These check it
// against the repository it routes into: a ruleFamily that names a rule file
// nobody ships, or a supported major with no family, would degrade routing
// silently — the router falls back to the generic family and nothing fails.

const baselineConfig = JSON.parse(read(path.join(CONFIG, 'technology-baseline.json')));

test('C7: every ruleFamily the baseline declares resolves to a real rule file', () => {
    // refPath() turns a family name into <layer>/<family>.md under LAYER_ROOT, so a
    // family that does not exist on disk is a promise routing cannot keep.
    const missing = [];
    for (const [name, tech] of Object.entries(baselineConfig.technologies)) {
        const family = tech.ruleFamily || {};
        const refs = [family.generic, ...Object.values(family.byMajor || {})].filter(Boolean);
        for (const ref of refs) {
            if (!fs.existsSync(path.join(ROOT, 'rules', `${ref}.md`)))
                missing.push(`${name} -> rules/${ref}.md`);
        }
    }
    assert.deepEqual(missing, [], 'every declared ruleFamily must ship a rule file');
});

test('C8: byMajor families cover exactly the supported majors', () => {
    // A supported major with no family silently routes to the generic one; a family
    // for a major the baseline does not support is a rule nothing can reach.
    for (const [name, tech] of Object.entries(baselineConfig.technologies)) {
        const byMajor = Object.keys((tech.ruleFamily || {}).byMajor || {});
        if (!byMajor.length) continue;
        const supported = tech.supportedMajors.map(String);
        assert.deepEqual(
            byMajor.sort(),
            supported.slice().sort(),
            `${name}: byMajor families and supportedMajors must describe the same majors`,
        );
    }
});

test('C9: every technology declares the fields the resolver reads', () => {
    // version-resolver reads spec.supportedMajors, spec.ruleFamily and the
    // detection sources; a missing field is a silent "unknown" rather than an error.
    for (const [name, tech] of Object.entries(baselineConfig.technologies)) {
        assert.equal(typeof tech.package, 'string', `${name}: package must be declared`);
        assert.ok(tech.package.length > 0, `${name}: package must not be empty`);
        assert.ok(
            Array.isArray(tech.supportedMajors) && tech.supportedMajors.length > 0,
            `${name}: supportedMajors must be a non-empty list`,
        );
        assert.ok(
            tech.supportedMajors.every((m) => Number.isInteger(m)),
            `${name}: supportedMajors must be integers`,
        );
        assert.ok(
            tech.detection &&
                Array.isArray(tech.detection.sources) &&
                tech.detection.sources.length > 0,
            `${name}: detection.sources must be a non-empty list`,
        );
        assert.equal(
            typeof tech.ruleFamily,
            'object',
            `${name}: ruleFamily must be declared (may be empty)`,
        );
    }
});

test('C10: a known conflict names a real technology and stays self-explaining', () => {
    // A conflict entry pointing at a technology the baseline dropped would be
    // dead policy: nothing could ever evaluate it.
    for (const conflict of baselineConfig.knownConflicts || []) {
        assert.ok(
            Object.prototype.hasOwnProperty.call(baselineConfig.technologies, conflict.technology),
            `knownConflicts entry ${conflict.id} names unknown technology "${conflict.technology}"`,
        );
        assert.ok(
            Array.isArray(conflict.blockedMajors) && conflict.blockedMajors.length > 0,
            `knownConflicts entry ${conflict.id} must list the blocked majors`,
        );
        assert.ok(
            typeof conflict.reason === 'string' || typeof conflict.note === 'string',
            `knownConflicts entry ${conflict.id} must carry a human-readable reason`,
        );
    }
    // The example fixture is allowed to sit outside supportedMajors only when the
    // baseline says why — that is exactly what a knownConflict documents.
    const ex = JSON.parse(read(path.join(ROOT, 'examples', 'package.json')));
    const deps = { ...(ex.dependencies || {}), ...(ex.devDependencies || {}) };
    const blocked = new Set();
    for (const conflict of baselineConfig.knownConflicts || []) {
        for (const major of conflict.blockedMajors || [])
            blocked.add(`${conflict.technology}@${major}`);
    }
    for (const [name, tech] of Object.entries(baselineConfig.technologies)) {
        const declared = deps[tech.package];
        if (declared === undefined) continue;
        const major = parseInt(String(declared).replace(/[^0-9].*$/, ''), 10);
        if (tech.supportedMajors.includes(major)) continue;
        assert.ok(
            blocked.has(`${name}@${major}`),
            `examples/ uses ${tech.package}@${major}, which is outside supportedMajors ` +
                'and is not listed in knownConflicts',
        );
    }
});
