// Parity test: every validator in config/validators.json must also appear in
// the `npm run validate` chain in package.json, and vice versa.
// Zero-dependency, built on Node's built-in node:test.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

const CONFIG_PATH = path.join(__dirname, '../../../config/validators.json');
const PACKAGE_PATH = path.join(__dirname, '../../../package.json');

// Map validator name -> script filename (single source of truth mapping).
const NAME_TO_SCRIPT = {
  'syntax-check': 'syntax-check.js',
  'lint-markdown': 'lint-markdown.js',
  fmcheck: 'fmcheck.js',
  yamlcheck: 'yamlcheck.js',
  simcheck: 'simcheck.js',
  'scan-contract': 'scan-contract.js',
  'content-security': 'content-security.js',
  linkcheck: 'linkcheck.js',
  stylecheck: 'stylecheck.js',
  'workspace-check': 'workspace-check.js',
  'evals-check': 'evals-check.js',
  'evals-staleness': 'evals-staleness.js',
  regression: 'regression.js',
  'dependency-guardrail': 'dependency-guardrail.js',
  'always-on-budget': 'always-on-budget.js',
  'usage-sync-check': 'usage-sync-check.js',
  'consistency-check': 'consistency-check.js',
  'lint-eslint': 'lint-eslint.js',
  'lint-stylelint': 'lint-stylelint.js',
  'format-check': 'format-check.js',
  refscheck: 'refscheck.js',
  'reference-check': 'reference-check.js',
  coverage: 'coverage.js',
  count: 'count.js',
};

function configScripts() {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  const scripts = new Set();
  for (const phase of ['phase1', 'phase2']) {
    for (const name of cfg[phase]) {
      assert.ok(name in NAME_TO_SCRIPT, `Unknown validator ${name} in config/validators.json`);
      scripts.add(NAME_TO_SCRIPT[name]);
    }
  }
  return scripts;
}

test('config/validators.json validators all exist in package.json validate chain', () => {
  const scripts = configScripts();
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, 'utf8'));
  const validateChain = pkg.scripts.validate || '';
  for (const script of scripts) {
    assert.ok(
      validateChain.includes('node scripts/' + script),
      'validator ' + script + ' missing from package.json validate chain',
    );
    assert.ok(
      fs.existsSync(path.join(path.dirname(PACKAGE_PATH), 'scripts', script)),
      'validator script missing on disk: scripts/' + script,
    );
  }
});

test('package.json validate chain validators all exist in config/validators.json', () => {
  const config = configScripts();
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, 'utf8'));
  const validateChain = pkg.scripts.validate || '';
  const chainMatches = validateChain.match(/node scripts\/([\w/.-]+\.js)/g) || [];
  for (const match of chainMatches) {
    const scriptName = match.replace('node scripts/', '');
    assert.ok(
      config.has(scriptName),
      'package.json validate references ' +
        scriptName +
        ' but it is missing from config/validators.json',
    );
  }
});
