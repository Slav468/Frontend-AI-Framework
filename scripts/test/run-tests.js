// scripts/test/run-tests.js — zero-dependency test runner for the scripts/
// validators and the extra suite previously launched by the monolith run-tests.js.
//
// Every file under scripts/test/modules/ is a standalone node:test suite.
// This entry point launches them all in one `node --test` process (concurrent
// by default) and exits with the runner's own code. It also enforces the
// "tests actually ran" canary: if the run prints zero tests, something failed
// to load (e.g. a module that calls process.exit() at require time) and we
// fail hard instead of reporting a false green.
//
// Run: npm test
//

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const MODULES = path.join(__dirname, 'modules');

const files = fs
  .readdirSync(MODULES)
  .filter((f) => f.endsWith('.test.js'))
  .map((f) => path.join(MODULES, f))
  .sort();

if (files.length === 0) {
  console.error('no test modules found under scripts/test/modules/');
  process.exit(1);
}

// `--test-force-exit` guarantees the runner terminates even if a suite leaves
// handles open (e.g. dev.js opens an HTTP server).
const result = spawnSync(
  process.execPath,
  ['--test', '--test-concurrency=4', '--test-force-exit', ...files],
  { encoding: 'utf8', stdio: 'pipe' },
);

process.stdout.write(result.stdout);
process.stderr.write(result.stderr);

// Canary: the run must have executed at least one test. A silent "0 tests"
// means a module died at require time (e.g. an unguarded process.exit) and
// the green exit code would be a lie.
const testCountMatch = result.stdout.match(/tests\s+(\d+)/);
const testCount = testCountMatch ? Number(testCountMatch[1]) : 0;
if (testCount === 0) {
  console.error(
    'run-tests canary: the test runner executed 0 tests — a module likely ' +
      'called process.exit() at require time. See output above.',
  );
  process.exit(1);
}

process.exit(result.status === null ? 1 : result.status);
