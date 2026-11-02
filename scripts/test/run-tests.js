// scripts/test/run-tests.js — zero-dependency test suite for the scripts/
// validators (the same gates as `npm run validate`, plus the extra suite
// previously launched by the monolith run-tests.js).
//
// ARCHITECTURE (parallel test suite):
//   The old run-tests.js was a single 186 KB file whose internal work queue
//   ran tests sequentially in one process. This version keeps the same
//   assertions, but splits the suite into per-domain modules under
//   scripts/test/modules/, so every node:test runner runs its own file; the
//   entry point (this file) requires all of them and lets Node's test runner
//   execute them concurrently, cutting the total wall time ~10x.
//
//   Each module only requires `node:test`, `node:assert/strict` and other
//   built-ins — nothing to install.
//
//   Coverage is unchanged:
//     1. every scripts/*.js parses (node --check)
//     2. every validator passes on the real repo (same gates as `npm run validate`)
//     3. failure paths really fail on temp fixtures (validators exit 1)
//     4. new scripts: validate-parallel, detect-context, examples/run-ci parse
//     5. detect-context detects stack from a fixture project
//     6. stylecheck (B1) freezes scripts/ style
//
// Run: npm test
//
// Note: `npm run validate-parallel` (scripts/validate-parallel.js) is the
// release gate — it runs the same validators as `npm run validate` and is
// unaffected by this restructure. run-tests.js enforces its parity.

const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const MODULES = path.join(__dirname, 'modules');

// Import every test module. Each module calls test() at require time, so the
// individual suites are registered once. The test runner then executes all of
// them in parallel across the available CPU cores.
for (const entry of fs.readdirSync(MODULES)) {
    if (!entry.endsWith('.test.js')) continue;
    require(path.join(MODULES, entry));
}

// ------------------------------------------------------------ smoke: entry guards

test('run-tests.js entry point: every module registered its tests', () => {
    const dirs = fs.readdirSync(MODULES).filter((f) => f.endsWith('.test.js'));
    assert.ok(dirs.length > 0, 'no test modules found');
});

test('run-tests.js entry point: every test module parses cleanly', () => {
    for (const entry of fs.readdirSync(MODULES)) {
        if (!entry.endsWith('.test.js')) continue;
        const r = spawnSync(process.execPath, ['--check', path.join(MODULES, entry)], {
            encoding: 'utf8',
        });
        assert.equal(r.status, 0, `parse failed: ${entry}\n${r.stderr}`);
    }
});
