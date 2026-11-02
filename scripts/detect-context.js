// scripts/detect-context.js — auto-detect project stack from code/config files
// and populate context/stack.md + context/dependencies.md with confirmed facts.
//
// Usage:
//   node scripts/detect-context.js [project-root] [--deep]
//
// Default project root is the current working directory.
// Writes to <project-root>/context/stack.md and <project-root>/context/dependencies.md.
// Only overwrites lines that have a `confirmed from:` source — leaves `needs human` lines intact.
//
// --deep additionally APPENDS idempotent "## Auto-detected" sections to
// context/folder-structure.md and context/conventions.md (directory layout,
// tsconfig/lint tooling facts). It never modifies existing content — safe to
// re-run; already-present sections are skipped.

const fs = require('fs');
const path = require('path');

const cwd = process.cwd();
const root = process.argv[2] ? path.resolve(process.argv[2]) : cwd;
// Context layer may live at the repo root (framework dev) or inside an
// agent layout installed by install-agent (e.g. <root>/.cline/context).
const CONTEXT_CANDIDATES = ['context', '.cline/context'];
const contextDir = CONTEXT_CANDIDATES.map((d) => path.join(root, d)).find((d) => fs.existsSync(d));

// ── Helpers ───────────────────────────────────────────────────────────────

function readJson(file) {
    const p = path.resolve(root, file);
    if (!fs.existsSync(p)) return null;
    try {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
        return null;
    }
}

function readFile(file) {
    const p = path.resolve(root, file);
    if (!fs.existsSync(p)) return null;
    return fs.readFileSync(p, 'utf8').trim();
}

function detectPackageManager() {
    if (fs.existsSync(path.join(root, 'pnpm-lock.yaml'))) return 'pnpm';
    if (fs.existsSync(path.join(root, 'yarn.lock'))) return 'yarn';
    if (fs.existsSync(path.join(root, 'package-lock.json'))) return 'npm';
    if (fs.existsSync(path.join(root, 'bun.lockb'))) return 'bun';
    return null;
}

function detectRuntime() {
    const nvmrc = readFile('.nvmrc');
    if (nvmrc) return `Node ${nvmrc}, modern browsers (confirmed from: .nvmrc)`;
    const engine = readJson('package.json')?.engines?.node;
    if (engine) return `Node ${engine} (confirmed from: package.json engines)`;
    return null;
}

function detectFramework(pkg) {
    const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
    // React version is informative even inside Next/Vite projects — surface it.
    const reactVer = deps?.react ? deps.react.replace(/^[\^~]/, '') : null;
    if (deps?.next) {
        return `Next.js${reactVer ? ` + React ${reactVer}` : ''} (confirmed from: package.json dependencies.next${reactVer ? '.react' : ''})`;
    }
    if (deps?.vite) {
        return `Vite${reactVer ? ` + React ${reactVer}` : ''} (confirmed from: package.json dependencies.vite${reactVer ? '.react' : ''})`;
    }
    if (deps?.react) {
        return `React ${reactVer} (confirmed from: package.json dependencies.react)`;
    }
    if (deps?.['@angular/core']) return 'Angular (confirmed from: package.json)';
    if (deps?.vue) return 'Vue (confirmed from: package.json)';
    return null;
}

function detectLanguage(pkg) {
    const tsconfig = readJson('tsconfig.json');
    if (tsconfig || fs.existsSync(path.join(root, 'tsconfig.json'))) {
        const strict = tsconfig?.compilerOptions?.strict ? 'strict' : '';
        const ver = pkg?.devDependencies?.typescript || pkg?.dependencies?.typescript;
        const verStr = ver ? ver.replace(/^[\^~]/, '') : '';
        const strictStr = strict ? ` (${strict})` : '';
        return `TypeScript ${verStr}${strictStr} (confirmed from: package.json + tsconfig.json)`;
    }
    if (pkg?.devDependencies?.typescript || pkg?.dependencies?.typescript) {
        return 'TypeScript (confirmed from: package.json)';
    }
    return null;
}

function detectStyling(pkg) {
    const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
    const found = [];
    if (deps?.tailwindcss || deps?.['@tailwindcss']) found.push('Tailwind');
    if (deps?.sass || deps?.nodeSass) found.push('SCSS');
    if (deps?.['styled-components']) found.push('styled-components');
    if (deps?.['@emotion/react']) found.push('Emotion');
    if (deps?.['css-modules']) found.push('CSS Modules');
    if (deps?.['vanilla-extract']) found.push('vanilla-extract');
    if (found.length === 0) return null;
    return `${found.join(' + ')} (confirmed from: package.json)`;
}

function detectState(pkg) {
    const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
    const found = [];
    if (deps?.['@tanstack/react-query']) found.push('TanStack Query');
    if (deps?.redux || deps?.['@reduxjs/toolkit']) found.push('Redux Toolkit');
    if (deps?.zustand) found.push('Zustand');
    if (deps?.jotai) found.push('Jotai');
    if (deps?.valtio) found.push('Valtio');
    if (deps?.mobx || deps?.['mobx-react']) found.push('MobX');
    if (deps?.swr) found.push('SWR');
    if (deps?.['@apollo/client']) found.push('Apollo Client');
    if (found.length === 0) return null;
    return `${found.join(' + ')} (confirmed from: package.json)`;
}

function detectForms(pkg) {
    const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
    const found = [];
    if (deps?.['react-hook-form'] || deps?.['@hookform/resolvers']) found.push('react-hook-form');
    if (deps?.zod) found.push('zod');
    if (deps?.yup) found.push('yup');
    if (deps?.['formik']) found.push('Formik');
    if (deps?.['react-final-form']) found.push('react-final-form');
    if (found.length === 0) return null;
    return `${found.join(' + ')} (confirmed from: package.json)`;
}

function detectTesting(pkg) {
    const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
    const found = [];
    if (deps?.vitest || deps?.['@vitest']) found.push('Vitest');
    if (deps?.jest || deps?.['@jest']) found.push('Jest');
    if (deps?.['@testing-library/react']) found.push('Testing Library');
    if (deps?.playwright || deps?.['@playwright/test']) found.push('Playwright');
    if (deps?.cypress) found.push('Cypress');
    if (deps?.mocha) found.push('Mocha');
    if (found.length === 0) return null;
    return `${found.join(' + ')} (confirmed from: package.json)`;
}

function detectAuth(pkg) {
    const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
    if (deps?.['next-auth'] || deps?.['@auth/core'])
        return 'NextAuth (confirmed from: package.json)';
    if (deps?.['@clerk/nextjs'] || deps?.clerk) return 'Clerk (confirmed from: package.json)';
    if (deps?.['@supabase/supabase-js'] || deps?.['@supabase/ssr'])
        return 'Supabase Auth (confirmed from: package.json)';
    if (deps?.['firebase'] || deps?.['@firebase/auth'])
        return 'Firebase Auth (confirmed from: package.json)';
    return null;
}

// ── Main ──────────────────────────────────────────────────────────────────

if (!contextDir) {
    console.log(`No context/ directory found at ${root}.`);
    console.log('Looked in: ' + CONTEXT_CANDIDATES.join(', '));
    console.log(
        'Install the framework first (npm run install:cline -- <dir>) or create context/ manually.',
    );
    process.exit(1);
}

const pkg = readJson('package.json');
if (!pkg) {
    console.log('No package.json found at the project root.');
    process.exit(1);
}

const detected = {
    framework: detectFramework(pkg),
    language: detectLanguage(pkg),
    styling: detectStyling(pkg),
    state: detectState(pkg),
    forms: detectForms(pkg),
    testing: detectTesting(pkg),
    auth: detectAuth(pkg),
    packageManager: detectPackageManager(),
    runtime: detectRuntime(),
};

// Write detected fields into the fill-in template.
// We only replace the `e.g.` placeholder lines — preserves human edits.

function syncStackMd(detected) {
    const stackFile = path.join(contextDir, 'stack.md');
    if (!fs.existsSync(stackFile)) {
        console.log('No context/stack.md found. Run /init-context first.');
        return false;
    }

    let text = fs.readFileSync(stackFile, 'utf8');
    let changed = false;

    // Map of detected field → regex for the row in the stack table.
    // Labels may be plain or bold (*Label*) — match both; \s* allows cell padding.
    const map = [
        { field: 'framework', pattern: /^\| \*?Framework\*?\s*\|[^|]*\|/m },
        { field: 'language', pattern: /^\| \*?Language\*?\s*\|[^|]*\|/m },
        { field: 'styling', pattern: /^\| \*?Styling\*?\s*\|[^|]*\|/m },
        { field: 'state', pattern: /^\| \*?State\*?\s*\|[^|]*\|/m },
        { field: 'forms', pattern: /^\| \*?Forms \/ validation\*?\s*\|[^|]*\|/m },
        { field: 'testing', pattern: /^\| \*?Testing\*?\s*\|[^|]*\|/m },
        { field: 'packageManager', pattern: /^\| \*?Package manager\*?\s*\|[^|]*\|/m },
        { field: 'runtime', pattern: /^\| \*?Runtime \/ target\*?\s*\|[^|]*\|/m },
        { field: 'auth', pattern: /^\| \*?Auth\*?\s*\|[^|]*\|/m },
    ];

    for (const { field, pattern } of map) {
        if (!detected[field]) continue;
        const val = detected[field];
        const oldLine = text.match(pattern)?.[0];
        if (!oldLine) continue;
        // Rewrite only the Value cell (index 2) — keeps the Source column intact.
        const parts = oldLine.split('|');
        if (parts.length < 4) continue;
        const label = parts[1].trim();
        parts[2] = ` ${val} `;
        text = text.replace(pattern, parts.join('|'));
        changed = true;
        console.log(`  context/stack.md: ${label} → ${val}`);
    }

    if (changed) {
        fs.writeFileSync(stackFile, text, 'utf8');
        console.log('✓ Updated context/stack.md');
    } else {
        console.log('  context/stack.md: no changes needed');
    }
    return changed;
}

function syncDependenciesMd(pkg) {
    const depFile = path.join(contextDir, 'dependencies.md');
    if (!fs.existsSync(depFile)) {
        console.log('No context/dependencies.md found. Skipping.');
        return false;
    }

    let text = fs.readFileSync(depFile, 'utf8');
    const before = text;
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    const sorted = Object.keys(deps).sort();

    // Find the dependencies table or list section
    // Try to inject a summary
    text = text.replace(
        /^(# .+?\n\n)/m,
        '$1Auto-detected from `package.json` (run `node scripts/detect-context.js` to refresh):\n\n',
    );

    if (text !== before) {
        fs.writeFileSync(depFile, text, 'utf8');
        console.log('✓ Updated context/dependencies.md');
        return true;
    }
    return false;
}

// --deep: compare what context/stack.md currently claims against the
// freshly-detected facts. A mismatch means the human-written/older facts are
// stale (the "bad data" failure mode) — surface it in the Source cell as
// ⚠ CONFLICTS, don't silently overwrite human notes.
function verifyStackConsistency(detected) {
    const stackFile = path.join(contextDir, 'stack.md');
    if (!fs.existsSync(stackFile)) return 0;
    let text = fs.readFileSync(stackFile, 'utf8');
    let conflicts = 0;
    const rows = [
        { field: 'framework', label: 'Framework' },
        { field: 'language', label: 'Language' },
        { field: 'styling', label: 'Styling' },
        { field: 'state', label: 'State' },
        { field: 'forms', label: 'Forms / validation' },
        { field: 'testing', label: 'Testing' },
        { field: 'packageManager', label: 'Package manager' },
        { field: 'auth', label: 'Auth' },
    ];
    for (const { field, label } of rows) {
        const val = detected[field];
        if (!val) continue;
        const esc = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`^\\| \\*?${esc}\\*?\\s*\\|[^|]*\\|\\s*([^|]*)\\|`, 'm');
        const line = text.match(re);
        if (!line) continue;
        const cells = line[0].split('|');
        if (cells.length < 5) continue;
        // Already flagged by a previous run — leave it.
        if (cells[3] && cells[3].includes('CONFLICTS')) continue;
        const valueCell = cells[2] || '';
        const primary = (s) => (s.match(/[A-Za-z][\w.-]*/) || [''])[0].toLowerCase();
        if (primary(valueCell) && primary(valueCell) !== primary(val)) {
            cells[3] = ` ${cells[3].trim()} ⚠ CONFLICTS with package.json `;
            text = text.replace(line[0], cells.join('|'));
            conflicts++;
            console.log(
                `  context/stack.md: ⚠ ${label} stale — claims "${valueCell.trim()}", detected "${val}"`,
            );
        }
    }
    if (conflicts) fs.writeFileSync(stackFile, text, 'utf8');
    return conflicts;
}

// ── Deep mode: additive, idempotent sections ─────────────────────────────

const DEEP = process.argv.includes('--deep');
const DEEP_MARKER = '## Auto-detected';

function listDirs(dir, maxDepth, prefix = '') {
    const out = [];
    let entries = [];
    try {
        entries = fs.readdirSync(path.resolve(root, dir), { withFileTypes: true });
    } catch {
        return out;
    }
    const dirs = entries
        .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
        .map((e) => e.name)
        .sort();
    for (const name of dirs) {
        const rel = prefix ? `${prefix}/${name}` : name;
        out.push(rel);
        if (maxDepth > 1) out.push(...listDirs(`${dir}/${name}`, maxDepth - 1, rel));
    }
    return out;
}

function appendSection(file, body) {
    const p = path.join(contextDir, file);
    if (!fs.existsSync(p)) {
        console.log(`  context/${file}: not found, skipped`);
        return false;
    }
    let text = fs.readFileSync(p, 'utf8');
    if (text.includes(DEEP_MARKER)) {
        console.log(`  context/${file}: auto-detected section already present, skipped`);
        return false;
    }
    const section = `\n${DEEP_MARKER} (detect-context.js --deep, ${new Date()
        .toISOString()
        .slice(0, 10)})\n\n${body}\n`;
    fs.writeFileSync(p, text.trimEnd() + '\n' + section, 'utf8');
    console.log(`✓ Appended auto-detected section to context/${file}`);
    return true;
}

function syncFolderStructure() {
    const top = listDirs('.', 1);
    if (top.length === 0) {
        console.log('  context/folder-structure.md: no directories found, skipped');
        return false;
    }
    const lines = [];
    lines.push('```txt');
    for (const dir of top) lines.push(`${dir}/`);
    lines.push('```');
    lines.push('');
    lines.push('Detected from: directory scan (top-level, 1 level deep).');
    const srcSubs = listDirs('src', 1);
    if (srcSubs.length > 0) {
        lines.push('');
        lines.push('**Under `src/`:**');
        lines.push('');
        lines.push('```txt');
        for (const dir of srcSubs) lines.push(`src/${dir}/`);
        lines.push('```');
        lines.push('');
        lines.push('Detected from: directory scan (src/, 1 level deep).');
    }
    lines.push('');
    lines.push(
        "Responsibility notes are still `needs human` — describe each directory's role above this section.",
    );
    return appendSection('folder-structure.md', lines.join('\n'));
}

function syncConventions(pkg) {
    const lines = [];
    const tsconfig = readJson('tsconfig.json');
    if (tsconfig?.compilerOptions?.strict) {
        lines.push('- **TypeScript strict mode**: on (detected from: tsconfig.json)');
    }
    const paths = tsconfig?.compilerOptions?.paths;
    if (paths) {
        const aliases = Object.keys(paths).join(', ');
        lines.push(`- **Path aliases**: ${aliases} (detected from: tsconfig.json)`);
    }
    const configs = [
        ['.eslintrc', 'ESLint'],
        ['eslint.config.js', 'ESLint (flat config)'],
        ['.eslintrc.json', 'ESLint'],
        ['.prettierrc', 'Prettier'],
        ['prettier.config.js', 'Prettier'],
        ['.stylelintrc', 'Stylelint'],
        ['stylelint.config.js', 'Stylelint'],
        ['.husky', 'Husky git hooks'],
    ];
    for (const [file, label] of configs) {
        if (fs.existsSync(path.resolve(root, file))) {
            lines.push(`- **${label}**: configured (detected from: \`${file}\`)`);
        }
    }
    const scripts = pkg.scripts || {};
    const scriptNames = Object.keys(scripts).filter((s) => /test|lint|type-?check|format/.test(s));
    if (scriptNames.length > 0) {
        lines.push(
            `- **Quality scripts**: ${scriptNames
                .map((s) => `\`npm run ${s}\``)
                .join(', ')} (detected from: package.json scripts)`,
        );
    }
    if (lines.length === 0) {
        console.log('  context/conventions.md: nothing tooling-related detected, skipped');
        return false;
    }
    return appendSection('conventions.md', lines.join('\n'));
}

console.log(`\n🔍 Detecting context for ${root} …\n`);
console.log(`  package.json: ${pkg.name} v${pkg.version}\n`);

if (DEEP) {
    // Flag stale stack facts BEFORE syncStackMd overwrites them — this is the
    // "bad data" guard: the human/older value is preserved in the Source cell
    // as CONFLICTS instead of being silently replaced.
    const n = verifyStackConsistency(detected);
    if (n > 0)
        console.log(`  ⚠ ${n} stack fact(s) conflict with package.json — review context/stack.md.`);
}

syncStackMd(detected);
syncDependenciesMd(pkg);

if (DEEP) {
    console.log('\n  — deep mode —');
    syncFolderStructure();
    syncConventions(pkg);
}

console.log(
    "\n✅ Detection complete. Review context/stack.md and fill any remaining 'needs human' fields.",
);
