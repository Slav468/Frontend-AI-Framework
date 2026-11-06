// Parity test: every validator in scripts/validate-parallel.js VALIDATORS must
// also appear in the `npm run validate` chain in package.json, and vice versa.
// Zero-dependency, built on Node's built-in node:test.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

const VALIDATORS_PATH = path.join(__dirname, '../../validate-parallel.js');
const PACKAGE_PATH = path.join(__dirname, '../../../package.json');

// Extract array from source instead of requiring the module,
// to avoid running the full validation when loading the test.
function extractArray(filePath, arrayName) {
  const content = fs.readFileSync(filePath, 'utf8');
  const match = content.match(new RegExp('const ' + arrayName + ' = [(' + '\\s' + '\\S' + ']*?];'));
  if (!match) throw new Error('Could not find ' + arrayName + ' array in validate-parallel.js');
  const scriptRegex = /script:\s*['"`]([^'"`]+)['"`]/g;
  const scripts = [];
  let m;
  while ((m = scriptRegex.exec(match[0])) !== null) {
    scripts.push(m[1]);
  }
  return JSON.parse('[' + scripts.map((s) => '"' + s + '"').join(',') + ']');
}

test('validate-parallel VALIDATORS all exist in package.json validate chain', () => {
  const validators = extractArray(VALIDATORS_PATH, 'VALIDATORS');
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, 'utf8'));
  const validateChain = pkg.scripts.validate || '';
  for (const entry of validators) {
    const scriptName = entry.replace('.js', '');
    assert.ok(
      validateChain.includes('node scripts/' + scriptName),
      'validator ' +
        scriptName +
        ' (scripts/' +
        entry +
        ') missing from package.json validate chain',
    );
  }
});

test('package.json validate chain validators all exist in validate-parallel VALIDATORS', () => {
  const validators = extractArray(VALIDATORS_PATH, 'VALIDATORS');
  const sequential = extractArray(VALIDATORS_PATH, 'SEQUENTIAL');
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, 'utf8'));
  const validateChain = pkg.scripts.validate || '';
  const allValidatorScripts = new Set([...validators, ...sequential]);
  const chainMatches = validateChain.match(/node scripts\/([\w/.-]+\.js)/g) || [];
  for (const match of chainMatches) {
    const scriptName = match.replace('node scripts/', '');
    assert.ok(
      allValidatorScripts.has(scriptName),
      'package.json validate references ' +
        scriptName +
        ' but it is missing from validate-parallel.js',
    );
  }
});
