#!/usr/bin/env node
// repo-intel.js — deterministic repository intelligence for FAIF v2.
// Usage:
//   node scripts/repo-intel.js [project-root] [--json] [--write]
// Produces facts only; it does not invent project conventions.

const fs = require('fs');
const path = require('path');

let root = path.resolve(
    process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : process.cwd(),
);
const json = process.argv.includes('--json');
const write = process.argv.includes('--write');
const ignored = new Set([
    '.git',
    'node_modules',
    'dist',
    'build',
    '.next',
    '.nuxt',
    'coverage',
    '.turbo',
    '.cache',
    'out',
    '.vercel',
]);
const sourceExt = new Set([
    '.js',
    '.jsx',
    '.ts',
    '.tsx',
    '.mjs',
    '.cjs',
    '.vue',
    '.svelte',
    '.scss',
    '.sass',
    '.css',
    '.html',
]);

function exists(p) {
    return fs.existsSync(path.join(root, p));
}
function readJson(file) {
    try {
        return JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    } catch {
        return null;
    }
}
function versionOf(value) {
    const m = String(value || '').match(/(\d+)(?:\.(\d+))?/);
    return m ? `${m[1]}.${m[2] || '0'}` : null;
}
function depMap(pkg) {
    return { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
}
function detectPackageManager() {
    if (exists('pnpm-lock.yaml')) return 'pnpm';
    if (exists('yarn.lock')) return 'yarn';
    if (exists('package-lock.json')) return 'npm';
    if (exists('bun.lockb') || exists('bun.lock')) return 'bun';
    return null;
}
function listFiles(dir = '.', depth = 4, out = []) {
    if (depth < 0 || out.length >= 5000) return out;
    let entries;
    try {
        entries = fs.readdirSync(path.join(root, dir), { withFileTypes: true });
    } catch {
        return out;
    }
    for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
        if (e.name.startsWith('.') && e.name !== '.eslintrc' && e.name !== '.prettierrc') continue;
        if (ignored.has(e.name)) continue;
        const rel = path.join(dir, e.name).replace(/\\/g, '/');
        if (e.isDirectory()) listFiles(rel, depth - 1, out);
        else out.push(rel);
    }
    return out;
}
function topDirs(files) {
    return [...new Set(files.filter((f) => f.includes('/')).map((f) => f.split('/')[0]))].sort();
}
function findConfig(candidates) {
    return candidates.find(exists) || null;
}
function detectFramework(deps) {
    if (deps.next)
        return { name: 'Next.js', version: versionOf(deps.next), evidence: 'package.json:next' };
    if (deps['@remix-run/react'] || deps['@remix-run/node'])
        return {
            name: 'Remix',
            version: versionOf(deps['@remix-run/react'] || deps['@remix-run/node']),
            evidence: 'package.json:@remix-run/*',
        };
    if (deps.vite && deps.react)
        return {
            name: 'Vite + React',
            version: versionOf(deps.vite),
            evidence: 'package.json:vite+react',
        };
    if (deps.vite && deps.vue)
        return {
            name: 'Vite + Vue',
            version: versionOf(deps.vite),
            evidence: 'package.json:vite+vue',
        };
    if (deps.react)
        return { name: 'React', version: versionOf(deps.react), evidence: 'package.json:react' };
    if (deps.vue)
        return { name: 'Vue', version: versionOf(deps.vue), evidence: 'package.json:vue' };
    if (deps['@angular/core'])
        return {
            name: 'Angular',
            version: versionOf(deps['@angular/core']),
            evidence: 'package.json:@angular/core',
        };
    if (deps.svelte)
        return { name: 'Svelte', version: versionOf(deps.svelte), evidence: 'package.json:svelte' };
    return null;
}
function detectStyling(deps, files) {
    const out = [];
    if (deps.tailwindcss || deps['@tailwindcss/postcss']) out.push('Tailwind');
    if (deps.sass || deps.nodeSass || files.some((f) => /\.(scss|sass)$/.test(f)))
        out.push('SCSS/Sass');
    if (deps['styled-components']) out.push('styled-components');
    if (deps['@emotion/react']) out.push('Emotion');
    if (deps['vanilla-extract']) out.push('vanilla-extract');
    if (files.some((f) => /\.module\.(css|scss|sass)$/.test(f))) out.push('CSS Modules');
    if (files.some((f) => /\.css$/.test(f))) out.push('CSS');
    return [...new Set(out)];
}
function detectState(deps) {
    const map = [
        ['zustand', 'Zustand'],
        ['@reduxjs/toolkit', 'Redux Toolkit'],
        ['redux', 'Redux'],
        ['jotai', 'Jotai'],
        ['valtio', 'Valtio'],
        ['mobx', 'MobX'],
        ['@tanstack/react-query', 'TanStack Query'],
    ];
    return map.filter(([k]) => deps[k]).map(([, v]) => v);
}
function detectTesting(deps, files) {
    const out = [];
    if (deps.vitest || files.some((f) => /vitest\.config/.test(f))) out.push('Vitest');
    if (deps.jest || deps['@jest/globals'] || files.some((f) => /jest\.config/.test(f)))
        out.push('Jest');
    if (deps['@testing-library/react'] || deps['@testing-library/dom']) out.push('Testing Library');
    if (deps.playwright || deps['@playwright/test']) out.push('Playwright');
    if (deps.cypress) out.push('Cypress');
    return out;
}
function detectArchitecture(files) {
    const dirs = topDirs(files);
    const srcDirs = files
        .filter((f) => f.startsWith('src/'))
        .map((f) => f.split('/')[1])
        .filter(Boolean);
    const has = (...names) => names.some((n) => dirs.includes(n) || srcDirs.includes(n));
    let style = 'convention-based';
    if (has('features', 'entities', 'widgets', 'pages', 'shared'))
        style = 'feature-sliced / layered signals';
    else if (has('components', 'hooks', 'services', 'utils', 'lib')) style = 'component + services';
    else if (has('app', 'pages')) style = 'framework routing structure';
    return { style, topLevelDirectories: dirs, srcDirectories: [...new Set(srcDirs)].sort() };
}
function detectAliases(tsconfig) {
    const paths = tsconfig?.compilerOptions?.paths || {};
    return Object.keys(paths).sort();
}
function detectConventions(files, pkg) {
    const counts = { kebab: 0, camel: 0, pascal: 0, snake: 0 };
    for (const f of files.filter((f) => sourceExt.has(path.extname(f)))) {
        const base = path
            .basename(f, path.extname(f))
            .replace(/\.module$/, '')
            .replace(/\.test$/, '')
            .replace(/\.spec$/, '');
        if (/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(base)) counts.kebab++;
        else if (/^[a-z][A-Za-z0-9]*$/.test(base)) counts.camel++;
        else if (/^[A-Z][A-Za-z0-9]*$/.test(base)) counts.pascal++;
        else if (/^[a-z0-9]+(?:_[a-z0-9]+)+$/.test(base)) counts.snake++;
    }
    const dominant =
        Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .find(([, n]) => n > 0)?.[0] || null;
    const tooling = {
        eslint: findConfig([
            'eslint.config.js',
            'eslint.config.mjs',
            'eslint.config.cjs',
            '.eslintrc',
            '.eslintrc.json',
            '.eslintrc.js',
        ]),
        prettier: findConfig([
            'prettier.config.js',
            'prettier.config.cjs',
            '.prettierrc',
            '.prettierrc.json',
        ]),
        stylelint: findConfig([
            'stylelint.config.js',
            'stylelint.config.cjs',
            '.stylelintrc',
            '.stylelintrc.json',
        ]),
        husky: exists('.husky') ? '.husky' : null,
    };
    const qualityScripts = Object.keys(pkg?.scripts || {}).filter((s) =>
        /test|lint|type-?check|format|build/.test(s),
    );
    return { dominantFileNaming: dominant, sampleCounts: counts, tooling, qualityScripts };
}
function detectRoutes(files, framework) {
    const routes = [];
    if (framework?.name?.startsWith('Next.js')) {
        if (
            files.some(
                (f) =>
                    /^app\/.*\/page\.(tsx|ts|jsx|js)$/.test(f) ||
                    /^app\/page\.(tsx|ts|jsx|js)$/.test(f),
            )
        )
            routes.push('App Router');
        if (files.some((f) => /^pages\/.*\.(tsx|ts|jsx|js)$/.test(f))) routes.push('Pages Router');
    }
    if (files.some((f) => /^src\/.*\/routes?\//.test(f) || /^routes?\//.test(f)))
        routes.push('explicit routes directory');
    return [...new Set(routes)];
}
function collect(projectRoot = root) {
    const previousRoot = root;
    root = path.resolve(projectRoot);
    const conventionMiner = require('./conventions');
    const dependencyIntel = require('./dependency-intel');
    const pkg = readJson('package.json') || {};
    const deps = depMap(pkg);
    const files = listFiles();
    const framework = detectFramework(deps);
    const tsconfig = readJson('tsconfig.json');
    return {
        schemaVersion: 1,
        generatedAt: new Date().toISOString(),
        project: {
            name: pkg.name || null,
            packageManager: detectPackageManager(),
            node: pkg.engines?.node || null,
        },
        framework,
        language: {
            typescript: Boolean(tsconfig || deps.typescript),
            version: versionOf(deps.typescript),
            strict: Boolean(tsconfig?.compilerOptions?.strict),
            aliases: detectAliases(tsconfig),
        },
        styling: detectStyling(deps, files),
        state: detectState(deps),
        testing: detectTesting(deps, files),
        routing: detectRoutes(files, framework),
        architecture: detectArchitecture(files),
        conventions: detectConventions(files, pkg),
        dependencies: Object.keys(deps)
            .sort()
            .map((name) => ({
                name,
                version: deps[name],
                major: versionOf(deps[name])?.split('.')[0] || null,
            })),
        conventionMiner: conventionMiner.mine(root),
        dependencyIntelligence: dependencyIntel.analyze(root),
        evidence: {
            filesScanned: files.length,
            configFiles: files
                .filter(
                    (f) =>
                        /(^|\/)(vite|next|nuxt|vitest|jest|playwright|tsconfig|eslint|prettier|tailwind|postcss|stylelint).*\.(js|mjs|cjs|json|ts|mts|cts)$/.test(
                            f,
                        ) || /(^|\/)\.(eslintrc|prettierrc|stylelintrc)/.test(f),
                )
                .slice(0, 200),
        },
    };
}
if (require.main === module) {
    const result = collect();
    if (write) {
        const outDir = path.join(root, '.faif');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(
            path.join(outDir, 'repository-intelligence.json'),
            JSON.stringify(result, null, 2) + '\n',
        );
    }
    if (json) console.log(JSON.stringify(result, null, 2));
    else {
        console.log('FAIF Repository Intelligence');
        console.log(`Project: ${result.project.name || '(unknown)'}`);
        console.log(
            `Framework: ${result.framework ? `${result.framework.name} ${result.framework.version || ''}`.trim() : 'unknown'}`,
        );
        console.log(
            `TypeScript: ${result.language.typescript ? `${result.language.version || ''}${result.language.strict ? ' strict' : ''}`.trim() : 'no'}`,
        );
        console.log(`Styling: ${result.styling.join(', ') || 'unknown'}`);
        console.log(`State: ${result.state.join(', ') || 'unknown'}`);
        console.log(`Testing: ${result.testing.join(', ') || 'unknown'}`);
        console.log(`Routing: ${result.routing.join(', ') || 'unknown'}`);
        console.log(`Architecture: ${result.architecture.style}`);
        console.log(`Naming: ${result.conventions.dominantFileNaming || 'unknown'}`);
        console.log(`Files scanned: ${result.evidence.filesScanned}`);
        if (write) console.log('Wrote .faif/repository-intelligence.json');
    }
}

module.exports = { collect, inspect: collect };
