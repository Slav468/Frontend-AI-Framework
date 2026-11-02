#!/usr/bin/env node
// FAIF evidence advisory dispatcher (C1 consolidation, group 2/5).
// Absorbs eight v2.12-v2.23 modules behind one CLI file:
//   evidence-quality.js, evidence-provenance.js, counterfactual-validation.js,
//   provenance-reconciliation.js, evidence-quality-gates.js,
//   evidence-retention.js, evidence-archive-index.js, archive-integrity.js
//
// Subcommands preserve the former npm surface verbatim:
//   quality
//   provenance:record | provenance:validate | provenance:summary
//   counterfactual:record | counterfactual:compare | counterfactual:validate
//   reconcile | reconcile:validate
//   gates | gates:validate
//   retention | retention:save | retention:validate | retention:archive |
//   retention:archive:approve
//   archive:index | archive:index:save | archive:index:validate
//   archive:integrity | archive:integrity:validate
//
// Module bodies below are moved verbatim (no re-indentation); only four
// mechanical edits per module: the shebang is dropped, the fs/path/crypto
// requires come from the dispatcher scope, intra-group requires bind to the
// sibling IIFE namespaces instead of their former files, and main() takes an
// explicit argv array instead of reading process.argv itself.
//
// Old module APIs stay exported for runtime.js, the test suite and sibling
// scripts: require("./evidence").evidenceQuality / .evidenceProvenance /
// .counterfactualValidation / .provenanceReconciliation / .evidenceQualityGates
// / .evidenceRetention / .evidenceArchiveIndex / .archiveIntegrity.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Non-blank JSONL lines actually on disk. Every reader in this file keeps the
// last `maxRecords` entries as a bound, so a `records` count that does not carry
// this can only be reporting the window. The reader is copied into eight places
// across four modules; each of the four validators here needed this and none had
// it. Module scope on purpose — the modules are IIFEs and cannot see each other.
function jsonlLineCount(f) {
    try {
        return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).length;
    } catch {
        return 0;
    }
}

// (was scripts/evidence-quality.js)
const evidenceQuality = (() => {
    // FAIF Evidence Quality v2.12.
    // Scores verification evidence without replacing deterministic gates.
    const ROOT = path.resolve(__dirname, '..');
    const CONFIG = JSON.parse(
        fs.readFileSync(path.join(ROOT, 'config', 'evidence-quality-v2.json'), 'utf8'),
    );

    function clamp(n) {
        return Math.max(0, Math.min(1, n));
    }
    function level(score) {
        return score >= CONFIG.levels.high
            ? 'HIGH'
            : score >= CONFIG.levels.medium
              ? 'MEDIUM'
              : 'LOW';
    }
    function scoreEvidence(input = {}) {
        const v = input.verification || {};
        const sr = input.selfReview || {};
        const judge = input.judge || {};
        let score = 0.5;
        const factors = [];
        if (v.status === 'PASS') {
            score += CONFIG.weights.deterministicPass;
            factors.push('deterministic-pass');
        } else if (v.status === 'FAIL') {
            score -= CONFIG.weights.deterministicFail;
            factors.push('deterministic-fail');
        } else factors.push(`deterministic-${String(v.status || 'unknown').toLowerCase()}`);
        if (sr.status === 'PASS') {
            score += CONFIG.weights.selfReviewPass;
            factors.push('self-review-pass');
        } else if (sr.status === 'FAIL') {
            score -= CONFIG.weights.selfReviewFail;
            factors.push('self-review-fail');
        }
        const ts = v.checks?.taskSignal?.status;
        if (ts === 'PASS') {
            score += CONFIG.weights.taskSignalPass;
            factors.push('task-signal-pass');
        } else if (ts === 'WARN') {
            score += CONFIG.weights.taskSignalWarn;
            factors.push('task-signal-warn');
        }
        if (judge.verdict === 'PASS') {
            score += CONFIG.weights.judgePass;
            factors.push('judge-pass');
        } else if (judge.verdict === 'REWORK') {
            score -= CONFIG.weights.judgeRework;
            factors.push('judge-rework');
        } else if (judge.verdict === 'INSUFFICIENT_EVIDENCE') {
            score -= CONFIG.weights.judgeInsufficient;
            factors.push('judge-insufficient');
        }
        if (input.targetedProfileHit) {
            score += CONFIG.weights.targetedProfileHit;
            factors.push('targeted-profile-hit');
        }
        if (input.targetedProfileMiss) {
            score -= CONFIG.weights.targetedProfileMiss;
            factors.push('targeted-profile-miss');
        }
        if (input.recurring) {
            score += CONFIG.weights.recurrence;
            factors.push('recurring-evidence');
        }
        const normalized = Number(clamp(score).toFixed(3));
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            score: normalized,
            level: level(normalized),
            factors,
        };
    }
    function main(a) {
        const get = (k) => a.find((x) => x.startsWith(`--${k}=`))?.slice(k.length + 3);
        const file = get('input');
        if (!file) {
            // This used to read `a.includes('--input') ? null : null` — both branches
            // null — so the flag was ignored and the command printed a score computed
            // from a fabricated PASS/PASS input. Any project got 1 / HIGH without a
            // single input being looked at. A number that looks like a measurement and
            // is invented is worse than no number.
            console.error('evidence: quality requires --input=<file.json>');
            console.error(
                '  expected: { "verification": {...}, "selfReview": {...}, "judge": {...} }',
            );
            process.exit(1);
        }
        let input;
        try {
            input = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
        } catch (error) {
            console.error(`evidence: cannot read --input=${file}: ${error.message}`);
            process.exit(1);
        }
        console.log(JSON.stringify(scoreEvidence(input), null, 2));
    }

    return { main, scoreEvidence, level };
})();

// (was scripts/evidence-provenance.js)
const evidenceProvenance = (() => {
    // FAIF v2.16 — Evidence Provenance.
    // Records where evidence came from and prevents derived claims from losing their source.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'evidence-provenance-v2.json'),
            'utf8',
        ),
    );
    function projectOf(args) {
        return path.resolve(
            (args.find((a) => a.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function file(project) {
        return path.join(project, CONFIG.root, CONFIG.recordFile);
    }
    function read(project) {
        const f = file(project);
        if (!fs.existsSync(f)) return [];
        return fs
            .readFileSync(f, 'utf8')
            .split(/\r?\n/)
            .filter(Boolean)
            .slice(-CONFIG.maxRecords)
            .flatMap((x) => {
                try {
                    return [JSON.parse(x)];
                } catch {
                    return [];
                }
            });
    }
    function clip(v) {
        return String(v ?? '').slice(0, CONFIG.maxFieldChars);
    }
    function record(project, input = {}) {
        const type = CONFIG.provenanceTypes.includes(input.provenanceType)
            ? input.provenanceType
            : 'manual';
        const claim = CONFIG.claimLevels.includes(input.claimLevel) ? input.claimLevel : 'observed';
        if (CONFIG.requireSourceForDerived && claim === 'inferred' && !input.sourceId)
            throw new Error('inferred evidence requires --source-id');
        const r = {
            schemaVersion: 1,
            id: `prov-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
            at: new Date().toISOString(),
            provenanceType: type,
            claimLevel: claim,
            sourceId: clip(input.sourceId || ''),
            task: clip(input.task || ''),
            eventType: clip(input.eventType || ''),
            subject: clip(input.subject || ''),
            value: input.value === undefined ? null : input.value,
            metadata: input.metadata || {},
        };
        fs.mkdirSync(path.dirname(file(project)), { recursive: true });
        fs.appendFileSync(file(project), JSON.stringify(r) + '\n');
        return r;
    }
    function summarize(project) {
        const rows = read(project);
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            records: rows.length,
            byProvenance: Object.fromEntries(
                CONFIG.provenanceTypes.map((x) => [
                    x,
                    rows.filter((r) => r.provenanceType === x).length,
                ]),
            ),
            byClaim: Object.fromEntries(
                CONFIG.claimLevels.map((x) => [x, rows.filter((r) => r.claimLevel === x).length]),
            ),
            derivedWithoutSource: rows.filter((r) => r.claimLevel === 'inferred' && !r.sourceId)
                .length,
        };
    }
    function validate(project) {
        const rows = read(project),
            problems = [];
        for (const r of rows) {
            if (!r.id || !r.at) problems.push('record missing id/at');
            if (!CONFIG.provenanceTypes.includes(r.provenanceType))
                problems.push(`unknown provenance type: ${r.provenanceType}`);
            if (!CONFIG.claimLevels.includes(r.claimLevel))
                problems.push(`unknown claim level: ${r.claimLevel}`);
            if (CONFIG.requireSourceForDerived && r.claimLevel === 'inferred' && !r.sourceId)
                problems.push(`${r.id}: inferred claim has no source`);
        }
        return {
            status: problems.length ? 'FAIL' : 'PASS',
            records: rows.length,
            maxRecords: CONFIG.maxRecords,
            recordsOnDisk: jsonlLineCount(file(project)),
            windowed: jsonlLineCount(file(project)) > rows.length,
            problems,
        };
    }
    function main(a) {
        const p = projectOf(a);
        if (a.includes('record')) {
            const get = (k) => a.find((x) => x.startsWith(`--${k}=`))?.slice(k.length + 3);
            const r = record(p, {
                provenanceType: get('provenance') || 'manual',
                claimLevel: get('claim') || 'observed',
                sourceId: get('source-id'),
                task: get('task'),
                eventType: get('event'),
                subject: get('subject'),
                value: get('value'),
            });
            console.log(JSON.stringify(r, null, 2));
            return;
        }
        if (a.includes('validate')) console.log(JSON.stringify(validate(p), null, 2));
        else console.log(JSON.stringify(summarize(p), null, 2));
    }
    return { main, read, record, summarize, validate };
})();

// (was scripts/counterfactual-validation.js)
const counterfactualValidation = (() => {
    // FAIF v2.16 — Counterfactual Validation Experiments.
    // Compares explicitly matched validation runs; it does not infer causality from them.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'counterfactual-validation-v2.json'),
            'utf8',
        ),
    );
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function file(p) {
        return path.join(p, CONFIG.root, CONFIG.experimentFile);
    }
    function read(p) {
        const f = file(p);
        if (!fs.existsSync(f)) return [];
        return fs
            .readFileSync(f, 'utf8')
            .split(/\r?\n/)
            .filter(Boolean)
            .slice(-CONFIG.maxExperiments)
            .flatMap((x) => {
                try {
                    return [JSON.parse(x)];
                } catch {
                    return [];
                }
            });
    }
    function hash(s) {
        return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 12);
    }
    function record(p, x) {
        if (!x.task) throw new Error('task is required');
        if (!CONFIG.allowedOutcomes.includes(x.outcome))
            throw new Error(`invalid outcome: ${x.outcome}`);
        const r = {
            schemaVersion: 1,
            id: `exp-${Date.now()}-${hash(JSON.stringify(x))}`,
            at: new Date().toISOString(),
            experimentId: x.experimentId || `task-${hash(x.task)}`,
            task: x.task,
            profiles: [...new Set((x.profiles || []).slice(0, CONFIG.maxProfiles))],
            variant: x.variant || 'A',
            outcome: x.outcome,
            sourceId: x.sourceId || '',
            matchedTask: x.matchedTask || x.task,
            notes: x.notes || '',
        };
        fs.mkdirSync(path.dirname(file(p)), { recursive: true });
        fs.appendFileSync(file(p), JSON.stringify(r) + '\n');
        return r;
    }
    function compare(p) {
        const rows = read(p),
            groups = new Map();
        for (const r of rows) {
            if (!groups.has(r.experimentId)) groups.set(r.experimentId, []);
            groups.get(r.experimentId).push(r);
        }
        const experiments = [];
        for (const [id, rs] of groups) {
            const variants = [...new Set(rs.map((r) => r.variant))];
            if (variants.length < 2) {
                experiments.push({
                    experimentId: id,
                    status: 'INCONCLUSIVE',
                    reason: 'requires at least two explicit variants',
                });
                continue;
            }
            const a = rs.find((r) => r.variant === variants[0]),
                b = rs.find((r) => r.variant === variants[1]);
            const matched =
                !!a && !!b && (!CONFIG.requireMatchedTask || a.matchedTask === b.matchedTask);
            experiments.push({
                experimentId: id,
                status: matched ? 'OBSERVED_DIFFERENCE' : 'INCONCLUSIVE',
                matchedTask: matched,
                difference:
                    matched && a.outcome !== b.outcome ? { from: a.outcome, to: b.outcome } : null,
                causalClaim: 'NONE',
            });
        }
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            experiments,
            summary: {
                total: experiments.length,
                matched: experiments.filter((x) => x.status === 'OBSERVED_DIFFERENCE').length,
                causalClaims: 0,
            },
        };
    }
    function countOnDisk(p) {
        const f = file(p);
        if (!fs.existsSync(f)) return 0;
        return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).length;
    }
    function validate(p) {
        const rows = read(p),
            problems = [];
        for (const r of rows) {
            if (!r.experimentId || !r.task)
                problems.push('experiment record missing experimentId/task');
            if (!CONFIG.allowedOutcomes.includes(r.outcome))
                problems.push(`${r.id}: invalid outcome`);
            if (r.profiles.length > CONFIG.maxProfiles) problems.push(`${r.id}: too many profiles`);
        }
        const onDisk = countOnDisk(p);
        // Windowing legitimately drops the oldest lines past maxExperiments, so only the
        // shortfall inside the window counts — the same rule as execution/causal/
        // replication validate. Without it a file whose every record was unreadable
        // validated as PASS with records 0 while recordsOnDisk said otherwise.
        const unreadable = Math.max(0, Math.min(onDisk, CONFIG.maxExperiments) - rows.length);
        if (unreadable > 0)
            problems.push(
                `${unreadable} of ${onDisk} counterfactual experiment line(s) are unreadable JSON`,
            );
        return {
            status: problems.length ? 'FAIL' : 'PASS',
            records: rows.length,
            maxRecords: CONFIG.maxExperiments,
            recordsOnDisk: onDisk,
            unreadableRecords: unreadable,
            windowed: onDisk > rows.length,
            problems,
        };
    }
    function main(a) {
        const p = projectOf(a);
        if (a.includes('record')) {
            const get = (k) => a.find((x) => x.startsWith(`--${k}=`))?.slice(k.length + 3);
            console.log(
                JSON.stringify(
                    record(p, {
                        experimentId: get('experiment-id'),
                        task: get('task'),
                        profiles: (get('profiles') || '').split(',').filter(Boolean),
                        variant: get('variant'),
                        outcome: get('outcome'),
                        sourceId: get('source-id'),
                        matchedTask: get('matched-task'),
                        notes: get('notes'),
                    }),
                    null,
                    2,
                ),
            );
            return;
        }
        if (a.includes('validate')) console.log(JSON.stringify(validate(p), null, 2));
        else console.log(JSON.stringify(compare(p), null, 2));
    }
    return { main, read, record, compare, validate };
})();

// (was scripts/provenance-reconciliation.js)
const provenanceReconciliation = (() => {
    // FAIF v2.17 — Evidence Provenance Reconciliation.
    // Reconciles evidence references across provenance, runtime and experiments.
    // Missing sources are unresolved evidence, never inferred evidence.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'provenance-reconciliation-v2.json'),
            'utf8',
        ),
    );
    const provenance = evidenceProvenance;
    const counterfactual = counterfactualValidation;
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    // An unparseable event line used to be dropped here in silence, so its timestamp
    // never entered the known-source set and reconcile() reported a healthy run with
    // no word about it. event-schema.js reads this same file and throws instead —
    // between the two readers the correct behaviour was already written down. The
    // shortfall inside the window is the same shape as replication.js: windowing
    // legitimately drops the oldest lines, so only a positive remainder is a problem.
    function events(p) {
        const f = path.join(p, '.faif', 'runtime-events.jsonl');
        if (!fs.existsSync(f)) return { rows: [], unreadable: 0 };
        const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean);
        const windowed = lines.slice(-CONFIG.maxRecords);
        const rows = windowed.flatMap((x) => {
            try {
                return [JSON.parse(x)];
            } catch {
                return [];
            }
        });
        return { rows, unreadable: windowed.length - rows.length };
    }
    function reconcile(p) {
        const rows = provenance.read(p),
            known = new Set(rows.map((r) => r.id));
        const ev = events(p);
        for (const e of ev.rows) known.add(`runtime:${e.at}`);
        const exps = counterfactual.read(p);
        for (const e of exps) known.add(e.id);
        const problems = [],
            unresolved = [];
        for (const r of rows) {
            if (r.claimLevel === 'inferred' && r.sourceId && !known.has(r.sourceId)) {
                problems.push(`${r.id}: source ${r.sourceId} not found`);
                unresolved.push(r.id);
            }
            if (CONFIG.requireTaskMatchForDerived && r.claimLevel === 'inferred' && r.sourceId) {
                const src = rows.find((x) => x.id === r.sourceId);
                if (src && src.task && r.task && src.task !== r.task)
                    problems.push(`${r.id}: derived evidence task does not match source task`);
            }
        }
        for (const e of exps) {
            if (e.sourceId && !known.has(e.sourceId))
                problems.push(`${e.id}: source ${e.sourceId} not found`);
        }
        if (ev.unreadable > 0)
            problems.push(`${ev.unreadable} runtime event line(s) are unreadable JSON`);
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            status: problems.length ? 'WARN' : 'PASS',
            summary: {
                provenanceRecords: rows.length,
                experiments: exps.length,
                knownSources: known.size,
                unresolved: unresolved.length,
                unreadableEventLines: ev.unreadable,
            },
            problems,
            policy: { unresolved: CONFIG.unresolvedPolicy, causalClaims: 'never inferred' },
        };
    }
    function validate(p) {
        const r = reconcile(p);
        return {
            status: r.problems.length ? 'FAIL' : 'PASS',
            summary: r.summary,
            problems: r.problems,
        };
    }
    function main(a) {
        const p = projectOf(a),
            r = reconcile(p);
        console.log(JSON.stringify(r, null, 2));
        if (a.includes('--validate')) {
            const v = validate(p);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
        }
    }
    return { main, reconcile, validate };
})();

// (was scripts/evidence-quality-gates.js)
const evidenceQualityGates = (() => {
    // FAIF v2.19 — Evidence Quality Gates.
    // Combines provenance, reproducibility and outcome sufficiency into an advisory gate.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'evidence-quality-gates-v2.json'),
            'utf8',
        ),
    );
    const provenance = provenanceReconciliation;
    const reproducibility = require('./experiment').reproducibility;
    const statistics = require('./experiment').stats;
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function analyse(p) {
        const prov = provenance.reconcile(p),
            rep = reproducibility.analyse(p),
            stats = statistics.analyse(p);
        const gates = [];
        gates.push({ name: 'provenance', status: prov.status, blocking: prov.status === 'FAIL' });
        gates.push({
            name: 'reproducibility',
            status: rep.summary.nonReproducibleGroups ? 'WARN' : 'PASS',
            blocking: false,
        });
        const sufficient = stats.experiments.every((e) => e.variants.every((v) => v.sufficient));
        gates.push({
            name: 'sample-sufficiency',
            status: sufficient ? 'PASS' : 'WARN',
            blocking: false,
        });
        const unresolved = prov.summary?.unresolved || 0;
        gates.push({
            name: 'unresolved-evidence',
            status: unresolved <= CONFIG.maxUnresolved ? 'PASS' : 'FAIL',
            blocking: unresolved > CONFIG.maxUnresolved,
        });
        const status = gates.some((g) => g.status === 'FAIL' && g.blocking)
            ? 'FAIL'
            : gates.some((g) => g.status === 'WARN')
              ? 'WARN'
              : 'PASS';
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            status,
            gates,
            summary: {
                experiments: stats.experiments.length,
                observations: stats.summary.observations,
                sufficientExperiments: stats.summary.sufficientExperiments,
                reproducibleGroups: rep.summary.reproducibleGroups,
                unresolved,
            },
            promotion: 'ADVISORY_ONLY',
            causalClaim: 'NONE',
        };
    }
    function validate(p) {
        const r = analyse(p),
            problems = [];
        if (r.causalClaim !== 'NONE') problems.push('causal claim is prohibited');
        if (r.promotion !== 'ADVISORY_ONLY') problems.push('promotion must remain advisory');
        for (const g of r.gates)
            if (!['PASS', 'WARN', 'FAIL'].includes(g.status))
                problems.push(`${g.name}: invalid status`);
        return { status: problems.length ? 'FAIL' : 'PASS', gateStatus: r.status, problems };
    }
    function main(a) {
        const p = projectOf(a),
            r = analyse(p);
        console.log(JSON.stringify(r, null, 2));
        if (a.includes('--validate')) {
            const v = validate(p);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
        }
    }
    return { main, analyse, validate };
})();

// (was scripts/evidence-retention.js)
const evidenceRetention = (() => {
    // FAIF v2.21 — Evidence Retention / Archival Policy.
    // Computes retention recommendations. Archival mutation requires explicit approval.
    const CONFIG = JSON.parse(
        fs.readFileSync(path.join(__dirname, '..', 'config', 'evidence-retention-v2.json'), 'utf8'),
    );
    const execution = require('./experiment').execution;
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function ageDays(at, now = Date.now()) {
        const t = Date.parse(at);
        return Number.isFinite(t) ? Math.max(0, (now - t) / 86400000) : Infinity;
    }
    function classify(row, now = Date.now()) {
        const age = ageDays(row.at, now);
        if (!Number.isFinite(age)) return 'RETAINED';
        if (age >= CONFIG.archiveAfterDays) return 'ARCHIVED';
        if (row.outcome === 'INCONCLUSIVE') return 'RETAINED';
        if (age >= 180) return 'EXPIRED';
        if (age >= 60) return 'STALE';
        return 'ACTIVE';
    }
    function analyse(p, now = Date.now()) {
        const rows = execution.read(p),
            recent = rows.slice(-CONFIG.retainRecentRecords),
            recentIds = new Set(recent.map((x) => x.id));
        const items = rows.map((r) => {
            const state = classify(r, now);
            const protectedRecent = recentIds.has(r.id);
            const archiveRecommended = state === 'ARCHIVED' && !protectedRecent;
            return {
                id: r.id,
                experimentId: r.experimentId,
                variant: r.variant,
                at: r.at,
                ageDays: Number(ageDays(r.at, now).toFixed(2)),
                state,
                retention: archiveRecommended ? 'ARCHIVE_RECOMMENDED' : 'RETAIN',
                approvalRequired: archiveRecommended,
                protectedRecent,
            };
        });
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date(now).toISOString(),
            items,
            summary: {
                records: items.length,
                active: items.filter((x) => x.state === 'ACTIVE').length,
                retained: items.filter((x) => x.retention === 'RETAIN').length,
                stale: items.filter((x) => x.state === 'STALE').length,
                expired: items.filter((x) => x.state === 'EXPIRED').length,
                archiveRecommended: items.filter((x) => x.state === 'ARCHIVED').length,
                recentProtected: items.filter((x) => recentIds.has(x.id)).length,
            },
            mutationPolicy: CONFIG.mutationPolicy,
            causalClaim: 'NONE',
        };
    }
    function save(p, r) {
        const f = path.join(p, CONFIG.root, CONFIG.retentionFile);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.appendFileSync(f, JSON.stringify(r) + '\n');
        return r;
    }
    function archive(p, approved = false, now = Date.now()) {
        if (!approved) throw new Error('archival mutation requires explicit approval');
        const report = analyse(p, now);
        const archived = report.items
            .filter(
                (x) =>
                    x.state === 'ARCHIVED' &&
                    x.retention === 'ARCHIVE_RECOMMENDED' &&
                    !x.id.startsWith('archived:'),
            )
            .map((x) => ({ ...x, state: 'ARCHIVED', archivedAt: new Date(now).toISOString() }));
        if (archived.length)
            save(p, {
                schemaVersion: 1,
                engine: CONFIG.engine,
                type: 'ARCHIVE_APPROVAL',
                approved: true,
                items: archived,
                causalClaim: 'NONE',
            });
        return { status: 'PASS', approved: true, archived: archived.length, causalClaim: 'NONE' };
    }
    function validate(p) {
        const r = analyse(p),
            problems = [];
        if (r.mutationPolicy !== 'EXPLICIT_APPROVAL_ONLY')
            problems.push('mutation policy must require explicit approval');
        if (r.causalClaim !== 'NONE') problems.push('causal claim is prohibited');
        for (const x of r.items)
            if (x.approvalRequired && x.retention !== 'ARCHIVE_RECOMMENDED')
                problems.push(`${x.id}: archive recommendation mismatch`);
        return { status: problems.length ? 'FAIL' : 'PASS', summary: r.summary, problems };
    }
    function main(a) {
        const p = projectOf(a);
        if (a.includes('archive')) {
            const r = archive(p, a.includes('--approve'));
            console.log(JSON.stringify(r, null, 2));
            return;
        }
        if (a.includes('--validate')) {
            const v = validate(p);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
            return;
        }
        const r = analyse(p);
        if (a.includes('--save')) save(p, r);
        console.log(JSON.stringify(r, null, 2));
    }
    return { main, ageDays, classify, analyse, save, archive, validate };
})();

// (was scripts/evidence-archive-index.js)
const evidenceArchiveIndex = (() => {
    // FAIF v2.22 — Evidence Archive Index.
    // Indexes explicit archival approval events without deleting or rewriting evidence.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'evidence-archive-index-v2.json'),
            'utf8',
        ),
    );
    const execution = require('./experiment').execution;
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function retentionRows(p) {
        const f = path.join(p, CONFIG.root, CONFIG.retentionFile);
        if (!fs.existsSync(f)) return [];
        return fs
            .readFileSync(f, 'utf8')
            .split(/\r?\n/)
            .filter(Boolean)
            .slice(-CONFIG.maxRecords)
            .flatMap((x) => {
                try {
                    return [JSON.parse(x)];
                } catch {
                    return [];
                }
            });
    }
    function build(p) {
        const exec = new Map(execution.read(p).map((x) => [x.id, x]));
        const events = retentionRows(p).filter(
            (x) => x.type === 'ARCHIVE_APPROVAL' && x.approved === true,
        );
        const items = [];
        const seen = new Set();
        for (const e of events) {
            for (const x of e.items || []) {
                if (seen.has(x.id)) continue;
                seen.add(x.id);
                items.push({
                    indexId: `archive-${x.id}`,
                    executionId: x.id,
                    experimentId: x.experimentId,
                    variant: x.variant,
                    archivedAt: x.archivedAt || e.generatedAt || null,
                    approvalRecordedAt: e.generatedAt || e.at || null,
                    sourceEvent: 'ARCHIVE_APPROVAL',
                    executionExists: exec.has(x.id),
                    causalClaim: 'NONE',
                });
            }
        }
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            items,
            summary: {
                entries: items.length,
                validReferences: items.filter((x) => x.executionExists).length,
                orphanReferences: items.filter((x) => !x.executionExists).length,
            },
            mutationPolicy: 'INDEX_ONLY',
            causalClaim: 'NONE',
        };
    }
    function save(p, r) {
        const f = path.join(p, CONFIG.root, CONFIG.indexFile);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.appendFileSync(f, JSON.stringify(r) + '\n');
        return r;
    }
    function validate(p) {
        const r = build(p),
            problems = [];
        if (r.causalClaim !== 'NONE') problems.push('causal claim is prohibited');
        if (r.mutationPolicy !== 'INDEX_ONLY') problems.push('index mutation policy mismatch');
        for (const x of r.items) {
            if (!x.executionId) problems.push('missing execution reference');
            if (!x.executionExists) problems.push(`${x.indexId}: orphan execution reference`);
        }
        return { status: problems.length ? 'FAIL' : 'PASS', summary: r.summary, problems };
    }
    function main(a) {
        const p = projectOf(a),
            r = build(p);
        if (a.includes('--validate')) {
            const v = validate(p);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
            return;
        }
        if (a.includes('--save')) save(p, r);
        console.log(JSON.stringify(r, null, 2));
    }
    return { main, retentionRows, build, save, validate };
})();

// (was scripts/archive-integrity.js)
const archiveIntegrity = (() => {
    // FAIF v2.23 — Archive Integrity Checks.
    // Verifies archive-index references, source execution records and duplicate/conflicting index entries.
    const CONFIG = JSON.parse(
        fs.readFileSync(path.join(__dirname, '..', 'config', 'archive-integrity-v2.json'), 'utf8'),
    );
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function readJsonl(p, name) {
        const f = path.join(p, CONFIG.root, name);
        if (!fs.existsSync(f)) return [];
        return fs
            .readFileSync(f, 'utf8')
            .split(/\r?\n/)
            .filter(Boolean)
            .slice(-CONFIG.maxRecords)
            .flatMap((x) => {
                try {
                    return [JSON.parse(x)];
                } catch {
                    return [];
                }
            });
    }
    // How many non-blank lines a JSONL file really holds. The readers below keep the
    // last `maxRecords` entries as a bound, so without this the summary could only
    // ever report the window and present it as the total.
    function lineCount(p, name) {
        const f = path.join(p, CONFIG.root, name);
        if (!fs.existsSync(f)) return 0;
        return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).length;
    }
    function check(p) {
        const exec = readJsonl(p, CONFIG.executionFile),
            idx = readJsonl(p, CONFIG.indexFile),
            ret = readJsonl(p, CONFIG.retentionFile);
        const onDisk = {
            execution: lineCount(p, CONFIG.executionFile),
            index: lineCount(p, CONFIG.indexFile),
        };
        const execIds = new Set(exec.map((x) => x.id));
        const approved = new Set();
        for (const e of ret.filter((x) => x.type === 'ARCHIVE_APPROVAL' && x.approved === true))
            for (const x of e.items || []) approved.add(x.id);
        const seen = new Map(),
            problems = [];
        for (const x of idx) {
            if (!x.executionId) problems.push('index entry missing executionId');
            if (CONFIG.requireExecutionReference && !execIds.has(x.executionId))
                problems.push(`${x.indexId || x.executionId}: missing execution reference`);
            if (!approved.has(x.executionId))
                problems.push(`${x.indexId || x.executionId}: no matching ARCHIVE_APPROVAL`);
            const prior = seen.get(x.executionId);
            if (
                prior &&
                JSON.stringify({ ...prior, indexId: undefined }) !==
                    JSON.stringify({ ...x, indexId: undefined })
            )
                problems.push(`${x.executionId}: conflicting duplicate index entries`);
            seen.set(x.executionId, x);
            if (x.causalClaim !== 'NONE')
                problems.push(`${x.indexId || x.executionId}: causal claim is prohibited`);
        }
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            status: problems.length ? 'FAIL' : 'PASS',
            summary: {
                executionRecords: exec.length,
                indexEntries: idx.length,
                approvedReferences: approved.size,
                checkedEntries: idx.length,
                maxRecords: CONFIG.maxRecords,
                recordsOnDisk: { execution: onDisk.execution, index: onDisk.index },
                windowed: onDisk.execution > exec.length || onDisk.index > idx.length,
            },
            problems,
            causalClaim: 'NONE',
        };
    }
    function main(a) {
        const p = projectOf(a),
            r = check(p);
        console.log(JSON.stringify(r, null, 2));
        if (a.includes('--validate') && r.status === 'FAIL') process.exit(1);
    }
    return { main, readJsonl, check };
})();

// ---------------------------------------------------------------- CLI router
const ROUTES = {
    quality: (r) => evidenceQuality.main(r),
    'provenance:record': (r) => evidenceProvenance.main(['record', ...r]),
    'provenance:validate': (r) => evidenceProvenance.main(['validate', ...r]),
    'provenance:summary': (r) => evidenceProvenance.main(r),
    'counterfactual:record': (r) => counterfactualValidation.main(['record', ...r]),
    'counterfactual:compare': (r) => counterfactualValidation.main(r),
    'counterfactual:validate': (r) => counterfactualValidation.main(['validate', ...r]),
    reconcile: (r) => provenanceReconciliation.main(r),
    'reconcile:validate': (r) => provenanceReconciliation.main(['--validate', ...r]),
    gates: (r) => evidenceQualityGates.main(r),
    'gates:validate': (r) => evidenceQualityGates.main(['--validate', ...r]),
    retention: (r) => evidenceRetention.main(r),
    'retention:save': (r) => evidenceRetention.main(['--save', ...r]),
    'retention:validate': (r) => evidenceRetention.main(['--validate', ...r]),
    'retention:archive': (r) => evidenceRetention.main(['archive', ...r]),
    'retention:archive:approve': (r) => evidenceRetention.main(['archive', '--approve', ...r]),
    'archive:index': (r) => evidenceArchiveIndex.main(r),
    'archive:index:save': (r) => evidenceArchiveIndex.main(['--save', ...r]),
    'archive:index:validate': (r) => evidenceArchiveIndex.main(['--validate', ...r]),
    'archive:integrity': (r) => archiveIntegrity.main(r),
    'archive:integrity:validate': (r) => archiveIntegrity.main(['--validate', ...r]),
};
function main() {
    const [command, ...rest] = process.argv.slice(2);
    const route = ROUTES[command];
    if (!route) {
        console.log(`evidence: unknown subcommand '${command || ''}'`);
        console.log(
            'usage: node scripts/evidence.js <' +
                Object.keys(ROUTES).join(' | ') +
                '> [--project=...]',
        );
        process.exit(1);
    }
    route(rest);
}
if (require.main === module) main();
module.exports = {
    evidenceQuality,
    evidenceProvenance,
    counterfactualValidation,
    provenanceReconciliation,
    evidenceQualityGates,
    evidenceRetention,
    evidenceArchiveIndex,
    archiveIntegrity,
};
