#!/usr/bin/env node
// FAIF Constraint Engine v2.9.
// Turns repository evidence, dependency compatibility, risk and impact into
// bounded implementation/review constraints. Statistical observations remain
// advisory unless confidence/configuration explicitly permits enforcement.
const fs = require('fs');
const path = require('path');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'config', 'constraints-v2.json'), 'utf8'),
);
const repoIntel = require('./repo-intel');
const { analyze: analyzeImpact } = require('./impact');
const { analyze: analyzeRisk } = require('./risk');

const ORDER = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
function maxLevel(a, b) {
    return ORDER[Math.max(ORDER.indexOf(a), ORDER.indexOf(b))];
}
function normalizePath(p) {
    return String(p || '')
        .replace(/\\/g, '/')
        .replace(/^\.\//, '');
}
function matchesGlob(file, pattern) {
    const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    const rx =
        '^' +
        escaped
            .replace(/\*\*\//g, '(?:.*/)?')
            .replace(/\*\*/g, '.*')
            .replace(/\*/g, '[^/]*') +
        '$';
    return new RegExp(rx).test(file);
}
function protectedPath(file) {
    const f = normalizePath(file);
    return (
        CONFIG.protectedPaths.some((p) => f === p.replace(/\/$/, '') || f.startsWith(p)) ||
        CONFIG.generatedPathPatterns.some((p) => matchesGlob(f, p))
    );
}
function conventionConstraint(c) {
    const enforced =
        CONFIG.conventions.enforceConfidence.includes(c.confidence) &&
        CONFIG.conventions.enforceKinds.includes(c.kind);
    const advisory = CONFIG.conventions.advisoryConfidence.includes(c.confidence);
    if (!enforced && !advisory) return null;
    const mode = enforced ? 'REQUIRED' : 'RECOMMENDED';
    const messages = {
        'file-naming': `Follow observed ${c.value} file naming for new/renamed source files.`,
        hooks: 'Use the project hook naming convention (useX) for new hooks.',
        tests: 'Keep the project test/spec suffix convention for new tests.',
        exports: `Prefer ${c.value} exports to match the dominant project pattern unless an existing module requires otherwise.`,
        styles: `Prefer the observed styling convention (${c.value}) when adding styles.`,
    };
    return {
        id: `convention:${c.kind}`,
        level: mode,
        source: 'convention-miner',
        confidence: c.confidence,
        rule: messages[c.kind] || `Follow observed convention: ${c.kind}=${c.value}.`,
        evidence: c.evidence || {},
    };
}
function dependencyConstraint(c) {
    if (!c || !c.status) return null;
    if (CONFIG.dependencies.blockingStatuses.includes(c.status))
        return {
            id: `dependency:${c.rule}`,
            level: 'BLOCKING',
            source: 'dependency-intelligence',
            status: c.status,
            rule: `Do not use APIs/patterns incompatible with dependency evidence for ${c.rule}.`,
            evidence: c,
        };
    if (CONFIG.dependencies.reviewStatuses.includes(c.status))
        return {
            id: `dependency:${c.rule}`,
            level: 'REVIEW',
            source: 'dependency-intelligence',
            status: c.status,
            rule: `Resolve compatibility uncertainty for ${c.rule} before finalizing implementation.`,
            evidence: c,
        };
    return null;
}
function buildImplementationRules({ repo, task, files, risk, impact }) {
    const out = [];
    for (const c of repo.conventionMiner?.conventions || []) {
        const x = conventionConstraint(c);
        if (x) out.push(x);
    }
    for (const c of repo.dependencyIntelligence?.compatibility || []) {
        const x = dependencyConstraint(c);
        if (x) out.push(x);
    }
    if (risk.risk !== 'LOW')
        out.push({
            id: 'risk:inspection',
            level: 'REQUIRED',
            source: 'risk-engine',
            rule: 'Inspect the target and directly affected code before editing.',
        });
    if (impact.impact === 'HIGH' || impact.impact === 'CRITICAL')
        out.push({
            id: 'impact:minimal-change',
            level: 'REQUIRED',
            source: 'impact-engine',
            rule: 'Minimize public-surface changes and account for transitive importers before finalizing.',
        });
    if (files.some(protectedPath))
        out.push({
            id: 'scope:protected-path',
            level: 'BLOCKING',
            source: 'constraints-config',
            rule: 'Do not modify generated, dependency, build, coverage, or FAIF runtime state paths unless the task explicitly targets them.',
        });
    return out.slice(0, CONFIG.conventions.maxConstraints + CONFIG.dependencies.maxConstraints + 6);
}
function buildReviewChecks({ risk, impact, constraints }) {
    const checks = [
        ...(CONFIG.risk.requiredInspection[risk.risk] || CONFIG.risk.requiredInspection.LOW),
    ];
    if (impact.impact === 'HIGH' || impact.impact === 'CRITICAL')
        checks.push('regression-impact-review');
    if (constraints.some((c) => c.source === 'convention-miner'))
        checks.push('convention-conformance');
    if (constraints.some((c) => c.source === 'dependency-intelligence'))
        checks.push('dependency-compatibility-review');
    return [...new Set(checks)];
}
function build(task, projectRoot, files = []) {
    const repo = repoIntel.collect(projectRoot);
    const impact = analyzeImpact(projectRoot, files.length ? files : null);
    const risk = analyzeRisk(task || '', [...files, ...impact.changedFiles], impact.impact);
    const constraints = buildImplementationRules({ repo, task, files, risk, impact });
    const blocking = constraints.filter((c) => c.level === 'BLOCKING');
    const reviewChecks = buildReviewChecks({ risk, impact, constraints });
    return {
        schemaVersion: 1,
        engine: 'constraints-v2.9',
        task,
        root: projectRoot,
        risk: risk.risk,
        impact: impact.impact,
        implementation: {
            constraints,
            blockingCount: blocking.length,
            maxChangedFiles: CONFIG.scope.maxChangedFiles,
        },
        review: {
            checks: reviewChecks,
            required:
                ORDER.indexOf(risk.risk) >= ORDER.indexOf(CONFIG.risk.minimumReviewRisk) ||
                impact.impact === 'HIGH' ||
                impact.impact === 'CRITICAL',
        },
        evidence: {
            conventionCount: repo.conventionMiner?.conventions?.length || 0,
            dependencyCompatibilityCount: repo.dependencyIntelligence?.compatibility?.length || 0,
            changedFiles: impact.changedFiles,
            deterministic: true,
        },
    };
}
function main() {
    const task =
        process.argv.find((a) => a.startsWith('--task='))?.slice(7) ||
        process.argv
            .slice(2)
            .filter((a) => !a.startsWith('--'))
            .join(' ');
    const project = path.resolve(
        process.argv.find((a) => a.startsWith('--project='))?.slice(10) || process.cwd(),
    );
    const files = process.argv.flatMap((a, i, arr) =>
        a === '--path' && arr[i + 1] ? [arr[i + 1]] : [],
    );
    if (!task) {
        console.error(
            'Usage: node scripts/constraints.js --task="..." [--project=dir] [--path file] [--json]',
        );
        process.exit(1);
    }
    const report = build(task, project, files);
    if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
    else {
        console.log(`FAIF Constraint Engine v2.9\nrisk: ${report.risk}\nimpact: ${report.impact}`);
        for (const c of report.implementation.constraints) console.log(`- [${c.level}] ${c.rule}`);
    }
}
if (require.main === module) main();
module.exports = { build, conventionConstraint, dependencyConstraint, protectedPath, matchesGlob };
