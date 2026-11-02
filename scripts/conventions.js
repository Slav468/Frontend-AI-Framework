#!/usr/bin/env node
// FAIF Convention Miner v2.8 — deterministic project convention extraction.
const fs = require('fs');
const path = require('path');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'config', 'conventions-v2.json'), 'utf8'),
);
const EXT = new Set(CONFIG.sourceExtensions);
const IGNORED = new Set(CONFIG.ignoredDirectories);
function exists(root, p) {
    return fs.existsSync(path.join(root, p));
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
        else if (EXT.has(path.extname(e.name))) out.push(rel);
    }
    return out;
}
function ratio(count, total) {
    return total ? Number((count / total).toFixed(3)) : 0;
}
function confidence(count, total) {
    return ratio(count, total) >= CONFIG.confidenceThreshold
        ? 'high'
        : ratio(count, total) >= 0.4
          ? 'medium'
          : 'low';
}
function classifyNames(files) {
    const counts = { kebab: 0, camel: 0, pascal: 0, snake: 0 };
    for (const f of files) {
        const b = path
            .basename(f, path.extname(f))
            .replace(/\.module$|\.styles$|\.test$|\.spec$/g, '');
        if (/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(b)) counts.kebab++;
        else if (/^[a-z][A-Za-z0-9]*$/.test(b)) counts.camel++;
        else if (/^[A-Z][A-Za-z0-9]*$/.test(b)) counts.pascal++;
        else if (/^[a-z0-9]+(?:_[a-z0-9]+)+$/.test(b)) counts.snake++;
    }
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return {
        counts,
        dominant:
            dominant && dominant[1]
                ? {
                      style: dominant[0],
                      count: dominant[1],
                      ratio: ratio(dominant[1], total),
                      confidence: confidence(dominant[1], total),
                  }
                : null,
    };
}
function mine(root) {
    const files = listFiles(root);
    const source = files.filter((f) => EXT.has(path.extname(f)));
    const ts = source.filter((f) => /\.(ts|tsx)$/.test(f));
    const jsx = source.filter((f) => /\.(jsx|tsx|vue|svelte)$/.test(f));
    const hooks = [];
    const tests = [];
    const styles = [];
    const imports = [];
    const exports = [];
    for (const f of source) {
        const b = path.basename(f, path.extname(f));
        if (/\.(test|spec)$/.test(b)) tests.push(f);
        if (/\.(module|styles)\.(css|scss|sass)$/.test(f)) styles.push(f);
        if (/^use[A-Z]/.test(b)) hooks.push(f);
        let text = '';
        try {
            text = fs.readFileSync(path.join(root, f), 'utf8').slice(0, 120000);
        } catch {
            continue;
        }
        if (/\bexport\s+(?:default\s+)?/.test(text))
            exports.push({
                file: f,
                style: /\bexport\s+default\b/.test(text) ? 'default' : 'named',
            });
        imports.push(
            ...[...text.matchAll(/(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g)]
                .map((m) => m[1])
                .filter(Boolean),
        );
    }
    const named = exports.filter((x) => x.style === 'named').length,
        defaults = exports.filter((x) => x.style === 'default').length;
    const exportTotal = named + defaults;
    const dirCounts = {};
    for (const f of source) {
        const parts = f.split('/');
        if (parts.length > 1) dirCounts[parts[1]] = (dirCounts[parts[1]] || 0) + 1;
    }
    const topDirs = Object.entries(dirCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([dir, count]) => ({ dir, count }));
    const naming = classifyNames(source);
    const convention = [];
    if (naming.dominant)
        convention.push({
            kind: 'file-naming',
            value: naming.dominant.style,
            confidence: naming.dominant.confidence,
            evidence: { counts: naming.counts },
        });
    if (hooks.length)
        convention.push({
            kind: 'hooks',
            value: 'useX naming',
            confidence: 'high',
            evidence: {
                count: hooks.length,
                samples: hooks.slice(0, CONFIG.maxSamplesPerConvention),
            },
        });
    if (tests.length)
        convention.push({
            kind: 'tests',
            value: 'test/spec suffix',
            confidence: 'high',
            evidence: {
                count: tests.length,
                samples: tests.slice(0, CONFIG.maxSamplesPerConvention),
            },
        });
    if (exportTotal)
        convention.push({
            kind: 'exports',
            value: named >= defaults ? 'named' : 'default',
            confidence: confidence(Math.max(named, defaults), exportTotal),
            evidence: { named, defaults },
        });
    if (styles.length)
        convention.push({
            kind: 'styles',
            value: styles.some((f) => f.includes('.module.'))
                ? 'CSS Modules signal'
                : 'style files present',
            confidence: 'medium',
            evidence: {
                count: styles.length,
                samples: styles.slice(0, CONFIG.maxSamplesPerConvention),
            },
        });
    return {
        schemaVersion: 1,
        engine: 'conventions-v2.8',
        root,
        conventions: convention,
        projectSignals: {
            typescriptFiles: ts.length,
            componentFiles: jsx.length,
            sourceFiles: source.length,
            topDirectories: topDirs,
            importStyle: {
                relative: imports.filter((x) => x.startsWith('.')).length,
                package: imports.filter((x) => !x.startsWith('.')).length,
            },
        },
        evidence: { filesScanned: files.length, bounded: true },
    };
}
function main() {
    const root = path.resolve(process.argv[2] || process.cwd());
    const r = mine(root);
    if (process.argv.includes('--write')) {
        fs.mkdirSync(path.join(root, '.faif'), { recursive: true });
        fs.writeFileSync(
            path.join(root, '.faif', 'conventions.json'),
            JSON.stringify(r, null, 2) + '\n',
        );
    }
    if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
    else {
        console.log(`FAIF Convention Miner v2.8\nfiles: ${r.evidence.filesScanned}`);
        for (const c of r.conventions) console.log(`- ${c.kind}: ${c.value} (${c.confidence})`);
    }
}
if (require.main === module) main();
module.exports = { mine, listFiles, classifyNames };
