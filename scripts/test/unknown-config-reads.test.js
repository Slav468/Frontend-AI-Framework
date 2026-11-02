// scripts/test/unknown-config-reads.test.js — the unknown-config-read detector
// must actually FIRE, not merely stay empty on a healthy repo.
//
// config-closure.test.js already asserts `unknownConfigReads === []` for the real
// payload and for the lite core. That is necessary but one-sided: a regression
// that made configClosure() return `[]` unconditionally — dropping the detector,
// inverting the comparison, short-circuiting the loop — would keep every existing
// assertion green while the guarantee itself was gone. The failure mode is a
// vacuous green, and a host would find out only at install time, against a
// config file nobody shipped.
//
// These tests drive the detector from the other direction: a fixture repo whose
// outcome is known by construction. A known key must be shipped and silent; an
// unknown key must be reported; several unknown keys must all be reported and
// counted; and host- or agent-owned reads must never be reported, because the
// framework does not ship those files by design.
//
// Enforcement lives here on purpose. runtime-payload.js main() fails on
// missingScripts but only *reports* unknownConfigReads, and install-agent.js
// carries the field without acting on it. The module's own comment states the
// intent — an aliased config read "is reported as `unknown` so a test can fail
// instead of the host breaking at runtime" — so the gate is these tests, not the
// CLI.
//
// Run: node --test scripts/test/unknown-config-reads.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const payload = require(path.join(ROOT, 'scripts', 'runtime-payload.js'));

// A throwaway framework root. configClosure(root, scripts) reads scripts from
// `<root>/scripts` and resolves config against `<root>/config`, so a fixture is
// enough to exercise the real scanner with no writes outside the temp dir.
function fixture() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-unknown-cfg-'));
    fs.mkdirSync(path.join(root, 'config', 'agents'), { recursive: true });
    fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(root, 'config', 'known.json'), '{}\n');
    fs.writeFileSync(path.join(root, 'config', 'agents', 'demo.config.json'), '{}\n');
    return {
        root,
        write(name, source) {
            fs.writeFileSync(path.join(root, 'scripts', name), source);
        },
    };
}

// path.join(ROOT, "config", "<file>") is the framework-owned read shape: it
// contributes a `config` literal, and the file is resolved by name.
const frameworkRead = (file) => `const p = path.join(ROOT, "config", "${file}");\n`;
// The host owns `<project>/.faif/config/*`, so those reads are never shipped by
// the framework and must never be reported as a missing framework dependency.
const hostRead = (file) => `const p = path.join(ROOT, ".faif", "config", "${file}");\n`;

test('V1: a config key the framework really has is shipped and not reported', () => {
    const f = fixture();
    f.write('known.js', frameworkRead('known.json'));
    const result = payload.configClosure(f.root, ['known.js']);

    assert.deepEqual(result.configs, ['known.json'], 'a resolvable read must be shipped');
    assert.deepEqual(result.unknownConfigReads, [], 'a resolvable read is not unknown');
    assert.equal(
        result.configReads.framework,
        1,
        'the read must still be classified as a framework read',
    );
});

test('V2: a config key the framework does not have is reported as unknown', () => {
    const f = fixture();
    f.write('unknown.js', frameworkRead('absent.json'));
    const result = payload.configClosure(f.root, ['unknown.js']);

    assert.deepEqual(result.configs, [], 'an unresolvable read must ship nothing');
    assert.equal(result.unknownConfigReads.length, 1, 'the unresolved read must be reported');
    assert.equal(result.unknownConfigReads[0].script, 'unknown.js');
    assert.equal(result.unknownConfigReads[0].frameworkReferences, 1);
});

test('V3: several unknown keys are all reported, per script, with their count', () => {
    const f = fixture();
    f.write('first.js', frameworkRead('absent-1.json') + frameworkRead('absent-2.json'));
    f.write('second.js', frameworkRead('absent-3.json'));
    const result = payload.configClosure(f.root, ['first.js', 'second.js']);

    assert.equal(result.unknownConfigReads.length, 2, 'one entry per offending script');
    const byScript = Object.fromEntries(
        result.unknownConfigReads.map((entry) => [entry.script, entry.frameworkReferences]),
    );
    assert.deepEqual(
        byScript,
        { 'first.js': 2, 'second.js': 1 },
        'every unknown key must be counted, not collapsed to one per script',
    );
    assert.deepEqual(result.configs, [], 'no unknown key may be shipped as if it existed');
});

test('V4: host-owned and agent-owned reads are never reported as unknown', () => {
    const f = fixture();
    f.write('host.js', hostRead('framework-location.json'));
    f.write('agent.js', 'const p = path.join(ROOT, "config", "agents", "demo.config.json");\n');
    const result = payload.configClosure(f.root, ['host.js', 'agent.js']);

    assert.deepEqual(
        result.unknownConfigReads,
        [],
        'a read the framework does not own is a classification, not a missing dependency',
    );
    assert.equal(result.configReads.host, 1, 'the host read must stay visible in its own class');
    assert.equal(result.configReads.agent, 1, 'the agent read must stay visible in its own class');
    assert.equal(result.configReads.framework, 0);
});

test('V5: the real payload and the lite core are both clean', () => {
    // The invariant the gate exists to protect, restated over the real repo so the
    // fixture tests above cannot pass while production is broken.
    const plan = payload.plan(ROOT);
    assert.deepEqual(
        plan.unknownConfigReads,
        [],
        'the full payload must resolve every config read',
    );
    assert.deepEqual(
        plan.core.unknownConfigReads,
        [],
        'the lite core must resolve every config read',
    );
    assert.ok(plan.configReads.framework > 0, 'the scanner must still see framework reads here');
});

test('V6: the detector is not vacuous — a scan that never fires would fail this file', () => {
    // Guards the guard: the fixtures above must be able to make the detector report,
    // otherwise V2/V3 would be asserting nothing at all.
    const f = fixture();
    f.write('probe.js', frameworkRead('absent.json'));
    const reported = payload.configClosure(f.root, ['probe.js']).unknownConfigReads;
    assert.notEqual(
        reported.length,
        0,
        'the fixture must be able to trigger a report, or V2/V3 assert nothing',
    );
});
