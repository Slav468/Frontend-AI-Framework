#!/usr/bin/env node
// Consistency check script
// Usage: node scripts/consistency-check.js
//        npm run validate (includes check)

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ISSUES = [];

function check(condition, message) {
    if (!condition) {
        ISSUES.push(message);
        console.error(`❌ ${message}`);
    } else {
        console.log(`✅ ${message}`);
    }
}

// 1. Check ESLint config doesn't extend plugin:prettier/recommended
console.log('\n--- ESLint + Prettier Consistency ---');
const eslintrc = JSON.parse(fs.readFileSync(path.join(ROOT, '.eslintrc.json'), 'utf8'));
const hasPluginPreamble =
    eslintrc.extends && eslintrc.extends.includes('plugin:prettier/recommended');
check(!hasPluginPreamble, 'ESLint does not extend plugin:prettier/recommended');

// 2. Check Stylelint config exists
console.log('\n--- Stylelint Configuration ---');
const stylelintExists = fs.existsSync(path.join(ROOT, '.stylelintrc.json'));
check(stylelintExists, 'Stylelint config .stylelintrc.json exists');

// 3. Check npm scripts reference existing files
console.log('\n--- npm Scripts Validation ---');
const packageJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const scriptChecks = [
    ['lint:eslint', 'node scripts/lint-eslint.js'],
    ['lint:stylelint', 'node scripts/lint-stylelint.js'],
    ['format:check', 'node scripts/format-check.js'],
    ['format:fix', 'node scripts/format-fix.js'],
];

scriptChecks.forEach(([scriptName, scriptPath]) => {
    const scriptExists = fs.existsSync(path.join(ROOT, scriptPath));
    check(scriptExists, `${scriptName} → ${scriptPath} exists`);
});

// 4. Check .prettierrc.json has expected settings
console.log('\n--- Prettier Configuration ---');
const prettierrc = JSON.parse(fs.readFileSync(path.join(ROOT, '.prettierrc.json'), 'utf8'));
check(prettierrc.useTabs === true, `Prettier useTabs: ${prettierrc.useTabs} (expected true)`);
check(
    prettierrc.singleQuote === true,
    `Prettier singleQuote: ${prettierrc.singleQuote} (expected true)`,
);
check(prettierrc.semi === true, `Prettier semi: ${prettierrc.semi} (expected true)`);
check(
    prettierrc.arrowParens === 'always',
    `Prettier arrowParens: ${prettierrc.arrowParens} (expected "always")`,
);

// 5. Check key rules in ESLint are consistent with Prettier
console.log('\n--- ESLint Rules Consistency ---');
const esLintRules = eslintrc.rules;
check(
    esLintRules.quotes?.[1] === 'single',
    `ESLint quotes rule: ${esLintRules.quotes?.[1]} (expected "single")`,
);
check(
    esLintRules.semi?.[1] === 'always',
    `ESLint semi rule: ${esLintRules.semi?.[1]} (expected "always")`,
);

// Summary
console.log('\n=== Consistency Check Summary ===');
if (ISSUES.length === 0) {
    console.log('All checks passed! ✅');
    process.exit(0);
} else {
    console.log(`\nFound ${ISSUES.length} issue(s):`);
    ISSUES.forEach((issue, i) => {
        console.log(`${i + 1}. ${issue}`);
    });
    process.exit(1);
}
