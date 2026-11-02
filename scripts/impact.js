#!/usr/bin/env node
// FAIF Change Impact Engine v2.7.
// Deterministically estimates blast radius from git changes and local import graph.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'config', 'impact-v2.json'), 'utf8'),
);
const ROOT = path.resolve(__dirname, '..');
const EXTENSIONS = new Set(CONFIG.sourceExtensions);
const IGNORED = new Set(CONFIG.ignoredDirectories);

function runGit(root, args) {
    const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    return r.status === 0 ? r.stdout.trim() : '';
}
function changedFiles(root) {
    // Porcelain v1 is positional: two status columns, one space, then the path.
    // Reading it through runGit() would trim the whole output, and a first-line
    // " M path" entry would lose its leading space — slice(3) would then cut one
    // character off the real path (observed as "onfig/…" for a modified
    // config/agent-registry-v1.json). Leading whitespace is therefore preserved.
    const r = spawnSync('git', ['status', '--porcelain=v1', '--untracked-files=all'], {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 8 * 1024 * 1024,
    });
    if (r.status !== 0) return [];
    return r.stdout
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => line.slice(3).trim().replace(/^"|"$/g, ''))
        .filter(Boolean);
}
function listFiles(root, dir = '.', depth = 6, out = []) {
    if (depth < 0 || out.length >= CONFIG.maxScannedFiles) return out;
    let entries = [];
    try {
        entries = fs.readdirSync(path.join(root, dir), { withFileTypes: true });
    } catch {
        return out;
    }
    for (const e of entries) {
        if (e.name.startsWith('.') || IGNORED.has(e.name)) continue;
        const rel = path.join(dir, e.name).replace(/\\/g, '/');
        if (e.isDirectory()) listFiles(root, rel, depth - 1, out);
        else if (EXTENSIONS.has(path.extname(e.name))) out.push(rel);
    }
    return out;
}
function resolveImport(root, from, spec) {
    if (!spec.startsWith('.')) return null;
    const base = path.resolve(root, path.dirname(from), spec);
    const candidates = [
        base,
        ...[...EXTENSIONS].map((ext) => base + ext),
        ...[...EXTENSIONS].map((ext) => path.join(base, 'index' + ext)),
    ];
    return candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile()) || null;
}
function importsFrom(text) {
    const out = [];
    const re =
        /(?:import\s+(?:[\s\S]*?\s+from\s+|)|export\s+(?:[\s\S]*?\s+from\s+)|require\s*\()(['"])(\.\.?\/[^'"]+)\1/g;
    let m;
    while ((m = re.exec(text))) out.push(m[2]);
    return out;
}
function buildImporters(root, files) {
    const importers = new Map();
    for (const file of files) {
        let text;
        try {
            text = fs.readFileSync(path.join(root, file), 'utf8');
        } catch {
            continue;
        }
        for (const spec of importsFrom(text)) {
            const target = resolveImport(root, file, spec);
            if (!target) continue;
            const rel = path.relative(root, target).replace(/\\/g, '/');
            if (!importers.has(rel)) importers.set(rel, new Set());
            const set = importers.get(rel);
            if (set.size < CONFIG.maxImportersPerFile) set.add(file);
        }
    }
    return importers;
}
function transitiveImporters(importers, seeds) {
    const impacted = new Set(seeds);
    const queue = [...seeds];
    while (queue.length) {
        const target = queue.shift();
        for (const importer of importers.get(target) || [])
            if (!impacted.has(importer)) {
                impacted.add(importer);
                queue.push(importer);
            }
    }
    return impacted;
}
function classify(files, importerCount) {
    const n = files instanceof Set ? files.size : files.length;
    if (!n) return 'NONE';
    const maxImporters = Math.max(0, ...Object.values(importerCount));
    if (n >= 25 || maxImporters >= 50) return 'CRITICAL';
    if (n >= 10 || maxImporters >= 20) return 'HIGH';
    if (n >= 4 || maxImporters >= 8) return 'MEDIUM';
    return 'LOW';
}
function analyze(root, explicitFiles = null) {
    const changed = explicitFiles?.length ? explicitFiles : changedFiles(root);
    const sourceChanged = changed.filter((f) => EXTENSIONS.has(path.extname(f)));
    const allFiles = listFiles(root);
    const importers = buildImporters(root, allFiles);
    const impacted = transitiveImporters(importers, sourceChanged);
    const importerCount = Object.fromEntries(
        sourceChanged.map((f) => [f, (importers.get(f) || new Set()).size]),
    );
    const status = sourceChanged.length ? classify(impacted, importerCount) : 'LOW';
    return {
        schemaVersion: 1,
        engine: 'impact-v2',
        root,
        changedFiles: changed,
        sourceChangedFiles: sourceChanged,
        impactedFiles: [...impacted].sort(),
        directImporterCounts: importerCount,
        impact: status,
        summary: {
            changedFiles: changed.length,
            sourceChanged: sourceChanged.length,
            impactedFiles: impacted.size,
            maxDirectImporters: Math.max(0, ...Object.values(importerCount)),
            scannedFiles: allFiles.length,
        },
        evidence: { method: 'git status + local relative import graph', bounded: true },
    };
}
function main() {
    const root = path.resolve(
        process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : process.cwd(),
    );
    const report = analyze(root);
    if (process.argv.includes('--write')) {
        fs.mkdirSync(path.join(root, '.faif'), { recursive: true });
        fs.writeFileSync(
            path.join(root, '.faif', 'impact.json'),
            JSON.stringify(report, null, 2) + '\n',
        );
    }
    if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
    else
        console.log(
            `FAIF Impact Engine v2.7\nimpact: ${report.impact}\nchanged: ${report.summary.changedFiles}\nsource changed: ${report.summary.sourceChanged}\nimpacted: ${report.summary.impactedFiles}\nmax direct importers: ${report.summary.maxDirectImporters}`,
        );
}
if (require.main === module) main();
module.exports = { analyze, changedFiles, buildImporters, transitiveImporters };
