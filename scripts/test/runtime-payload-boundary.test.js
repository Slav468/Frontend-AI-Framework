// scripts/test/runtime-payload-boundary.test.js — what the runtime payload may
// and may not contain.
//
// ARCHITECTURE-FULL-AUDIT.md recorded FAIF-ARCH-002: "experiment.js in runtime
// payload", filed SUSPICIOUS on the grounds that the name sounds like research
// tooling. Investigation showed the finding is WRONG. `scripts/experiment.js` is
// the evidence layer of the mandatory lifecycle, and `runtime.js` calls it on
// both the initial and the resume path:
//
//   runtime.js:32   require('./experiment') -> design, execution, stats, reproducibility
//   runtime.js:270  state.experimentDesign          = experimentDesign.build(root, task)
//   runtime.js:272  state.experimentExecution       = experimentExecution.summary(root)
//   runtime.js:273  state.statisticalOutcome        = statisticalOutcome.analyse(root)
//   runtime.js:274  state.experimentReproducibility = experimentReproducibility.analyse(root)
//   runtime.js:376-380  the same four, on the resume path
//   runtime.js:180-185 renderHandoff() prints them into the agent handoff
//
// So it is part of the runtime/core separation question, but the answer is that
// the CORE legitimately depends on it. This suite records that conclusion as
// executable evidence, so a later reader (or a well-meaning cleanup) cannot
// "fix" the audit finding by deleting a module the runtime needs.
//
// What is locked:
//   P1  runtime.js requires experiment.js directly (it is a real dependency)
//   P2  the four experiment-derived fields are written into persisted state on
//       both the initial and the resume path
//   P3  those fields are rendered into the handoff the agent receives
//   P4  the module is in the runtime payload closure, with its config files
//   P5  every payload script resolves: the closure is complete, not truncated
//
// Run: node --test scripts/test/runtime-payload-boundary.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const runtimeSrc = fs.readFileSync(path.join(SCRIPTS, 'runtime.js'), 'utf8');
const payload = require(path.join(SCRIPTS, 'runtime-payload.js'));
const plan = payload.plan(ROOT);

const base = (p) => path.basename(p);

test('P1: runtime.js depends on experiment.js as a first-class module', () => {
    assert.match(
        runtimeSrc,
        /require\(['"]\.\/experiment['"]\)/,
        'runtime.js must require the experiment module directly',
    );
    // The named exports runtime.js destructures are the contract.
    for (const name of ['design', 'execution', 'stats', 'reproducibility']) {
        assert.ok(new RegExp(name).test(runtimeSrc), `runtime.js must consume the ${name} export`);
    }
});

test('P2: experiment-derived state is written on both the initial and resume path', () => {
    // Four calls before the first `runtime.routed` event, and four again after it:
    // that is the initial path and the resume path respectively.
    const assignments =
        runtimeSrc.match(
            /state\.(experimentDesign|experimentExecution|statisticalOutcome|experimentReproducibility)\s*=/g,
        ) || [];
    assert.equal(
        assignments.length,
        8,
        `expected 4 experiment-derived state writes on each of the two paths, saw ${assignments.length}`,
    );
    for (const field of [
        'experimentDesign',
        'experimentExecution',
        'statisticalOutcome',
        'experimentReproducibility',
    ]) {
        const n = (runtimeSrc.match(new RegExp(`state\\.${field}\\s*=`, 'g')) || []).length;
        assert.equal(n, 2, `${field} must be computed on both the initial and the resume path`);
    }
});

test('P3: the experiment evidence is rendered into the agent handoff', () => {
    for (const label of [
        'Experiment designs',
        'Statistical outcomes',
        'Experiment reproducibility',
        'Experiment execution evidence',
    ]) {
        assert.ok(
            runtimeSrc.includes(label),
            `the handoff must report "${label}", otherwise the runtime computed it for nothing`,
        );
    }
});

test('P4: experiment.js and its config are in the runtime payload closure', () => {
    const scripts = plan.scripts.map(base);
    assert.ok(
        scripts.includes('experiment.js'),
        'experiment.js belongs in the payload: the runtime requires it',
    );
    // Its config files travel with it, or the analyser cannot load its limits.
    const configs = plan.configs.map(base);
    assert.ok(
        configs.some((c) => c.startsWith('experiment-')),
        'the experiment config layer must ship with the payload',
    );
    assert.ok(
        configs.includes('counterfactual-validation-v2.json') ||
            configs.some((c) => c.includes('counterfactual')),
        'the counterfactual validation config must ship with the payload',
    );
});

test('P5: every script in the payload resolves on disk', () => {
    // The payload is a require-closure: a missing file here breaks the installed
    // host at runtime, so the closure is checked as a whole.
    const missing = plan.scripts.filter((p) => !fs.existsSync(path.join(ROOT, 'scripts', base(p))));
    assert.deepEqual(missing, [], 'the payload closure must be complete');
    const missingConfigs = plan.configs.filter(
        (p) => !fs.existsSync(path.join(ROOT, 'config', base(p))),
    );
    assert.deepEqual(missingConfigs, [], 'every payload config must exist');
    assert.equal(
        plan.unknownConfigReads.length,
        0,
        'no unresolvable config read may reach the installed host',
    );
});
