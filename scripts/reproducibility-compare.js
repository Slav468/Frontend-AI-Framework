#!/usr/bin/env node
// FAIF Reproducibility Comparison v1 — read-only cross-run drift analysis.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
function arg(name, fallback = null) {
    const p = `${name}=`;
    const x = process.argv.find((a) => a.startsWith(p));
    return x ? x.slice(p.length) : fallback;
}
function sha(v) {
    return crypto.createHash('sha256').update(v).digest('hex');
}
function load(ref) {
    const p = path.resolve(ref);
    if (!fs.existsSync(p)) throw new Error(`evidence not found: ${p}`);
    const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (raw.reproducibility) return raw.reproducibility;
    return raw;
}
function pick(m) {
    return {
        source: m.source || null,
        environment: m.environment || null,
        runtime: m.runtime || null,
        agent: m.agent || null,
        configFiles: m.configFiles || null,
        contextSnapshot: m.contextSnapshot || null,
        task: m.task || null,
        state: m.state || null,
    };
}
function diff(a, b, prefix = '') {
    const out = [];
    const keys = [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].sort();
    for (const k of keys) {
        const av = a?.[k],
            bv = b?.[k],
            p = prefix ? `${prefix}.${k}` : k;
        if (JSON.stringify(av) !== JSON.stringify(bv)) {
            if (
                av &&
                bv &&
                typeof av === 'object' &&
                typeof bv === 'object' &&
                !Array.isArray(av) &&
                !Array.isArray(bv)
            )
                out.push(...diff(av, bv, p));
            else
                out.push({
                    path: p,
                    left: av === undefined ? null : av,
                    right: bv === undefined ? null : bv,
                });
        }
    }
    return out;
}
function compare(leftRef, rightRef) {
    const left = load(leftRef),
        right = load(rightRef);
    const changes = diff(pick(left), pick(right));
    const groups = {
        source: [],
        environment: [],
        runtime: [],
        agent: [],
        configFiles: [],
        contextSnapshot: [],
        task: [],
        state: [],
        other: [],
    };
    for (const c of changes) {
        const g =
            Object.keys(groups).find((x) => c.path === x || c.path.startsWith(`${x}.`)) || 'other';
        groups[g].push(c);
    }
    return {
        schemaVersion: 1,
        comparisonType: 'FAIF_REPRODUCIBILITY_COMPARISON',
        deterministic: true,
        leftRunId: left.runId || null,
        rightRunId: right.runId || null,
        comparable: changes.length === 0,
        driftCount: changes.length,
        driftGroups: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])),
        drift: changes,
    };
}
function main() {
    const left = arg('--left'),
        right = arg('--right');
    if (!left || !right)
        throw new Error('Usage: --left=<manifest> --right=<manifest> [--output=<file>]');
    const result = compare(left, right);
    const out = arg('--output');
    if (out) {
        fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
        fs.writeFileSync(path.resolve(out), JSON.stringify(result, null, 2) + '\n');
    }
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.comparable ? 0 : 2;
}
if (require.main === module)
    try {
        main();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
module.exports = { compare, diff, load, sha };
