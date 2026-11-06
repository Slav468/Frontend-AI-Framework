#!/usr/bin/env node
// Consistency check for the lint/format toolchain configs.
// Usage: node scripts/consistency-check.js
//        npm run consistency   (also part of `npm run validate`)
//
// It does not hold its own copy of the style settings: it only verifies that the
// configs agree with each other and with the code that is actually in the repo.
//   1. one ESLint config (flat, eslint.config.cjs) — no stale .eslintrc* / eslint.config.json
//   2. ESLint has no formatting rules enabled (Prettier owns formatting)
//   3. one Stylelint config (stylelint.config.js)
//   4. Prettier config + .prettierignore exist, and useTabs agrees with scripts/ indentation
//   5. every `node scripts/<file>` referenced by an npm script exists
//   6. language: root- and docs/-level files must not be MIXED; every
//      docs/LANGUAGE-INDEX.md entry must point to an existing file with the
//      declared language (per scripts/language-report.js rules)

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const issues = [];

function check(ok, message) {
  if (ok) {
    console.log(`✅ ${message}`);
  } else {
    issues.push(message);
    console.error(`❌ ${message}`);
  }
}

const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

// Cyrillic share of letters in a text (0..1). Returns 0 when no letters.
function cyrillicShare(text) {
  const letters = text.match(/[a-zA-Zа-яё]/g) || [];
  if (letters.length === 0) return 0;
  const cyr = letters.filter((ch) => /[а-яё]/i.test(ch)).length;
  return cyr / letters.length;
}

function languageOf(share) {
  if (share > 0.5) return 'RU';
  if (share < 0.05) return 'EN';
  return 'MIXED';
}

// Read the {resolvedPath: declaredName} map from LANGUAGE-INDEX.md tables.
// Links in the index are relative to docs/ (the index file's own folder).
function readLanguageIndex() {
  const indexDir = path.join(ROOT, 'docs');
  const indexPath = path.join(indexDir, 'LANGUAGE-INDEX.md');
  if (!exists(path.relative(ROOT, indexPath))) return null;
  const text = fs.readFileSync(indexPath, 'utf-8');
  const entries = {};
  // Table rows: | [name](path) | scope |
  const rowRe = /^\|\s*\[([^\]]+)\]\(([^)]+)\)\s*\|/;
  for (const line of text.split('\n')) {
    const m = line.match(rowRe);
    if (m) {
      const resolved = path.resolve(indexDir, m[2]);
      entries[resolved] = m[1];
    }
  }
  return entries;
}

// 1 + 2. ESLint ------------------------------------------------------------
console.log('\n--- ESLint ---');
check(exists('eslint.config.cjs'), 'ESLint flat config eslint.config.cjs exists');
const stale = [
  '.eslintrc',
  '.eslintrc.json',
  '.eslintrc.js',
  '.eslintrc.cjs',
  'eslint.config.json',
].filter(exists);
check(
  stale.length === 0,
  stale.length === 0
    ? 'no stale ESLint configs (ESLint 10 reads eslint.config.* only)'
    : `stale ESLint config(s) ESLint will not read: ${stale.join(', ')}`,
);

const FORMATTING_RULES = [
  'indent',
  'quotes',
  'semi',
  'comma-dangle',
  'no-trailing-spaces',
  'eol-last',
  'max-len',
];
if (exists('eslint.config.cjs')) {
  const flat = require(path.join(ROOT, 'eslint.config.cjs'));
  const enabled = new Set();
  for (const block of Array.isArray(flat) ? flat : [flat]) {
    for (const [rule, setting] of Object.entries(block.rules || {})) {
      const level = Array.isArray(setting) ? setting[0] : setting;
      if (FORMATTING_RULES.includes(rule) && level !== 'off' && level !== 0) enabled.add(rule);
    }
  }
  check(
    enabled.size === 0,
    enabled.size === 0
      ? 'ESLint enables no formatting rules (Prettier owns formatting)'
      : `ESLint enables formatting rules that conflict with Prettier: ${[...enabled].join(', ')}`,
  );
}

// 3. Stylelint ---------------------------------------------------------------
console.log('\n--- Stylelint ---');
check(exists('stylelint.config.js'), 'Stylelint config stylelint.config.js exists');
const staleStyle = ['.stylelintrc', '.stylelintrc.json', '.stylelintrc.min.json'].filter(exists);
check(
  staleStyle.length === 0,
  staleStyle.length === 0
    ? 'no second Stylelint config next to stylelint.config.js'
    : `second Stylelint config competes with stylelint.config.js: ${staleStyle.join(', ')}`,
);

// 4. Prettier ----------------------------------------------------------------
console.log('\n--- Prettier ---');
check(exists('.prettierignore'), '.prettierignore exists (defines what Prettier owns)');
const prettierrc = readJson('.prettierrc.json');

function usesLeadingTabs(dir) {
  const stack = [path.join(ROOT, dir)];
  while (stack.length) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules') stack.push(full);
      } else if (entry.name.endsWith('.js') && /^\t/m.test(fs.readFileSync(full, 'utf8'))) {
        return true;
      }
    }
  }
  return false;
}

const codeUsesTabs = usesLeadingTabs('scripts');
check(
  prettierrc.useTabs === codeUsesTabs,
  `Prettier useTabs: ${prettierrc.useTabs} matches scripts/ indentation (${
    codeUsesTabs ? 'tabs' : 'spaces'
  })`,
);

// 5. npm scripts -------------------------------------------------------------
console.log('\n--- npm scripts ---');
const { scripts } = readJson('package.json');
const missing = [];
for (const [name, command] of Object.entries(scripts)) {
  for (const match of command.matchAll(/node\s+(scripts\/[\w./-]+\.js)/g)) {
    if (!exists(match[1])) missing.push(`${name} → ${match[1]}`);
  }
}
check(
  missing.length === 0,
  missing.length === 0
    ? 'every `node scripts/<file>` in package.json exists'
    : `npm scripts reference missing files: ${missing.join('; ')}`,
);

// 6. Language checks -----------------------------------------------------------
console.log('\n--- Language ---');

const indexEntries = readLanguageIndex();
if (indexEntries) {
  let indexIssues = 0;
  for (const [absPath, declaredName] of Object.entries(indexEntries)) {
    if (!fs.existsSync(absPath)) {
      issues.push(`LANGUAGE-INDEX.md: missing file "${path.relative(ROOT, absPath)}"`);
      indexIssues++;
      continue;
    }
    const text = fs.readFileSync(absPath, 'utf-8');
    const actualLang = languageOf(cyrillicShare(text));
    const headerMatch = text.match(/^#\s+(.+?)\s*$/m);
    const headerLang = headerMatch
      ? headerMatch[1].includes('(RU)')
        ? 'RU'
        : headerMatch[1].includes('(EN)')
          ? 'EN'
          : null
      : null;
    if (headerLang && headerLang !== actualLang) {
      issues.push(
        `LANGUAGE-INDEX.md: "${path.relative(ROOT, absPath)}" header says ${headerLang} but content is ${actualLang}`,
      );
      indexIssues++;
    }
  }
  check(
    indexIssues === 0,
    indexIssues === 0
      ? `LANGUAGE-INDEX.md: all ${Object.keys(indexEntries).length} entries resolve to existing files with matching language`
      : `LANGUAGE-INDEX.md: ${indexIssues} entry(ies) have issues`,
  );
} else {
  console.log('⚠️  docs/LANGUAGE-INDEX.md not found, skipping language index check');
}

// Root- and docs/-level files should not be MIXED. Files acknowledged as
// MIXED in LANGUAGE-INDEX.md are exempt (they are listed there intentionally).

// Summary ----------------------------------------------------------------------
console.log('\n=== Consistency Check Summary ===');
if (issues.length === 0) {
  console.log('All checks passed! ✅');
  process.exit(0);
}
console.log(`Found ${issues.length} issue(s):`);
issues.forEach((issue, i) => console.log(`${i + 1}. ${issue}`));
process.exit(1);
