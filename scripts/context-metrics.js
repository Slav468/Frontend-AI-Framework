#!/usr/bin/env node
// context-metrics.js — deterministic D6 quality metrics for selected FAIF context.
// Metrics: size, coverage, relevance, redundancy.
// Usage: node scripts/context-metrics.js "task" [--path file] [--json]

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const contextQuality = require('./context-quality');

const ROOT = path.resolve(__dirname, '..');
const REF_ROOTS = {
    policies: 'policies',
    rules: 'rules',
    skills: 'skills',
    standards: 'standards',
    workflows: 'workflows',
    commands: 'commands',
    playbooks: 'playbooks',
    personas: 'personas',
    behavior: 'workflows',
    persona: 'personas',
    personas: 'personas',
};

function refPath(ref, type) {
    const root = REF_ROOTS[type];
    if (!root) return null;
    return path.join(ROOT, root, String(ref).replace(/\.md$/, '') + '.md');
}

function tokenize(text) {
    return new Set(
        String(text)
            .toLowerCase()
            .split(/[^a-zа-я0-9_-]+/i)
            .filter((w) => w.length >= 3),
    );
}

function jaccard(a, b) {
    if (!a.size && !b.size) return 1;
    let intersection = 0;
    for (const x of a) if (b.has(x)) intersection++;
    const union = a.size + b.size - intersection;
    return union ? intersection / union : 0;
}

function extractTaskTerms(task) {
    return [...tokenize(task)];
}

function contentItems(include) {
    const items = [];
    for (const [type, refs] of Object.entries(include || {})) {
        if (!Array.isArray(refs)) continue;
        for (const ref of refs) {
            const p = refPath(ref, type);
            if (!p || !fs.existsSync(p)) continue;
            const text = fs.readFileSync(p, 'utf8');
            items.push({
                type,
                ref: String(ref).replace(/\.md$/, ''),
                path: p,
                text,
                tokens: tokenize(text),
            });
        }
    }
    return items;
}

function calculateMetrics({ task, include, reasons = [], repository = {}, budget = {} }) {
    const items = contentItems(include);
    const taskTokens = new Set(extractTaskTerms(task));
    const taskSignalRefs = new Set(
        reasons.filter((x) => x && typeof x.ref === 'string').map((x) => x.ref),
    );

    let matchedTerms = 0;
    for (const term of taskTokens) if (items.some((i) => i.tokens.has(term))) matchedTerms++;

    const domainSignals = [
        ...new Set(
            reasons
                .filter((x) => String(x.reason || '').includes('task signal'))
                .map((x) => String(x.ref).replace(/^domain:/, '')),
        ),
    ];
    const signalAliases = {
        authentication: ['auth', 'login', 'logout', 'session', 'token', 'permission', 'role'],
        ui: ['ui', 'ux', 'form', 'input', 'dropdown', 'modal', 'button', 'component'],
        api: ['api', 'fetch', 'request', 'endpoint', 'query', 'mutation', 'server'],
        seo: ['seo', 'metadata', 'sitemap', 'robots'],
        accessibility: ['accessibility', 'a11y', 'keyboard', 'screen', 'reader', 'aria'],
        performance: ['performance', 'slow', 'bundle', 'render', 'latency', 'optimization'],
        testing: ['test', 'spec', 'coverage', 'e2e'],
    };
    const coveredDomains = domainSignals.filter((domain) => {
        const aliases = signalAliases[domain] || [domain];
        return aliases.some((alias) => items.some((i) => i.tokens.has(alias)));
    });

    const scoredItems = items.map((item) => {
        let overlap = 0;
        for (const term of taskTokens) if (item.tokens.has(term)) overlap++;
        const reasoned = taskSignalRefs.has(item.ref) ? 1 : 0;
        return {
            ...item,
            overlap,
            reasoned,
            relevance: taskTokens.size ? overlap / taskTokens.size : 0,
        };
    });

    const relevanceSum = scoredItems.reduce((n, x) => n + x.relevance, 0);
    const relevance = scoredItems.length ? Math.min(1, (relevanceSum / scoredItems.length) * 3) : 0;

    let pairCount = 0;
    let pairSimilarity = 0;
    for (let i = 0; i < scoredItems.length; i++) {
        for (let j = i + 1; j < scoredItems.length; j++) {
            pairCount++;
            pairSimilarity += jaccard(scoredItems[i].tokens, scoredItems[j].tokens);
        }
    }
    const redundancy = pairCount ? pairSimilarity / pairCount : 0;

    const estimatedTokens = items.reduce((n, x) => n + Math.ceil(x.text.length / 4), 0);
    const preferred = Number(budget.target || budget.preferred || 18000);
    const hard = Number(budget.hard || 35000);
    const sizeRatio = hard ? estimatedTokens / hard : 0;

    return {
        schemaVersion: 1,
        deterministic: true,
        size: {
            selectedItems: items.length,
            estimatedTokens,
            preferredTokens: preferred,
            hardTokens: hard,
            utilization: Number((hard ? estimatedTokens / hard : 0).toFixed(4)),
            status:
                estimatedTokens <= preferred
                    ? 'within-preferred'
                    : estimatedTokens <= hard
                      ? 'within-hard'
                      : 'over-hard',
        },
        coverage: {
            taskTerms: taskTokens.size,
            matchedTaskTerms: matchedTerms,
            taskTermCoverage: Number(
                (taskTokens.size ? matchedTerms / taskTokens.size : 0).toFixed(4),
            ),
            taskSignals: domainSignals,
            coveredSignals: coveredDomains,
            signalCoverage: Number(
                (domainSignals.length ? coveredDomains.length / domainSignals.length : 1).toFixed(
                    4,
                ),
            ),
        },
        relevance: {
            score: Number(relevance.toFixed(4)),
            highlyRelevantItems: scoredItems.filter((x) => x.relevance >= 0.15).length,
            weaklyRelevantItems: scoredItems.filter((x) => x.relevance < 0.05).length,
            itemScores: scoredItems.map((x) => ({
                type: x.type,
                ref: x.ref,
                score: Number(x.relevance.toFixed(4)),
                overlap: x.overlap,
            })),
        },
        redundancy: {
            score: Number(redundancy.toFixed(4)),
            pairCount,
            duplicatedRisk: redundancy >= 0.45 ? 'high' : redundancy >= 0.25 ? 'medium' : 'low',
        },
        quality: {
            // Composite is diagnostic only; it is not a subjective quality rating.
            contextEfficiency: Number(Math.max(0, relevance * (1 - redundancy)).toFixed(4)),
            overBudget: estimatedTokens > hard,
            emptyContext: items.length === 0,
        },
    };
}

function main() {
    const args = process.argv.slice(2);
    const json = args.includes('--json');
    const taskParts = [];
    const paths = [];
    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--path' && args[i + 1]) {
            paths.push(args[++i]);
            continue;
        }
        if (args[i] === '--json') continue;
        if (!args[i].startsWith('--')) taskParts.push(args[i]);
    }
    const task = taskParts.join(' ').trim();
    if (!task) {
        console.error('Usage: node scripts/context-metrics.js "task" [--path file] [--json]');
        process.exit(1);
    }
    const r = spawnSync(
        process.execPath,
        [
            path.join(__dirname, 'context-engine.js'),
            task,
            ...paths.flatMap((p) => ['--path', p]),
            '--json',
        ],
        { cwd: process.cwd(), encoding: 'utf8' },
    );
    if (r.status !== 0) {
        process.stderr.write(r.stderr || 'context-engine failed\n');
        process.exit(r.status || 1);
    }
    const context = JSON.parse(r.stdout);
    const metrics = calculateMetrics(context);
    const qualityConfig = contextQuality.loadConfig(ROOT);
    const output = {
        ...metrics,
        task: context.task,
        route: context.route,
        selected: context.selected,
        quality: contextQuality.evaluate(metrics, qualityConfig),
    };
    if (json) console.log(JSON.stringify(output, null, 2));
    else {
        console.log('FAIF D6 Context Quality Metrics');
        console.log(
            `Estimated tokens: ${metrics.size.estimatedTokens.toLocaleString()} (${metrics.size.status})`,
        );
        console.log(`Task-term coverage: ${(metrics.coverage.taskTermCoverage * 100).toFixed(1)}%`);
        console.log(`Signal coverage: ${(metrics.coverage.signalCoverage * 100).toFixed(1)}%`);
        console.log(`Relevance: ${metrics.relevance.score.toFixed(3)}`);
        console.log(
            `Redundancy: ${metrics.redundancy.score.toFixed(3)} (${metrics.redundancy.duplicatedRisk})`,
        );
        console.log(`Context efficiency: ${metrics.quality.contextEfficiency.toFixed(3)}`);
    }
}

if (require.main === module) main();
module.exports = { calculateMetrics, contentItems, jaccard, tokenize };
