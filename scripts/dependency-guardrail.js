#!/usr/bin/env node
// dependency-guardrail.js — dependency version policy gate.
//
//   Detection  →  Policy classification  →  Authorisation check
//
// Two read-only jobs, both defined by policies/dependencies/version-policy.md:
//
//   classify(name, requested) — what a requested version change means:
//     current known + same major      → minor-within-major
//     current known + other major     → explicit-upgrade-required
//     current unknown                 → unknown-current (never a silent "latest")
//     nothing requested               → preserve
//
//   audit(root) — did declared dependency versions change since the recorded
//     baseline, and was that change authorised?
//     CLEAN        nothing changed
//     ALLOWED      changed with explicit authorisation
//     UNAUTHORIZED changed without authorisation → diagnosable failure (exit 1)
//     NO-BASELINE  no snapshot and no committed manifest to compare against
//
// The guard never installs, upgrades or repairs anything, and it inspects only
// the manifest — ordinary source-code changes are invisible to it.
//
// Usage:
//   node scripts/dependency-guardrail.js [projectRoot] [--allow] [--json]
//   node scripts/dependency-guardrail.js --write-snapshot [projectRoot]
//   node scripts/dependency-guardrail.js --classify "react@19" [projectRoot]

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const versionResolver = require('./version-resolver');

const SNAPSHOT_RELATIVE = path.join('.faif', 'dependency-baseline.json');

// ── Policy classification (Stage 6) ───────────────────────────────────────
function classify(name, current, requested) {
    if (!requested) {
        return {
            name: name,
            current: current || null,
            requested: null,
            status: 'preserve',
            requires: [],
            reason: 'no version change requested — existing versions are preserved',
        };
    }
    const currentMajor = versionResolver.majorOf({ [name]: { major: current } }, name);
    const requestedMajor = versionResolver.majorOf({ [name]: { major: requested } }, name);
    if (currentMajor === null) {
        return {
            name: name,
            current: null,
            requested: requested,
            status: 'unknown-current',
            requires: ['detect-current-version', 'compatibility-check'],
            reason: 'current version unknown — resolve it before changing anything',
        };
    }
    if (requestedMajor !== null && requestedMajor !== currentMajor) {
        return {
            name: name,
            current: current,
            requested: requested,
            status: 'explicit-upgrade-required',
            requires: ['user-approval', 'compatibility-check', 're-detect-and-route'],
            reason: `major ${currentMajor} -> ${requestedMajor} is an explicit upgrade, not an automatic one`,
        };
    }
    return {
        name: name,
        current: current,
        requested: requested,
        status: 'minor-within-major',
        requires: ['user-approval'],
        reason: `same major (${currentMajor}) — still a change, so it needs authorisation`,
    };
}

// ── Baseline snapshot ─────────────────────────────────────────────────────
function collect(pkg) {
    return {
        ...(pkg.dependencies || {}),
        ...(pkg.devDependencies || {}),
        ...(pkg.peerDependencies || {}),
    };
}

function readManifest(root) {
    const file = path.join(root, 'package.json');
    if (!fs.existsSync(file)) return null;
    try {
        return collect(JSON.parse(fs.readFileSync(file, 'utf8')));
    } catch (err) {
        return null;
    }
}

function writeSnapshot(root, manifest) {
    const file = path.join(root, SNAPSHOT_RELATIVE);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(
        file,
        JSON.stringify(
            { schemaVersion: 1, recordedAt: new Date().toISOString(), dependencies: manifest },
            null,
            2,
        ) + '\n',
        'utf8',
    );
    return file;
}

function snapshotManifest(root) {
    const snapshot = path.join(root, SNAPSHOT_RELATIVE);
    if (fs.existsSync(snapshot)) {
        try {
            const raw = JSON.parse(fs.readFileSync(snapshot, 'utf8'));
            return { source: SNAPSHOT_RELATIVE, manifest: raw.dependencies || {} };
        } catch (err) {
            // unreadable snapshot → fall through to the committed manifest
        }
    }
    const git = spawnSync('git', ['show', 'HEAD:package.json'], { cwd: root, encoding: 'utf8' });
    if (git.status === 0) {
        try {
            return { source: 'git:HEAD:package.json', manifest: collect(JSON.parse(git.stdout)) };
        } catch (err) {
            return null;
        }
    }
    return null;
}

// ── Change detection ──────────────────────────────────────────────────────
function diffManifests(before, after) {
    const names = [...new Set([...Object.keys(before || {}), ...Object.keys(after || {})])].sort();
    const changes = [];
    for (const name of names) {
        const from = (before || {})[name] || null;
        const to = (after || {})[name] || null;
        if (from === to) continue;
        changes.push({
            package: name,
            from: from,
            to: to,
            kind: !from ? 'added' : !to ? 'removed' : 'changed',
            majorChange:
                !!from && !!to
                    ? versionResolver.majorOf({ [name]: { major: from } }, name) !==
                      versionResolver.majorOf({ [name]: { major: to } }, name)
                    : true,
        });
    }
    return changes;
}

function authorisation(opts, env) {
    if (opts.allow) return { authorized: true, via: '--allow' };
    if (env.FAIF_ALLOW_DEPENDENCY_CHANGE === '1')
        return { authorized: true, via: 'FAIF_ALLOW_DEPENDENCY_CHANGE=1' };
    return { authorized: false, via: null };
}

// ── Audit (Stage 7) ───────────────────────────────────────────────────────
function audit(root, opts = {}) {
    const env = opts.env || process.env;
    const current = readManifest(root);
    if (current === null) {
        return {
            schemaVersion: 1,
            engine: 'dependency-guardrail-v1',
            root: root,
            status: 'NO-MANIFEST',
            baselineSource: null,
            changes: [],
            unauthorized: [],
            reason: 'no readable package.json — nothing to guard',
        };
    }
    const snapshot = snapshotManifest(root);
    if (!snapshot) {
        return {
            schemaVersion: 1,
            engine: 'dependency-guardrail-v1',
            root: root,
            status: 'NO-BASELINE',
            baselineSource: null,
            changes: [],
            unauthorized: [],
            reason: `no ${SNAPSHOT_RELATIVE} and no committed manifest to compare against — run with --write-snapshot to record one`,
        };
    }
    const changes = diffManifests(snapshot.manifest, current);
    const auth = authorisation(opts, env);
    const unauthorized = auth.authorized ? [] : changes;
    return {
        schemaVersion: 1,
        engine: 'dependency-guardrail-v1',
        root: root,
        status: changes.length === 0 ? 'CLEAN' : auth.authorized ? 'ALLOWED' : 'UNAUTHORIZED',
        baselineSource: snapshot.source,
        authorization: auth,
        changes: changes,
        unauthorized: unauthorized,
        versions: versionResolver.contextBlock(versionResolver.resolve(root)),
        reason:
            changes.length === 0
                ? 'declared dependency versions unchanged'
                : auth.authorized
                  ? `${changes.length} dependency change(s) with explicit authorisation (${auth.via})`
                  : `${changes.length} dependency change(s) without authorisation — see policies/dependencies/version-policy.md`,
    };
}

// ── CLI ───────────────────────────────────────────────────────────────────
function main() {
    const args = process.argv.slice(2);
    const flag = (name) => args.includes(name);
    const value = (name) => {
        const hit = args.find((a) => a.startsWith(`${name}=`));
        return hit ? hit.slice(name.length + 1) : null;
    };
    const positional = args.filter((a) => !a.startsWith('--') && !a.includes('='));
    const root = path.resolve(positional[0] || value('--project') || process.cwd());

    if (flag('--classify')) {
        const request = positional[0];
        if (!request) {
            console.error(
                'usage: dependency-guardrail.js --classify "<package>@<version>" [projectRoot]',
            );
            return 2;
        }
        const at = request.lastIndexOf('@');
        const name = at > 0 ? request.slice(0, at) : request;
        const requested = at > 0 ? request.slice(at + 1) : null;
        const versions = versionResolver.resolve(root);
        const current = versions.technologies[name] ? versions.technologies[name].major : null;
        const result = classify(name, current, requested ? Number(requested) : null);
        console.log(JSON.stringify(result, null, 2));
        return 0;
    }

    if (flag('--write-snapshot')) {
        const manifest = readManifest(root);
        if (!manifest) {
            console.error('no readable package.json in ' + root);
            return 2;
        }
        console.log('wrote ' + writeSnapshot(root, manifest));
        return 0;
    }

    const result = audit(root, { allow: flag('--allow'), env: process.env });
    if (flag('--json')) {
        console.log(JSON.stringify(result, null, 2));
    } else {
        console.log(`FAIF Dependency Guardrail — ${result.status}`);
        if (result.reason) console.log(`  ${result.reason}`);
        if (result.baselineSource) console.log(`  baseline: ${result.baselineSource}`);
        for (const change of result.changes) {
            console.log(
                `  - ${change.package}: ${change.from || '(absent)'} -> ${change.to || '(removed)'} [${change.kind}${change.majorChange ? ', major' : ''}]`,
            );
        }
    }
    if (result.status === 'UNAUTHORIZED') return 1;
    return 0;
}

if (require.main === module) {
    process.exit(main());
}

module.exports = {
    classify,
    audit,
    diffManifests,
    readManifest,
    writeSnapshot,
    snapshotManifest,
    SNAPSHOT_RELATIVE,
};
