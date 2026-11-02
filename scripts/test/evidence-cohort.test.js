// scripts/test/evidence-cohort.test.js — locks the model documented in
// docs/EVIDENCE-COHORT-AUDIT.md.
//
// The audit found no consolidation to perform: the cohort is already one dispatcher
// per concern, storage is config-driven, and the remaining similarities are either
// part of the persisted ID contract or cosmetic. What is NOT obvious from the code
// and can silently drift is therefore worth locking:
//
//   EC 1. the evidence cohort IS a production runtime dependency (its modules stay in
//        the runtime core closure) — nobody may "clean up" the core by dropping it;
//   EC 2. benchmark / eval / audit / test tooling stays out of the core and out of the
//        payload — the Runtime/Core boundary from T8c, re-asserted at cohort scope;
//   EC 3. every cohort storage location is declared by config, one file per record
//        type, and no cohort root may collide with a runtime-owned artifact;
//   EC 4. runtime-owned paths are read, never written, by the cohort;
//   EC 5. the documented record-status vocabulary still matches the configs, so a
//        status rename cannot land silently.
//
// Run: node --test scripts/test/evidence-cohort.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const CONFIG = path.join(ROOT, 'config');
const payload = require(path.join(SCRIPTS, 'runtime-payload.js'));

// The production evidence cohort, as classified in the audit.
const COHORT = [
    'evidence.js',
    'experiment.js',
    'replication.js',
    'validation-intel.js',
    'regression.js',
    'learning-loop.js',
];

// Benchmark / eval / audit / measurement tooling that must never reach a host.
const NOT_RUNTIME = [
    'benchmark.js',
    'benchmark-matrix.js',
    'run-evals.js',
    'evals-check.js',
    'evals-staleness.js',
    'prune-evals-results.js',
    'scenarioify.js',
    'scenarioify-data.js',
    'replay.js',
    'reproducibility.js',
    'reproducibility-compare.js',
    'architecture-audit.js',
    'security-audit.js',
    'hardening-audit.js',
    'layer-audit.js',
    'runtime-final-audit.js',
    'coverage.js',
    'build-coverage.js',
];

// Artifacts the runtime owns; a cohort subsystem may read them, never overwrite them.
const RUNTIME_OWNED = [
    'runtime-state.json',
    'runtime-events.jsonl',
    'runtime-integrity.json',
    'runtime.lock',
];

// Configs that describe an evidence store: a root under `.faif/` plus record files.
// `memory-v2.json` is excluded on purpose — its root is a content directory of
// markdown, not a record store, and it is read by regression/learning rather than
// written as evidence.
const cohortConfigs = fs
    .readdirSync(CONFIG)
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ file: f, data: JSON.parse(fs.readFileSync(path.join(CONFIG, f), 'utf8')) }))
    .filter((x) => x.data && typeof x.data.root === 'string' && x.data.root.startsWith('.faif/'));

test('EC 1: the evidence cohort is a production runtime dependency', () => {
    const plan = payload.plan(ROOT);
    const core = new Set(plan.core.scripts);
    for (const mod of COHORT) {
        assert.ok(
            core.has(mod),
            `${mod} runs inside the runtime, so it must stay in the runtime core closure`,
        );
    }
    // the orchestrator really requires them — the classification is a fact, not a label
    const runtime = fs.readFileSync(path.join(SCRIPTS, 'runtime.js'), 'utf8');
    for (const mod of COHORT) {
        assert.match(
            runtime,
            new RegExp(`require\\(['"]\\./${mod.replace('.js', '')}['"]\\)`),
            `runtime.js must keep requiring ${mod}`,
        );
    }
    assert.deepEqual(plan.core.missingScripts, [], 'the core closure stays complete');
});

test('EC 2: benchmark / eval / audit tooling stays out of the core and the payload', () => {
    const plan = payload.plan(ROOT);
    const core = new Set(plan.core.scripts);
    const shipped = new Set(plan.scripts);
    for (const mod of NOT_RUNTIME) {
        assert.equal(core.has(mod), false, `${mod} must not be a runtime dependency`);
        assert.equal(shipped.has(mod), false, `${mod} must not be shipped to a host`);
    }
});

test('EC 3: cohort storage is config-declared, never hardcoded, and never runtime-owned', () => {
    // Note on shape: a config declaring a `root` need not declare its own record file.
    // `memory-v2.json` is a content store, and `replication-worker-v2.json` derives its
    // storage from the execution/result configs. What must hold is narrower and real:
    // the cohort declares its record files, never invents a path in code, and never
    // writes an artifact the runtime owns. (Record files are deliberately shareable —
    // `.faif/experiments/retention.jsonl` has one writer and several readers.)
    const declared = new Set();
    for (const { data } of cohortConfigs) {
        const files = Object.entries(data).filter(
            ([k]) => /(file|File)$/.test(k) && typeof data[k] === 'string' && data[k].includes('.'),
        );
        for (const [, value] of files) declared.add(`${data.root}/${path.basename(value)}`);
    }
    assert.ok(declared.size > 0, 'the cohort must still declare its record files');
    for (const key of declared) {
        assert.equal(
            RUNTIME_OWNED.includes(key.split('/').pop()),
            false,
            `the cohort must not write the runtime-owned ${key}`,
        );
    }

    // and no cohort module may hardcode a cohort-owned path instead of reading its config
    const cohortRoots = [...new Set(cohortConfigs.map((x) => path.basename(x.data.root)))];
    for (const mod of COHORT) {
        const source = fs.readFileSync(path.join(SCRIPTS, mod), 'utf8');
        for (const match of source.matchAll(/['"]\.faif\/([A-Za-z0-9._-]+)['"]/g)) {
            const literal = match[1];
            // runtime-owned streams are read on purpose (documented finding D5)
            if (RUNTIME_OWNED.includes(literal)) continue;
            assert.equal(
                cohortRoots.includes(literal),
                false,
                `${mod} hardcodes .faif/${literal} instead of reading its config`,
            );
        }
    }
});

test('EC 4: the runtime owns its artifacts, the cohort only reads them', () => {
    const integrity = fs.readFileSync(path.join(SCRIPTS, 'runtime-integrity.js'), 'utf8');
    for (const owned of RUNTIME_OWNED.slice(0, 3)) {
        assert.ok(integrity.includes(owned), `runtime-integrity must still declare ${owned}`);
    }
    // no cohort module may overwrite runtime state
    for (const mod of COHORT) {
        const source = fs.readFileSync(path.join(SCRIPTS, mod), 'utf8');
        for (const match of source.matchAll(/writeFileSync\(([^)]{0,80})/g)) {
            for (const owned of RUNTIME_OWNED) {
                assert.equal(match[1].includes(owned), false, `${mod} must not write ${owned}`);
            }
        }
    }
});

test('EC 5: the documented record-status vocabulary still matches the configs', () => {
    const read = (name) => JSON.parse(fs.readFileSync(path.join(CONFIG, name), 'utf8'));
    const OUTCOMES = ['PASS', 'FAIL', 'INCONCLUSIVE'];
    assert.deepEqual(read('counterfactual-validation-v2.json').allowedOutcomes, OUTCOMES);
    assert.deepEqual(read('experiment-execution-v2.json').allowedOutcomes, OUTCOMES);
    assert.deepEqual(read('worker-result-reconciliation-v2.json').allowedOutcomes, OUTCOMES);
    assert.deepEqual(read('experiment-lifecycle-v2.json').statuses, [
        'FRESH',
        'STALE',
        'EXPIRED',
        'ARCHIVED',
        'UNKNOWN',
    ]);
    assert.deepEqual(read('replication-queue-v2.json').eligibleStatuses, ['DUE']);
    assert.deepEqual(read('replication-queue-v2.json').blockedStatuses, ['BLOCKED']);
    // The source-id vocabulary. `design:` is a declared entry, not the `design-<hash>`
    // record id — it is the CLI subcommand namespace, and nothing consumes this list
    // today (finding D4), so it is pinned as documentation of intent.
    assert.deepEqual(read('provenance-reconciliation-v2.json').allowedSourcePrefixes, [
        'prov-',
        'runtime:',
        'manual:',
        'exp-',
        'design:',
    ]);
});
