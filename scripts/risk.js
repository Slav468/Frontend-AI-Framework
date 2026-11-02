#!/usr/bin/env node
// FAIF Risk Engine v2.7. Scores task + changed paths + impact evidence.
const fs = require('fs');
const path = require('path');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'config', 'risk-v2.json'), 'utf8'),
);
function arg(name, fallback = '') {
    const hit = process.argv.find((a) => a.startsWith(`${name}=`));
    return hit ? hit.slice(name.length + 1) : fallback;
}
function scoreTask(task) {
    const lower = task.toLowerCase();
    const hits = [];
    for (const level of ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'])
        for (const k of CONFIG.keywords[level] || [])
            if (lower.includes(k.toLowerCase())) hits.push({ level, evidence: `task:${k}` });
    return hits;
}
function scorePaths(files) {
    const hits = [];
    for (const file of files) {
        const f = file.replace(/\\/g, '/').toLowerCase();
        for (const [level, patterns] of Object.entries(CONFIG.pathPatterns))
            for (const pattern of patterns) {
                const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
                const rxText = escaped
                    .replace(/\*\*\//g, '(?:.*/)?')
                    .replace(/\*\*/g, '.*')
                    .replace(/\*/g, '[^/]*');
                const rx = new RegExp('^' + rxText + '$');
                if (rx.test(f)) hits.push({ level, evidence: `path:${file}` });
            }
    }
    return hits;
}
function maxLevel(levels) {
    const order = CONFIG.levels;
    return order[Math.max(0, ...levels.map((x) => order.indexOf(x)))];
}
function analyze(task, files = [], impact = 'LOW') {
    const hits = [...scoreTask(task), ...scorePaths(files)];
    const levels = hits.map((x) => x.level);
    levels.push(impact);
    let risk = maxLevel(levels);
    // Broad blast radius raises risk one step, but never above CRITICAL.
    if (impact === 'HIGH' && risk === 'LOW') risk = 'MEDIUM';
    if (impact === 'CRITICAL') risk = 'CRITICAL';
    const required =
        risk === 'CRITICAL'
            ? ['inspection', 'impact-analysis', 'typecheck', 'lint', 'tests', 'build', 'review']
            : risk === 'HIGH'
              ? ['inspection', 'impact-analysis', 'relevant-tests', 'review']
              : risk === 'MEDIUM'
                ? ['inspection', 'relevant-tests']
                : ['targeted-validation'];
    return {
        schemaVersion: 1,
        engine: 'risk-v2',
        task,
        risk,
        impact,
        evidence: hits,
        requiredValidation: required,
        deterministic: true,
    };
}
function main() {
    const task = arg(
        '--task',
        process.argv
            .slice(2)
            .filter((x) => !x.startsWith('--'))
            .join(' '),
    );
    const files = arg('--files', '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
    const impact = arg('--impact', 'LOW');
    const report = analyze(task, files, impact);
    if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
    else
        console.log(
            `FAIF Risk Engine v2.7\nrisk: ${report.risk}\nimpact: ${report.impact}\nvalidation: ${report.requiredValidation.join(', ')}`,
        );
}
if (require.main === module) main();
module.exports = { analyze, scoreTask, scorePaths };
