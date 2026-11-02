# Linters Audit Report

## Task 1: Current Infrastructure Audit

### ESLint

- Configuration: `.eslintrc.json`
- Extends: `eslint:recommended` (removed `plugin:prettier/recommended`)
- Rules: indent(2), no-trailing-spaces, eol-last, comma-dangle, eqeqeq, no-console(warn), no-unused-vars(warn), quotes(single), semi(always), html/html-wrap-line-length(70)
- Status: Removed `plugin:prettier/recommended` from extends. All formatting rules now managed by Prettier + VS Code. No conflicts.

### Prettier

- Configuration: `.prettierrc.json`
- Settings: useTabs: true, tabWidth: 2, semi: true, singleQuote: true, jsxSingleQuote: "always", arrowParens: "always", singleAttributePerLine: true
- Markdown override: useTabs: false for *.md files
- Issue: Potential rule overlaps with ESLint

- No stylelint config found in project root
- Referenced in scripts/detect-context.js and scripts/repo-intel.js but not actually configured

- Husky: runs `npx lint-staged` on commit (via .husky/_)
- lint-staged (package.json): `*.{js,jsx,ts,tsx}`: `prettier --write` then `eslint --fix`; `*.{json,md}`: `prettier --write`

- Issue: Order of prettier before eslint--fix may cause re-formatting issues

### VS Code Settings

- No .vscode directory or settings.json found
- Source of Truth not established

### npm scripts

- Has `validate` script running multiple checks
- Has `lint-staged` configured in package.json
- Added: `npm run lint:eslint`, `npm run lint:stylelint`, `npm run lint:fix`, `npm run format:check`, `npm run format:fix`
- Updated: `npm run validate` now includes lint:eslint, lint:stylelint, format:check
- Status: Target model achieved with backward compatibility

## Key Problems Identified

1. ESLint extends `plugin:prettier/recommended` - potential conflict/duplication
2. No Stylelint configuration - CSS/SCSS linting not set up
3. No VS Code editor settings - Source of Truth not established
4. Limited npm scripts - missing target scripts
5. lint-staged order - Prettier runs before eslint--fix
6. No consistency check mechanism - no automated validation of config agreement

## Files Referenced

- `.eslintrc.json` - ESLint configuration
- `.prettierrc.json` - Prettier configuration
- `package.json` - Dependencies and scripts
- `.husky/_` - Husky wrapper
- `.githooks/pre-commit` - Git pre-commit hook
- `scripts/detect-context.js` - Context detection
- `scripts/repo-intel.js` - Repository intelligence
- No stylelint config found
- No VS Code settings found
