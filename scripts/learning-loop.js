#!/usr/bin/env node
// FAIF Decision + Regression Learning Loop v2.10.
// Analyzes execution/review evidence into bounded candidates. It never silently
// promotes a candidate into a decision, constraint or global rule.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { review: selfReview } = require('./self-review');
const { buildReport } = require('./verification');

const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'learning-v2.json'), 'utf8'));
const TYPES = new Set(['decision', 'constraint', 'lesson', 'history', 'known-issue']);
const CONF = ['low', 'medium', 'high'];

function normalize(s) {
    return String(s || '')
        .replace(/\s+/g, ' ')
        .trim();
}
function slug(s) {
    return (
        normalize(s)
            .toLowerCase()
            .replace(/[^a-z0-9а-яё]+/gi, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 70) || 'candidate'
    );
}
function hash(s) {
    return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 12);
}
function candidateDir(root) {
    return path.join(root, CONFIG.candidateRoot);
}
function ensure(root) {
    fs.mkdirSync(candidateDir(root), { recursive: true });
}
function evidenceText(obj) {
    return JSON.stringify(obj, null, 2).slice(0, CONFIG.maxEvidenceChars);
}
function frontmatter(record) {
    const tags = (record.tags || []).map((x) => `  - ${x}`).join('\n');
    return [
        '---',
        `id: ${record.id}`,
        `type: ${record.type}`,
        `scope: ${record.scope}`,
        `priority: ${record.priority}`,
        `confidence: ${record.confidence}`,
        `status: ${record.status}`,
        `fingerprint: ${record.fingerprint || ''}`,
        'tags:',
        tags || '  - learning',
        '---',
        '',
        `# ${record.title}`,
        '',
        record.body,
        '',
    ].join('\n');
}
function readMemory(root) {
    const dir = path.join(root, CONFIG.memoryRoot);
    if (!fs.existsSync(dir)) return [];
    const out = [];
    function walk(d) {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const p = path.join(d, e.name);
            if (e.isDirectory()) walk(p);
            else if (e.name.endsWith('.md')) out.push(p);
        }
    }
    walk(dir);
    return out.map((f) => fs.readFileSync(f, 'utf8'));
}
function recurrence(root, fingerprint) {
    const hay = readMemory(root).join('\n').toLowerCase();
    return hay.split(fingerprint.toLowerCase()).length - 1;
}
function classify(task, review, verification) {
    const issues = [...(review.issues || []), ...(verification?.failures || [])]
        .map(normalize)
        .filter(Boolean);
    const risk = review.risk || 'LOW';
    const impact = review.impact || 'LOW';
    const base = `${task} ${issues.join(' ')}`.toLowerCase();
    const candidates = [];
    if (issues.length) {
        for (const issue of issues.slice(0, 5)) {
            const fp = hash(issue.toLowerCase().replace(/[^a-z0-9а-яё]+/gi, ' '));
            candidates.push({
                type: 'known-issue',
                title: `Observed issue: ${issue.slice(0, 100)}`,
                fingerprint: `issue:${fp}`,
                body: `Observed during task: ${task}\n\nIssue: ${issue}\n\nRisk: ${risk}\nImpact: ${impact}\n\nThis is a candidate only. Promote to a project constraint or decision only after recurrence/approval evidence.`,
                confidence: 'medium',
                priority: risk === 'CRITICAL' ? 'critical' : risk === 'HIGH' ? 'high' : 'medium',
                tags: ['learning', 'review-finding'],
            });
            if (/regression|test|bug|failure|incorrect|broken|does not|doesn't/i.test(issue)) {
                candidates.push({
                    type: 'lesson',
                    title: `Regression lesson: ${issue.slice(0, 100)}`,
                    fingerprint: `regression:${fp}`,
                    body: `Task: ${task}\n\nFailure/finding: ${issue}\n\nSuggested protection: add or strengthen a focused regression test where feasible.\n\nPromotion policy: recurring regression patterns may be promoted after evidence review; do not create global rules from one occurrence.`,
                    confidence: risk === 'HIGH' || impact === 'HIGH' ? 'high' : 'medium',
                    priority: risk === 'CRITICAL' ? 'critical' : 'high',
                    tags: ['learning', 'regression'],
                });
            }
        }
    }
    if (!issues.length && verification?.status === 'PASS' && review.status === 'PASS') {
        const fp = hash(`${task}|${review.risk}|${review.impact}`);
        candidates.push({
            type: 'history',
            title: `Successful execution: ${task.slice(0, 100)}`,
            fingerprint: `success:${fp}`,
            body: `Task completed with deterministic verification and self-review PASS.\n\nRisk: ${risk}\nImpact: ${impact}\n\nThis record is historical evidence, not a rule or guarantee.`,
            confidence: 'medium',
            priority: 'low',
            tags: ['learning', 'success'],
        });
    }
    if (
        /architecture|decision|choose|adopt|replace|standardize|constraint/i.test(base) &&
        review.status === 'PASS'
    ) {
        const fp = hash(task.toLowerCase());
        candidates.push({
            type: 'decision',
            title: `Decision candidate: ${task.slice(0, 100)}`,
            fingerprint: `decision:${fp}`,
            body: `Proposed decision derived from completed task: ${task}\n\nEvidence: deterministic verification=${verification?.status || 'unknown'}, self-review=${review.status}, risk=${risk}, impact=${impact}.\n\nRequires explicit approval before becoming an accepted project decision.`,
            confidence: 'medium',
            priority: 'high',
            tags: ['learning', 'decision-candidate'],
        });
    }
    return candidates;
}
function analyze(task, root, opts = {}) {
    const review = opts.review || selfReview(task, root, { noVerify: true });
    const verification =
        opts.verification || buildReport(root, task || null, { noRun: true, maxFiles: 12 });
    const candidates = classify(task, review, verification).map((c) => ({
        ...c,
        recurrence: recurrence(root, c.fingerprint),
        status: 'candidate',
    }));
    return {
        schemaVersion: 1,
        engine: CONFIG.engine,
        task,
        root,
        reviewStatus: review.status,
        verificationStatus: verification.status,
        candidates,
        evidence: {
            risk: review.risk,
            impact: review.impact,
            changedFiles: review.changedFiles || [],
        },
    };
}
function saveCandidates(root, report) {
    ensure(root);
    const files = [];
    for (const c of report.candidates.slice(0, CONFIG.maxCandidateFiles)) {
        const id = `${c.type.toUpperCase()}-CANDIDATE-${hash(c.fingerprint)}`;
        const file = path.join(candidateDir(root), `${slug(c.title)}-${hash(c.fingerprint)}.md`);
        const record = { ...c, id, status: 'candidate', scope: 'project' };
        fs.writeFileSync(file, frontmatter(record));
        files.push(file);
    }
    return files;
}
function capture(root, file, opts = {}) {
    // Resolve file path: if absolute, use as-is; if relative, try root/first, then root/candidates/
    let filePath;
    if (path.isAbsolute(file)) {
        filePath = file;
    } else {
        // Try root/<file>, root/<file>.md, root/candidates/<file>, root/candidates/<file>.md
        const candidates = [
            path.join(root, file),
            path.join(root, file + '.md'),
            path.join(root, 'candidates', file),
            path.join(root, 'candidates', file + '.md'),
        ];
        for (const p of candidates) {
            if (fs.existsSync(p)) {
                filePath = p;
                break;
            }
        }
        if (!filePath) {
            filePath = candidates[0]; // Will throw ENOENT
        }
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const type = (raw.match(/^type:\s*(.+)$/m) || [])[1];
    if (!TYPES.has(type)) throw new Error(`unsupported candidate type: ${type}`);
    if (['decision', 'constraint'].includes(type) && !opts.approve)
        throw new Error(`${type} capture requires --approve`);
    const id = (raw.match(/^id:\s*(.+)$/m) || [])[1] || `LEARNING-${Date.now()}`;
    const title = (raw.match(/^#\s+(.+)$/m) || [])[1] || id;
    const dir = path.join(
        root,
        CONFIG.memoryRoot,
        type === 'decision'
            ? 'decisions'
            : type === 'constraint'
              ? 'constraints'
              : type === 'known-issue'
                ? 'known-issues'
                : type === 'lesson'
                  ? 'lessons'
                  : 'history',
    );
    fs.mkdirSync(dir, { recursive: true });
    const dest = path.join(dir, `${slug(title)}-${hash(id)}.md`);
    const promoted = raw
        .replace(/^status:\s*candidate$/m, 'status: active')
        .replace(/^confidence:\s*medium$/m, 'confidence: high');
    fs.writeFileSync(dest, promoted);
    fs.rmSync(file, { force: true });
    return dest;
}
function main() {
    const [command, ...args] = process.argv.slice(2);
    const root = path.resolve(
        (args.find((a) => a.startsWith('--project=')) || '').slice(10) || process.cwd(),
    );
    const task =
        (args.find((a) => a.startsWith('--task=')) || '').slice(7) ||
        args.filter((a) => !a.startsWith('--')).join(' ');
    if (command === 'analyze') {
        if (!task)
            throw new Error(
                'Usage: learning-loop.js analyze --task="..." [--project=dir] [--save] [--json]',
            );
        const report = analyze(task, root);
        if (args.includes('--save')) saveCandidates(root, report);
        if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
        else
            report.candidates.forEach((c) =>
                console.log(`[${c.type}] ${c.title} recurrence=${c.recurrence}`),
            );
        return;
    }
    if (command === 'capture') {
        const file = path.resolve(args.find((a) => !a.startsWith('--')) || '');
        if (!file) throw new Error('candidate file required');
        const dest = capture(root, file, { approve: args.includes('--approve') });
        console.log(`captured: ${dest}`);
        return;
    }
    if (command === 'validate') {
        ensure(root);
        const files = fs.readdirSync(candidateDir(root)).filter((f) => f.endsWith('.md'));
        console.log(`Learning candidates valid: ${files.length}`);
        return;
    }
    throw new Error('Usage: learning-loop.js <analyze|capture|validate>');
}
if (require.main === module) {
    try {
        main();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
}
module.exports = { analyze, classify, saveCandidates, capture };
