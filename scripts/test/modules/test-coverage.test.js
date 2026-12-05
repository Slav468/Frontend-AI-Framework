// scripts/test/modules/test-coverage.test.js
// Every *.test.js under scripts/test/ must be run by exactly one of the two npm
// scripts that execute tests:
//   npm test                 -> scripts/test/run-tests.js -> scripts/test/modules/*.test.js
//   npm run test:integration -> node --test scripts/test/*.test.js
// A file outside both sets (a nested folder, a renamed script) stays green by
// omission: it never runs in CI, and a failure in it goes unnoticed. That is
// how two document-consistency tests stayed red while every gate reported PASS.
// Zero-dependency, built on Node's built-in `node:test`.
const { assert, fs, path, test, ROOT, SCRIPTS } = require('./helpers.js');

const TEST_ROOT = path.join(SCRIPTS, 'test');

function directTests(dir) {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.test.js'))
    .map((f) => path.join(dir, f))
    .sort();
}

function allTests(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) allTests(full, out);
    else if (entry.name.endsWith('.test.js')) out.push(full);
  }
  return out.sort();
}

const rel = (file) => path.relative(TEST_ROOT, file).split(path.sep).join('/');
const unit = directTests(path.join(TEST_ROOT, 'modules'));
const integration = directTests(TEST_ROOT);
const reached = new Set([...unit, ...integration]);

test('both test sets exist and are disjoint', () => {
  assert.ok(unit.length > 0, 'no unit suites under scripts/test/modules/');
  assert.ok(integration.length > 0, 'no suites directly under scripts/test/');
  const both = unit.filter((f) => integration.includes(f));
  assert.deepEqual(both, [], 'a suite must not run twice');
});

test('every scripts/test/**/*.test.js is run by npm test or npm run test:integration', () => {
  const all = allTests(TEST_ROOT);
  assert.ok(all.length > 0, 'expected at least one test file under scripts/test/');
  const unreached = all.filter((f) => !reached.has(f)).map(rel);
  assert.deepEqual(
    unreached,
    [],
    'test file(s) no npm script runs — move them to scripts/test/modules/ (npm test) ' +
      'or scripts/test/ (npm run test:integration): ' +
      unreached.join(', '),
  );
});

test('the two npm scripts still point at those two sets', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.test, 'node scripts/test/run-tests.js');
  assert.match(
    pkg.scripts['test:integration'],
    /\bscripts\/test\/\*\.test\.js\s*$/,
    'test:integration must run the suites directly under scripts/test/',
  );
  const runner = fs.readFileSync(path.join(TEST_ROOT, 'run-tests.js'), 'utf8');
  assert.match(
    runner,
    /const MODULES = path\.join\(__dirname, 'modules'\)/,
    'run-tests.js must read scripts/test/modules/',
  );
});

// Correct npm scripts are not enough: the workflow has to call them. The unit
// step was once replaced — not followed — by the integration step, and CI
// stayed green with the unit suite no longer running in it: this file only
// checks that a script exists for every suite, not that CI executes it.
const WORKFLOW = path.join(ROOT, '.github', 'workflows', 'validate.yml');

// One { command, cwd } per `run:` line; cwd is the step's working-directory.
function ciCommands(workflow) {
  const commands = [];
  let cwd = null;
  for (const line of workflow.split(/\r?\n/)) {
    if (/^\s*- (name|uses):/.test(line)) cwd = null;
    const dir = /^\s*working-directory:\s*(\S+)/.exec(line);
    if (dir) cwd = dir[1];
    const run = /^\s*run:\s*(.+?)\s*$/.exec(line);
    if (run) commands.push({ command: run[1].replace(/^['"]|['"]$/g, ''), cwd });
  }
  return commands;
}

test('the CI workflow runs both npm scripts', () => {
  const commands = ciCommands(fs.readFileSync(WORKFLOW, 'utf8'));
  for (const script of ['test', 'test:integration']) {
    const invocation = script === 'test' ? 'npm test' : `npm run ${script}`;
    const inRoot = commands.filter((c) => c.command === invocation && !c.cwd);
    assert.ok(
      inRoot.length > 0,
      `no step of .github/workflows/validate.yml runs "${invocation}" in the repository ` +
        'root: the suites exist, but CI never executes them',
    );
  }
});
