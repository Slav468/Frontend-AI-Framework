#!/usr/bin/env node
// FAIF Dependency Intelligence v2.8 — resolved-version and compatibility evidence.
const fs = require('fs');
const path = require('path');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'config', 'dependencies-v2.json'), 'utf8'),
);
// The technology baseline is canonical for *what is tracked*. dependencies-v2
// stays the fallback so older installs (no baseline on disk) keep working.
// Read as a file, not through version-resolver: that module already requires
// this one, and a require cycle would leave exports undefined.
function readBaseline() {
    for (const candidate of [
        path.join(__dirname, '..', 'config', 'technology-baseline.json'),
        path.join(process.cwd(), 'config', 'technology-baseline.json'),
    ]) {
        if (!fs.existsSync(candidate)) continue;
        try {
            return JSON.parse(fs.readFileSync(candidate, 'utf8'));
        } catch (err) {
            /* unreadable baseline -> fallback */
        }
    }
    return null;
}
const BASELINE = readBaseline();
const TRACKED =
    BASELINE && BASELINE.technologies ? Object.keys(BASELINE.technologies) : CONFIG.trackedPackages;
function readJson(p) {
    try {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
        return null;
    }
}
function major(v) {
    const m = String(v || '').match(/(?:^|[^0-9])(\d+)(?:\.|$)/);
    return m ? Number(m[1]) : null;
}
function manifest(root) {
    return readJson(path.join(root, 'package.json')) || {};
}
function direct(pkg) {
    return {
        ...(pkg.dependencies || {}),
        ...(pkg.devDependencies || {}),
        ...(pkg.peerDependencies || {}),
    };
}
function lockVersions(root) {
    const npm = readJson(path.join(root, 'package-lock.json'));
    if (npm?.packages) {
        const out = {};
        for (const [key, val] of Object.entries(npm.packages)) {
            if (key.startsWith('node_modules/') && val?.version) out[key.slice(13)] = val.version;
        }
        return { type: 'npm', resolved: out };
    }
    if (npm?.dependencies) {
        const out = {};
        for (const [k, v] of Object.entries(npm.dependencies)) {
            if (v?.version) out[k] = v.version;
        }
        return { type: 'npm', resolved: out };
    }
    if (fs.existsSync(path.join(root, 'pnpm-lock.yaml'))) {
        const text = fs.readFileSync(path.join(root, 'pnpm-lock.yaml'), 'utf8');
        const out = {};
        for (const name of TRACKED) {
            const rx = new RegExp(
                `(?:^|\\n)\\s*${name.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}[^\\n]*?:\\s*([^\\n]+)`,
            );
            const m = text.match(rx);
            if (m) out[name] = String(m[1]).split(' ')[0].replace(/^v/, '');
        }
        return { type: 'pnpm', resolved: out };
    }
    if (fs.existsSync(path.join(root, 'yarn.lock')))
        return {
            type: 'yarn',
            resolved: {},
            note: 'Yarn lock parsing is intentionally conservative; manifest ranges remain authoritative evidence.',
        };
    if (fs.existsSync(path.join(root, 'bun.lockb')) || fs.existsSync(path.join(root, 'bun.lock')))
        return {
            type: 'bun',
            resolved: {},
            note: 'Bun lock parsing is intentionally conservative; manifest ranges remain authoritative evidence.',
        };
    return { type: null, resolved: {} };
}
function analyze(root) {
    const pkg = manifest(root),
        deps = direct(pkg),
        lock = lockVersions(root);
    const tracked = {};
    for (const name of TRACKED) {
        if (deps[name])
            tracked[name] = {
                declared: deps[name],
                declaredMajor: major(deps[name]),
                resolved: lock.resolved[name] || null,
                resolvedMajor: major(lock.resolved[name] || null),
                source: lock.resolved[name] ? 'lockfile' : 'manifest',
            };
    }
    const findings = [];
    const react = tracked.react,
        next = tracked.next;
    if (react && next) {
        const rm = react.resolvedMajor ?? react.declaredMajor,
            nm = next.resolvedMajor ?? next.declaredMajor;
        if (rm === 19 && nm !== null)
            findings.push(
                nm >= 15
                    ? {
                          status: 'compatible-signal',
                          rule: 'react-next',
                          reason: 'React 19 with Next.js 15+',
                      }
                    : {
                          status: 'review',
                          rule: 'react-next',
                          reason: 'React 19 with older Next.js',
                      },
            );
    }
    if (react)
        findings.push({
            status:
                react.resolvedMajor === 19
                    ? 'modern'
                    : react.resolvedMajor === 18
                      ? 'legacy-compatible'
                      : 'unknown',
            rule: 'react',
            reason: `React major ${react.resolvedMajor ?? 'unknown'} detected`,
        });
    const ranges = [];
    for (const [name, d] of Object.entries(tracked)) {
        if (d.declared && /[<>=|*^~]/.test(d.declared) && d.resolved && d.resolvedMajor !== null) {
            ranges.push({
                name,
                declared: d.declared,
                resolved: d.resolved,
                majorMatch: d.declaredMajor === d.resolvedMajor,
            });
            if (d.declaredMajor !== d.resolvedMajor)
                findings.push({
                    status: 'review',
                    rule: 'declared-vs-resolved',
                    reason: `${name} declared major ${d.declaredMajor} but resolved major ${d.resolvedMajor}`,
                });
        }
    }
    return {
        schemaVersion: 1,
        engine: 'dependency-intel-v2.8',
        root,
        packageManager: lock.type,
        dependencies: tracked,
        compatibility: findings,
        declaredResolvedChecks: ranges,
        evidence: { manifest: 'package.json', lockfile: lock.type, bounded: true },
    };
}
function main() {
    const root = path.resolve(process.argv[2] || process.cwd());
    const r = analyze(root);
    if (process.argv.includes('--write')) {
        fs.mkdirSync(path.join(root, '.faif'), { recursive: true });
        fs.writeFileSync(
            path.join(root, '.faif', 'dependencies.json'),
            JSON.stringify(r, null, 2) + '\n',
        );
    }
    if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
    else {
        console.log(
            `FAIF Dependency Intelligence v2.8\npackage manager: ${r.packageManager || 'unknown'}`,
        );
        for (const [n, d] of Object.entries(r.dependencies))
            console.log(`- ${n}: ${d.declared} -> ${d.resolved || 'unresolved'}`);
        for (const f of r.compatibility) console.log(`  ${f.status}: ${f.reason}`);
    }
}
if (require.main === module) main();
module.exports = { analyze, lockVersions, major };
