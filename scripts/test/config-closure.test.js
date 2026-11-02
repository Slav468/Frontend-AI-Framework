// scripts/test/config-closure.test.js — every `config` read the runtime makes is
// classified and satisfied.
//
// The payload scan used to report a script as "unknown config read" whenever the
// word `config` appeared without a matching file under config/. That conflated
// three different things, and in particular treated a read of the consumer
// project's own `.faif/config/*.json` as a missing framework dependency. This file
// locks the corrected classification and, more importantly, the bidirectionality
// of the closure: nothing read is unshipped, and nothing shipped is unread.
//
// What is locked:
//   U1  no unresolved config read, for the full payload and for the lite core
//   U2  full config closure complete and free of orphans
//   U3  lite config closure complete and free of orphans
//   U4  no hidden dependency (a config a shipped script reads is shipped)
//   U5  no whole-config-directory fallback
//   U6  the analysis is deterministic and internally consistent
//
// Run: node --test scripts/test/config-closure.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const CONFIG_DIR = path.join(ROOT, 'config');
const payload = require(path.join(ROOT, 'scripts', 'runtime-payload.js'));
const plan = payload.plan(ROOT);

// Derived from disk, never hand-listed: the framework's own config inventory.
const frameworkConfigs = new Set(fs.readdirSync(CONFIG_DIR).filter((f) => f.endsWith('.json')));
const agentConfigs = new Set(
    fs
        .readdirSync(path.join(CONFIG_DIR, 'agents'))
        .filter((f) => f.endsWith('.json'))
        .map((f) => path.basename(f)),
);

const jsonLiterals = (name) => {
    const source = fs.readFileSync(path.join(ROOT, 'scripts', name), 'utf8');
    const found = new Set();
    for (const match of source.matchAll(/['"]([^'"]+\.json)['"]/g)) {
        found.add(path.posix.basename(match[1]));
    }
    return found;
};

test('U1: no unresolved config read, in the full payload or the lite core', () => {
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
});

test('U1b: reads are classified as framework, agent or host — never dropped', () => {
    for (const [label, reads] of [
        ['full', plan.configReads],
        ['lite', plan.core.configReads],
    ]) {
        assert.ok(reads.framework > 0, `${label}: the payload must still read framework config`);
        assert.ok(reads.agent > 0, `${label}: agent-config reads must be recognised`);
        assert.ok(reads.host > 0, `${label}: host-owned reads must be recognised, not absorbed`);
        const total = reads.framework + reads.agent + reads.host;
        const literalCount = (label === 'full' ? plan.scripts : plan.core.scripts).reduce(
            (sum, name) => {
                const source = fs.readFileSync(path.join(ROOT, 'scripts', name), 'utf8');
                return sum + (source.match(/['"]config['"]/g) || []).length;
            },
            0,
        );
        assert.equal(
            total,
            literalCount,
            `${label}: every 'config' reference must land in exactly one class`,
        );
    }
});

test('U2: the full config closure is complete and ships no orphan', () => {
    for (const name of plan.configs) {
        assert.ok(frameworkConfigs.has(name), `config/${name} is planned but absent`);
    }
    const referenced = new Set();
    for (const name of plan.scripts) for (const lit of jsonLiterals(name)) referenced.add(lit);
    for (const name of plan.configs) {
        assert.ok(referenced.has(name), `config/${name} is shipped but no payload script reads it`);
    }
    for (const name of plan.agentConfigs) {
        assert.ok(
            agentConfigs.has(path.basename(name)),
            `agent config ${name} is absent from the framework`,
        );
    }
});

test('U3: the lite config closure is complete and ships no orphan', () => {
    for (const name of plan.core.configs) {
        assert.ok(frameworkConfigs.has(name), `config/${name} is planned for lite but absent`);
    }
    const referenced = new Set();
    for (const name of plan.core.scripts) for (const lit of jsonLiterals(name)) referenced.add(lit);
    for (const name of plan.core.configs) {
        assert.ok(
            referenced.has(name),
            `config/${name} is shipped to lite but no core script reads it`,
        );
    }
});

test('U4: no hidden dependency — a config a shipped script names is shipped', () => {
    for (const [label, scripts, configs] of [
        ['full', plan.scripts, new Set(plan.configs)],
        ['lite', plan.core.scripts, new Set(plan.core.configs)],
    ]) {
        for (const name of scripts) {
            for (const lit of jsonLiterals(name)) {
                // A literal is only a framework dependency when the framework really has
                // such a file. Everything else (package.json, tsconfig.json, the host's
                // .faif/config/*) belongs to the consumer project by construction.
                if (!frameworkConfigs.has(lit)) continue;
                assert.ok(
                    configs.has(lit),
                    `${label}: ${name} reads config/${lit}, which is not shipped`,
                );
            }
        }
    }
});

test('U5: no whole-config-directory fallback', () => {
    assert.ok(
        plan.configs.length < frameworkConfigs.size,
        'the payload must not ship the whole config directory',
    );
    const referenced = new Set();
    for (const name of plan.scripts) for (const lit of jsonLiterals(name)) referenced.add(lit);
    for (const name of frameworkConfigs) {
        if (referenced.has(name)) continue;
        assert.equal(
            plan.configs.includes(name),
            false,
            `config/${name} is unread by the payload and must not ship`,
        );
    }
});

test('U6: the analysis is deterministic', () => {
    const again = payload.plan(ROOT);
    assert.deepEqual(again, plan, 'plan() must be reproducible');
    assert.deepEqual(
        payload.configClosure(ROOT, plan.scripts),
        payload.configClosure(ROOT, plan.scripts),
    );
});
