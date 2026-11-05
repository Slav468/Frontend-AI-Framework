// Parity test: every validator in scripts/validate-parallel.js VALIDATORS must
// also appear in the `npm run validate` chain in package.json, and vice versa.
// Zero-dependency, built on Node's built-in node:test.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

const VALIDATORS_PATH = path.join(__dirname, '../../validate-parallel.js');
const PACKAGE_PATH = path.join(__dirname, '../../../package.json');

test('validate-parallel VALIDATORS all exist in package.json validate chain', () => {
  const v = require(VALIDATORS_PATH);
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, 'utf8'));
  const validateChain = pkg.scripts.validate || '';
  for (const entry of v.VALIDATORS) {
    const scriptName = entry.script.replace('.js', '');
    assert.ok(
      validateChain.includes(`node scripts/${scriptName}`),
      `validator ${entry.name} (scripts/${entry.script}) missing from package.json validate chain`,
    );
  }
});

test('package.json validate chain validators all exist in validate-parallel VALIDATORS', () => {
  const v = require(VALIDATORS_PATH);
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, 'utf8'));
  const validateChain = pkg.scripts.validate || '';
  const validatorScripts = new Set(v.VALIDATORS.map((e) => e.script));
  const sequentialScripts = new Set(v.SEQUENTIAL.map((e) => e.script));
  const allValidatorScripts = new Set([...validatorScripts, ...sequentialScripts]);

  // Extract script names from the validate chain: "node scripts/X.js && ..."
  const chainMatches = validateChain.match(/node scripts\/([\w/.-]+\.js)/g) || [];
  for (const match of chainMatches) {
    const scriptName = match.replace('node scripts/', '');
    assert.ok(
      allValidatorScripts.has(scriptName),
      `package.json validate references ${scriptName} but it is missing from validate-parallel.js`,
    );
  }
});
