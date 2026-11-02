#!/usr/bin/env node
// version-resolver.js — canonical dependency version resolution.
//
//   Detection → Resolution → Compatibility → Routing family
//
// Framework-level and agent-agnostic: this module knows nothing about Cline,
// Copilot or any other adapter. It answers, per technology:
//
//   { name, declared, resolved, major, majorSource, source, status,
//     confidence, supportedMajor, ruleFamily }
//
// Invariants:
//   - an installed project's versions are preserved: the resolver never treats
//     a newer available version as "the" version and never proposes an upgrade
//     (policies/dependencies/version-policy);
//   - resolved version wins over declared, declared over nothing; an unknown
//     version stays unknown and routes to generic guidance — no guessing;
//   - detection reuses dependency-intel rather than a second version reader.
//
// Usage: node scripts/version-resolver.js [projectRoot] [--json]

const fs = require('fs');
const path = require('path');
const intel = require('./dependency-intel');
const { resolveLayerRoot } = require('./agent-paths');

const ROOT = path.resolve(__dirname, '..');
const BASELINE_RELATIVE = 'config/technology-baseline.json';

function loadBaseline(opts = {}) {
    // Config travels with the runtime root; the layer root is also accepted so a
    // layout that keeps config beside the layers resolves too.
    const layerRoot = resolveLayerRoot();
    const candidates = opts.path
        ? [path.resolve(opts.path)]
        : [
              path.join(ROOT, BASELINE_RELATIVE),
              layerRoot ? path.join(layerRoot, BASELINE_RELATIVE) : null,
              path.join(process.cwd(), BASELINE_RELATIVE),
          ].filter(Boolean);
    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
            return { ...JSON.parse(fs.readFileSync(candidate, 'utf8')), path: candidate };
        }
    }
    return null;
}

// ── Detection ─────────────────────────────────────────────────────────────
// Reuses dependency-intel's lockfile reader; the manifest is the same file it
// reads, so no second version reader is introduced.
function detect(root) {
    const pkgPath = path.join(root, 'package.json');
    let pkg = null;
    if (fs.existsSync(pkgPath)) {
        try {
            pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        } catch (err) {
            pkg = null;
        }
    }
    const manifest = pkg
        ? {
              ...(pkg.dependencies || {}),
              ...(pkg.devDependencies || {}),
              ...(pkg.peerDependencies || {}),
          }
        : {};
    const lock = intel.lockVersions(root);
    return { manifest, lock, packageManager: lock.type, hasManifest: pkg !== null };
}

// ── Resolution ────────────────────────────────────────────────────────────
function resolveTechnology(name, spec, detected) {
    const declared = detected.manifest[spec.package || name] || null;
    const resolved =
        (detected.lock.resolved && detected.lock.resolved[spec.package || name]) || null;
    const resolvedMajor = resolved ? intel.major(resolved) : null;
    const declaredMajor = declared ? intel.major(declared) : null;
    const major = resolvedMajor !== null ? resolvedMajor : declaredMajor;
    const supported = Array.isArray(spec.supportedMajors) ? spec.supportedMajors : null;

    let status;
    let confidence;
    if (!declared && !resolved) {
        status = 'absent';
        confidence = 'none';
    } else if (resolved) {
        status = 'resolved';
        confidence = 'high';
    } else {
        status = 'declared-only';
        confidence = 'medium';
    }

    return {
        name: name,
        package: spec.package || name,
        declared: declared,
        resolved: resolved,
        major: major === undefined ? null : major,
        majorSource:
            resolvedMajor !== null ? 'resolved' : declaredMajor !== null ? 'declared' : 'unknown',
        source: resolved ? detected.lock.type || 'lockfile' : declared ? 'manifest' : 'unknown',
        status: status,
        confidence: confidence,
        supportedMajors: supported,
        supportedMajor: major === null || supported === null ? null : supported.includes(major),
    };
}

// ── Routing family (version-gated rules, never guessed) ───────────────────
function selectRuleFamily(spec, resolution) {
    const family = spec.ruleFamily || {};
    const byMajor = family.byMajor || null;
    const major = resolution.major;

    if (byMajor && major !== null && byMajor[String(major)]) {
        const supported = resolution.supportedMajor === false;
        return {
            ruleFamily: byMajor[String(major)],
            status: supported ? 'unsupported-major' : 'version-routed',
            reason: supported
                ? `${resolution.name} major ${major} is not in the baseline's supported majors — routing its family anyway and flagging the gap`
                : `${resolution.name} major ${major} (from ${resolution.majorSource})`,
        };
    }
    if (major !== null) {
        return {
            ruleFamily: family.generic || null,
            status: byMajor ? 'unsupported-major' : 'generic',
            reason: byMajor
                ? `${resolution.name} major ${major} has no version-gated rule family — generic guidance only`
                : 'no version-gated rules for this technology',
        };
    }
    return {
        ruleFamily: family.generic || null,
        status: 'unresolved',
        reason: `${resolution.name} version unknown (${resolution.status}) — generic guidance only, no major inferred`,
    };
}

// ── Compatibility ─────────────────────────────────────────────────────────
function majorOf(technologies, name) {
    const entry = technologies[name];
    return entry && entry.major !== null && entry.major !== undefined ? entry.major : null;
}

function matchWhen(technologies, when) {
    for (const [key, expected] of Object.entries(when)) {
        const majorMatch = key.match(/^(.+)Major$/);
        const name = majorMatch ? majorMatch[1] : key;
        const actual = majorOf(technologies, name);
        if (majorMatch) {
            if (actual === null) return { matched: null, name: name };
            const min =
                expected !== null && expected !== undefined && String(expected).startsWith('Min')
                    ? Number(String(expected).slice(3))
                    : null;
            const max =
                expected !== null && expected !== undefined && String(expected).startsWith('Max')
                    ? Number(String(expected).slice(3))
                    : null;
            if (min !== null && actual < min) return { matched: false, name: name };
            if (max !== null && actual > max) return { matched: false, name: name };
            if (min === null && max === null && actual !== expected)
                return { matched: false, name: name };
        } else {
            if (actual === null) return { matched: null, name: name };
            if (actual !== expected) return { matched: false, name: name };
        }
    }
    return { matched: true, name: null };
}

function evaluateCompatGroups(baseline, technologies) {
    const findings = [];
    for (const group of baseline.compatGroups || []) {
        const members = {};
        for (const name of group.members || []) members[name] = majorOf(technologies, name);
        for (const rule of group.rules || []) {
            const outcome = matchWhen(technologies, rule.when || {});
            if (outcome.matched === false) continue;
            findings.push({
                technology: group.id,
                status: outcome.matched === null ? 'unknown' : rule.status,
                reason:
                    outcome.matched === null
                        ? `${rule.reason} — cannot be evaluated, version unknown`
                        : rule.reason,
                evidence: members,
            });
        }
    }
    return findings;
}

function knownConflictFindings(baseline, technologies) {
    const findings = [];
    for (const conflict of baseline.knownConflicts || []) {
        const entry = technologies[conflict.technology];
        if (!entry) continue;
        const blocked = Array.isArray(conflict.blockedMajors) ? conflict.blockedMajors : [];
        const hit = entry.major !== null && blocked.includes(entry.major);
        findings.push({
            technology: conflict.technology,
            id: conflict.id,
            status: hit ? conflict.status : 'not-applicable',
            reason: hit ? conflict.conflictsWith : 'not blocked in this project',
            evidence: conflict.evidence || null,
        });
    }
    return findings;
}

function overallStatus(technologies) {
    const present = Object.values(technologies).filter((t) => t.status !== 'absent');
    if (present.length === 0) return 'UNRESOLVED';
    if (present.every((t) => t.status === 'resolved')) return 'RESOLVED';
    if (present.some((t) => t.status === 'resolved')) return 'PARTIAL';
    return 'DECLARED-ONLY';
}

// ── Public API ────────────────────────────────────────────────────────────
function resolve(root, opts = {}) {
    const projectRoot = path.resolve(root || process.cwd());
    const baseline = opts.baseline || loadBaseline(opts);
    if (!baseline) {
        return {
            schemaVersion: 1,
            engine: 'version-resolver-v1',
            root: projectRoot,
            status: 'NO_BASELINE',
            technologies: {},
            routing: {},
            compatibility: [],
            conflicts: [],
        };
    }
    const detected = detect(projectRoot);
    const technologies = {};
    const routing = {};
    for (const [name, spec] of Object.entries(baseline.technologies || {})) {
        const resolution = resolveTechnology(name, spec, detected);
        technologies[name] = resolution;
        routing[name] = selectRuleFamily(spec, resolution);
    }
    return {
        schemaVersion: 1,
        engine: 'version-resolver-v1',
        root: projectRoot,
        baseline: BASELINE_RELATIVE,
        packageManager: detected.packageManager,
        technologies: technologies,
        routing: routing,
        compatibility: evaluateCompatGroups(baseline, technologies),
        conflicts: knownConflictFindings(baseline, technologies),
        status: overallStatus(technologies),
    };
}

// Compact projection for the agent/context layer: bounded, never a guess.
function contextBlock(result) {
    const technologies = {};
    for (const [name, t] of Object.entries(result.technologies || {})) {
        if (t.status === 'absent') continue;
        technologies[name] = {
            declared: t.declared,
            resolved: t.resolved,
            major: t.major === undefined ? 'unknown' : t.major,
            majorSource: t.majorSource,
            source: t.source,
            status: t.status,
            supportedMajor: t.supportedMajor,
        };
    }
    const routing = {};
    for (const [name, r] of Object.entries(result.routing || {})) {
        if (!r.ruleFamily) continue;
        routing[name] = { ruleFamily: r.ruleFamily, status: r.status };
    }
    return {
        status: result.status,
        packageManager: result.packageManager || null,
        technologies: technologies,
        routing: routing,
    };
}

// Version-aware routing: prune every version-gated sibling of a family, then
// add the family the project's *resolved* version selects. Returns null when no
// baseline is installed, so callers keep their previous behaviour instead of
// guessing.
function routeIncludes(projectDir, includes, opts = {}) {
    const baseline = opts.baseline || loadBaseline(opts);
    if (!baseline) return null;
    const detected = detect(path.resolve(projectDir || process.cwd()));
    const out = [...includes];
    const decisions = {};
    for (const [name, spec] of Object.entries(baseline.technologies || {})) {
        const family = spec.ruleFamily || {};
        if (!family.byMajor) continue;
        const resolution = resolveTechnology(name, spec, detected);
        const decision = selectRuleFamily(spec, resolution);
        decisions[name] = {
            ruleFamily: decision.ruleFamily,
            status: decision.status,
            reason: decision.reason,
            major: resolution.major,
            majorSource: resolution.majorSource,
            versionStatus: resolution.status,
        };
        for (const sibling of Object.values(family.byMajor)) {
            const index = out.indexOf(sibling);
            if (index !== -1) out.splice(index, 1);
        }
        if (decision.ruleFamily && !out.includes(decision.ruleFamily))
            out.push(decision.ruleFamily);
    }
    return { includes: out, decisions };
}

function main() {
    const args = process.argv.slice(2);
    const root = path.resolve(args.find((a) => !a.startsWith('--')) || process.cwd());
    const result = resolve(root);
    if (args.includes('--json')) {
        console.log(JSON.stringify(result, null, 2));
        return;
    }
    console.log(
        `FAIF Version Resolver — ${result.status} (package manager: ${result.packageManager || 'unknown'})`,
    );
    for (const [name, t] of Object.entries(result.technologies)) {
        if (t.status === 'absent') continue;
        const routing = result.routing[name] || {};
        console.log(
            `- ${name}: declared ${t.declared || '-'} -> resolved ${t.resolved || '-'} ` +
                `(major ${t.major === null ? 'unknown' : t.major} via ${t.majorSource}, ${t.status})` +
                (routing.ruleFamily ? ` -> ${routing.ruleFamily} [${routing.status}]` : ''),
        );
    }
    for (const finding of result.compatibility)
        console.log(`  ${finding.status}: ${finding.reason}`);
    for (const conflict of result.conflicts)
        console.log(`  ${conflict.status}: ${conflict.id} — ${conflict.reason}`);
}

if (require.main === module) main();

module.exports = {
    BASELINE_RELATIVE,
    loadBaseline,
    detect,
    resolveTechnology,
    selectRuleFamily,
    resolve,
    contextBlock,
    routeIncludes,
    majorOf,
};
