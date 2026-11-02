'use strict';
// smoke.js — the project's own test command.
//
// It is a regression check, not the task check: it passes in the fixture's initial
// state and must keep passing after any task. It exists so the FAIF variant's
// verification has a real project gate to run, exactly as the baseline developer
// would have one. Task completion is decided separately by `node gate.js <id>`,
// which is the only thing the benchmark compares.

const path = require('path');
const assert = require('assert');

const load = (rel) => require(path.join(__dirname, rel));

const modules = [
    ['src/lib/cart.js', ['cartTotal']],
    ['src/lib/counter.js', ['createCounter']],
    ['src/lib/slug.js', ['slugify']],
    ['src/lib/format.js', []],
];

for (const [rel, exports] of modules) {
    const mod = load(rel);
    for (const name of exports) {
        assert.strictEqual(typeof mod[name], 'function', `${rel} must export ${name}()`);
    }
}

for (const rel of ['src/components/Badge.tsx', 'src/components/PriceTag.tsx', 'tsconfig.json']) {
    assert.ok(require('fs').existsSync(path.join(__dirname, rel)), `${rel} must still exist`);
}

console.log(`smoke: OK (${modules.length} modules load, 2 components present)`);
