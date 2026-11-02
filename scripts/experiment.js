#!/usr/bin/env node
// FAIF experiment advisory dispatcher (C1 consolidation, group 1/5).
// Absorbs five v2.17-v2.20 modules behind one CLI file:
//   experiment-design.js, experiment-execution.js, statistical-outcome-analysis.js,
//   experiment-reproducibility.js, experiment-lifecycle.js
//
// Subcommands preserve the former npm surface verbatim:
//   design | design:save | design:validate
//   execute | execution:validate | execution:summary
//   stats | stats:validate
//   reproducibility | reproducibility:validate
//   lifecycle | lifecycle:save | lifecycle:validate | schedule
//
// Module bodies below are moved verbatim (no re-indentation); only four
// mechanical edits per module: the shebang is dropped, the fs/path/crypto
// requires come from the dispatcher scope, inter-module requires bind to the
// sibling IIFE namespaces instead of their former files, and main() takes an
// explicit argv array instead of reading process.argv itself.
//
// Old module APIs stay exported for runtime.js, the test suite and sibling
// scripts: require("./experiment").design / .execution / .reproducibility /
// .lifecycle / .stats.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// (was scripts/experiment-design.js)
const design = (() => {
    // FAIF v2.17 — Experiment Design.
    // Produces explicit experiment plans; it never runs experiments or claims causality.
    const CONFIG = JSON.parse(
        fs.readFileSync(path.join(__dirname, '..', 'config', 'experiment-design-v2.json'), 'utf8'),
    );
    const registry = require('./regression').regressionRegistry;
    const portfolio = require('./validation-intel').validationPortfolio;
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function hash(s) {
        return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 12);
    }
    function read(p) {
        const f = path.join(p, CONFIG.root, CONFIG.designFile);
        if (!fs.existsSync(f)) return [];
        return fs
            .readFileSync(f, 'utf8')
            .split(/\r?\n/)
            .filter(Boolean)
            .slice(-CONFIG.maxDesigns)
            .flatMap((x) => {
                try {
                    return [JSON.parse(x)];
                } catch {
                    return [];
                }
            });
    }
    function build(p, task = '') {
        const reg = registry.buildRegistry(p);
        const recurring = reg.regressions.filter((r) => r.recurring);
        const required = [];
        const taskLabel = task || 'recurring regression validation';
        const out = [];
        for (const r of recurring) {
            const profiles = [...new Set((r.profiles || []).slice(0, CONFIG.maxProfiles))];
            const pf = portfolio.optimize(p, []);
            const selected = [...new Set([...profiles, ...(pf.selected || [])])].slice(
                0,
                CONFIG.maxProfiles,
            );
            out.push({
                schemaVersion: 1,
                id: `design-${hash(r.fingerprint)}`,
                at: new Date().toISOString(),
                designType: 'regression-validation',
                task: taskLabel,
                fingerprint: r.fingerprint,
                question: `Does the selected validation portfolio detect recurrence of ${r.fingerprint}?`,
                control: {
                    taskIdentity: taskLabel,
                    repositoryState: 'capture-before-and-after',
                    requiredProfiles: profiles,
                },
                variants: [
                    { name: 'A', profiles: [], role: 'control' },
                    { name: 'B', profiles: selected, role: 'treatment' },
                ],
                randomization: {
                    required: true,
                    policy: CONFIG.randomizationPolicy,
                    executor: 'host-agent',
                },
                outcome: 'PENDING',
                causalClaim: 'NONE',
                notes: 'Design only; execute and record variants separately.',
            });
        }
        if (!out.length) {
            const pf = portfolio.optimize(p, []);
            out.push({
                schemaVersion: 1,
                id: `design-${hash(taskLabel)}`,
                at: new Date().toISOString(),
                designType: 'portfolio-comparison',
                task: taskLabel,
                question:
                    'Does the advisory validation portfolio change the observed validation outcome?',
                control: {
                    taskIdentity: taskLabel,
                    repositoryState: 'capture-before-and-after',
                    requiredProfiles: [],
                },
                variants: [
                    { name: 'A', profiles: [], role: 'control' },
                    {
                        name: 'B',
                        profiles: (pf.selected || []).slice(0, CONFIG.maxProfiles),
                        role: 'treatment',
                    },
                ],
                randomization: {
                    required: true,
                    policy: CONFIG.randomizationPolicy,
                    executor: 'host-agent',
                },
                outcome: 'PENDING',
                causalClaim: 'NONE',
                notes: 'Design only; no experiment is executed by FAIF.',
            });
        }
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            designs: out,
            summary: { designs: out.length, recurring: recurring.length, causalClaims: 0 },
        };
    }
    function save(p, r) {
        const f = path.join(p, CONFIG.root, CONFIG.designFile);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        for (const d of r.designs) fs.appendFileSync(f, JSON.stringify(d) + '\n');
        return f;
    }
    function validate(p) {
        const r = build(p),
            problems = [];
        for (const d of r.designs) {
            if (!d.id || !d.task || !d.control || d.causalClaim !== 'NONE')
                problems.push(`${d.id || 'design'}: invalid design contract`);
            if (!d.variants || d.variants.length < 2)
                problems.push(`${d.id}: requires control and treatment variants`);
            if (d.randomization?.policy !== CONFIG.randomizationPolicy)
                problems.push(`${d.id}: invalid randomization policy`);
            if ((d.variants || []).some((v) => (v.profiles || []).length > CONFIG.maxProfiles))
                problems.push(`${d.id}: too many profiles`);
        }
        return { status: problems.length ? 'FAIL' : 'PASS', designs: r.designs.length, problems };
    }
    function main(a) {
        const p = projectOf(a),
            task = a.find((x) => x.startsWith('--task='))?.slice(7) || '';
        const r = build(p, task);
        if (a.includes('--save')) console.log(`designs: ${save(p, r)}`);
        else if (a.includes('--validate')) {
            const v = validate(p);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
        } else console.log(JSON.stringify(r, null, 2));
    }
    return { read, build, save, validate, main };
})();

// (was scripts/experiment-execution.js)
const execution = (() => {
    // FAIF v2.18 — Experiment Execution Evidence.
    // Stores host-executed experiment observations with reproducibility evidence.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'experiment-execution-v2.json'),
            'utf8',
        ),
    );
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function file(p) {
        return path.join(p, CONFIG.root, CONFIG.executionFile);
    }
    function countOnDisk(p) {
        const f = file(p);
        if (!fs.existsSync(f)) return 0;
        return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).length;
    }
    // Shared disclosure for every validator over this file: the reader keeps the
    // last maxRecords rows, so a verdict computed over that window must be able to
    // say the read was partial and how much of the file it never saw — the same
    // rule execution.validate already follows on its own.
    function windowReport(p) {
        const rows = read(p),
            onDisk = countOnDisk(p);
        const unreadable = Math.max(0, Math.min(onDisk, CONFIG.maxRecords) - rows.length);
        return {
            records: rows.length,
            maxRecords: CONFIG.maxRecords,
            recordsOnDisk: onDisk,
            unreadableRecords: unreadable,
            windowed: onDisk > rows.length,
            problems:
                unreadable > 0
                    ? [`${unreadable} of ${onDisk} execution record line(s) are unreadable JSON`]
                    : [],
        };
    }
    function read(p) {
        const f = file(p);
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
    function hash(s) {
        return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
    }
    function record(p, x = {}) {
        for (const k of CONFIG.requiredFields) if (!x[k]) throw new Error(`required field: ${k}`);
        if (!CONFIG.allowedOutcomes.includes(x.outcome))
            throw new Error(`invalid outcome: ${x.outcome}`);
        const r = {
            schemaVersion: 1,
            id: `exec-${Date.now()}-${hash(JSON.stringify(x))}`,
            at: new Date().toISOString(),
            experimentId: String(x.experimentId),
            task: String(x.task),
            variant: String(x.variant),
            outcome: x.outcome,
            runId: String(x.runId),
            repositoryStateHash: String(x.repositoryStateHash),
            environmentId: String(x.environmentId),
            commandFingerprint: String(x.commandFingerprint),
            inputFingerprint: String(x.inputFingerprint),
            profiles: [...new Set((x.profiles || []).slice(0, CONFIG.maxProfiles))],
            sourceId: String(x.sourceId || ''),
            designId: String(x.designId || ''),
            validationStatus: String(x.validationStatus || x.outcome),
            notes: String(x.notes || ''),
        };
        fs.mkdirSync(path.dirname(file(p)), { recursive: true });
        fs.appendFileSync(file(p), JSON.stringify(r) + '\n');
        return r;
    }
    function validate(p) {
        const rows = read(p),
            problems = [];
        for (const r of rows) {
            for (const k of CONFIG.requiredFields)
                if (!r[k]) problems.push(`${r.id || 'execution'}: missing ${k}`);
            if (!CONFIG.allowedOutcomes.includes(r.outcome))
                problems.push(`${r.id}: invalid outcome`);
            if ((r.profiles || []).length > CONFIG.maxProfiles)
                problems.push(`${r.id}: too many profiles`);
        }
        const ids = new Set();
        for (const r of rows) {
            if (ids.has(r.id)) problems.push(`${r.id}: duplicate id`);
            ids.add(r.id);
        }
        const onDisk = countOnDisk(p);
        // Same reasoning as replication.js: windowing legitimately drops the oldest
        // lines past maxRecords, so only a positive shortfall inside the window is a
        // problem. Without it, a results file whose every line was unreadable validated
        // as PASS with records 0 while reporting recordsOnDisk 1.
        const unreadable = Math.max(0, Math.min(onDisk, CONFIG.maxRecords) - rows.length);
        if (unreadable > 0)
            problems.push(
                `${unreadable} of ${onDisk} execution record line(s) are unreadable JSON`,
            );
        return {
            status: problems.length ? 'FAIL' : 'PASS',
            records: rows.length,
            maxRecords: CONFIG.maxRecords,
            recordsOnDisk: onDisk,
            unreadableRecords: unreadable,
            windowed: onDisk > rows.length,
            problems,
        };
    }
    function summary(p) {
        const rows = read(p);
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            records: rows.length,
            experiments: [...new Set(rows.map((r) => r.experimentId))].length,
            variants: [...new Set(rows.map((r) => r.variant))].length,
            outcomes: Object.fromEntries(
                CONFIG.allowedOutcomes.map((o) => [o, rows.filter((r) => r.outcome === o).length]),
            ),
        };
    }
    function main(a) {
        const p = projectOf(a),
            get = (k) => a.find((x) => x.startsWith(`--${k}=`))?.slice(k.length + 3);
        if (a.includes('record')) {
            console.log(
                JSON.stringify(
                    record(p, {
                        experimentId: get('experiment-id'),
                        task: get('task'),
                        variant: get('variant'),
                        outcome: get('outcome'),
                        runId: get('run-id'),
                        repositoryStateHash: get('repo-state'),
                        environmentId: get('environment-id'),
                        commandFingerprint: get('command-fingerprint'),
                        inputFingerprint: get('input-fingerprint'),
                        profiles: (get('profiles') || '').split(',').filter(Boolean),
                        sourceId: get('source-id'),
                        designId: get('design-id'),
                        validationStatus: get('validation-status'),
                        notes: get('notes'),
                    }),
                    null,
                    2,
                ),
            );
            return;
        }
        if (a.includes('validate')) {
            const r = validate(p);
            console.log(JSON.stringify(r, null, 2));
            if (r.status === 'FAIL') process.exit(1);
            return;
        }
        console.log(JSON.stringify(summary(p), null, 2));
    }
    return { read, record, validate, summary, windowReport, main };
})();

// (was scripts/statistical-outcome-analysis.js)
const stats = (() => {
    // FAIF v2.18 — Statistical Outcome Analysis.
    // Descriptive binary-outcome statistics only; never identifies causal effects.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'statistical-outcome-v2.json'),
            'utf8',
        ),
    );
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function wilson(success, n, z) {
        if (!n) return { low: null, high: null };
        const p = success / n,
            den = 1 + (z * z) / n,
            center = p + (z * z) / (2 * n),
            spread = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
        return {
            low: Math.max(0, (center - spread) / den),
            high: Math.min(1, (center + spread) / den),
        };
    }
    function groups(rows) {
        const m = new Map();
        for (const r of rows) {
            if (!m.has(r.experimentId)) m.set(r.experimentId, new Map());
            const g = m.get(r.experimentId);
            if (!g.has(r.variant)) g.set(r.variant, []);
            g.get(r.variant).push(r);
        }
        return m;
    }
    function analyse(p) {
        const rows = execution.read(p),
            experiments = [];
        for (const [experimentId, variants] of groups(rows)) {
            const stats = [];
            for (const [variant, rs] of variants) {
                const n = rs.filter(
                    (r) =>
                        CONFIG.successOutcomes.includes(r.outcome) ||
                        CONFIG.failureOutcomes.includes(r.outcome),
                ).length;
                const success = rs.filter((r) => CONFIG.successOutcomes.includes(r.outcome)).length;
                const inconclusive = rs.filter(
                    (r) =>
                        !CONFIG.successOutcomes.includes(r.outcome) &&
                        !CONFIG.failureOutcomes.includes(r.outcome),
                ).length;
                const rate = n ? success / n : null;
                stats.push({
                    variant,
                    n,
                    success,
                    fail: n - success,
                    inconclusive,
                    successRate: rate,
                    confidence95: wilson(success, n, CONFIG.confidenceZ),
                    sufficient: n >= CONFIG.minObservationsPerVariant,
                });
            }
            let comparison = null;
            if (stats.length >= 2) {
                const [a, b] = stats;
                comparison = {
                    variants: [a.variant, b.variant],
                    successRateDifference:
                        a.successRate === null || b.successRate === null
                            ? null
                            : b.successRate - a.successRate,
                    absoluteDifferenceDefined: a.successRate !== null && b.successRate !== null,
                    interpretation: 'descriptive difference only; not a causal effect',
                };
            }
            experiments.push({ experimentId, variants: stats, comparison, causalClaim: 'NONE' });
        }
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            experiments,
            summary: {
                experiments: experiments.length,
                observations: rows.length,
                sufficientExperiments: experiments.filter(
                    (e) => e.variants.length >= 2 && e.variants.every((v) => v.sufficient),
                ).length,
                causalClaims: 0,
            },
        };
    }
    function validate(p) {
        const r = analyse(p),
            problems = [];
        for (const e of r.experiments) {
            if (e.causalClaim !== 'NONE')
                problems.push(`${e.experimentId}: causal claim is prohibited`);
            for (const v of e.variants) {
                if (v.n < 0 || v.success < 0 || v.success > v.n)
                    problems.push(`${e.experimentId}/${v.variant}: invalid counts`);
            }
        }
        const w = execution.windowReport(p);
        problems.push(...w.problems);
        return {
            status: problems.length ? 'FAIL' : 'PASS',
            summary: r.summary,
            records: w.records,
            maxRecords: w.maxRecords,
            recordsOnDisk: w.recordsOnDisk,
            unreadableRecords: w.unreadableRecords,
            windowed: w.windowed,
            problems,
        };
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
    return { wilson, analyse, validate, main };
})();

// (was scripts/experiment-reproducibility.js)
const reproducibility = (() => {
    // FAIF v2.19 — Experiment Reproducibility.
    // Reconciles execution records into replication groups without claiming causality.
    const CONFIG = JSON.parse(
        fs.readFileSync(path.join(__dirname, '..', 'config', 'reproducibility-v2.json'), 'utf8'),
    );
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function hash(s) {
        return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
    }
    function fingerprint(r) {
        return hash(
            [
                r.experimentId,
                r.task,
                r.variant,
                r.repositoryStateHash,
                r.environmentId,
                r.commandFingerprint,
                r.inputFingerprint,
            ].join('|'),
        );
    }
    function analyse(p) {
        const rows = execution.read(p);
        const groups = new Map();
        for (const r of rows) {
            const key = [r.experimentId, r.variant, r.task].join('|');
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(r);
        }
        const replications = [];
        for (const [key, rs] of groups) {
            const base = rs[0],
                mismatches = [];
            for (const r of rs.slice(1)) {
                for (const [k, flag] of [
                    ['repositoryStateHash', 'requireSameRepositoryStateForReplication'],
                    ['task', 'requireSameTaskForReplication'],
                    ['commandFingerprint', 'requireSameCommandFingerprintForReplication'],
                ])
                    if (CONFIG[flag] && r[k] !== base[k]) mismatches.push(`${r.id}: ${k} differs`);
            }
            replications.push({
                key,
                experimentId: base.experimentId,
                variant: base.variant,
                observations: rs.length,
                runIds: [...new Set(rs.map((r) => r.runId))],
                replicationFingerprint: fingerprint(base),
                reproducible: mismatches.length === 0 && rs.length > 0,
                mismatches,
            });
        }
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            replications,
            summary: {
                groups: replications.length,
                reproducibleGroups: replications.filter((x) => x.reproducible).length,
                nonReproducibleGroups: replications.filter((x) => !x.reproducible).length,
                observations: rows.length,
            },
            causalClaim: 'NONE',
        };
    }
    function validate(p) {
        const r = analyse(p),
            problems = [];
        if (r.causalClaim !== 'NONE') problems.push('causal claim is prohibited');
        for (const g of r.replications)
            for (const m of g.mismatches) problems.push(`${g.key}: ${m}`);
        const w = execution.windowReport(p);
        problems.push(...w.problems);
        return {
            status: problems.length ? 'FAIL' : 'PASS',
            summary: r.summary,
            records: w.records,
            maxRecords: w.maxRecords,
            recordsOnDisk: w.recordsOnDisk,
            unreadableRecords: w.unreadableRecords,
            windowed: w.windowed,
            problems,
        };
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
    return { analyse, validate, fingerprint, main };
})();

// (was scripts/experiment-lifecycle.js)
const lifecycle = (() => {
    // FAIF v2.20 — Replication Scheduling + Evidence Lifecycle Management.
    // Lifecycle metadata is advisory. It never executes experiments or infers causality.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'experiment-lifecycle-v2.json'),
            'utf8',
        ),
    );
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function file(p, n) {
        return path.join(p, CONFIG.root, n);
    }
    function readFile(p, n) {
        const f = file(p, n);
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
    function ageDays(at, now = Date.now()) {
        const t = Date.parse(at);
        return Number.isFinite(t) ? Math.max(0, (now - t) / 86400000) : Infinity;
    }
    function status(at, archived = false, now = Date.now()) {
        if (archived) return 'ARCHIVED';
        const d = ageDays(at, now);
        if (!Number.isFinite(d)) return 'UNKNOWN';
        if (d >= CONFIG.expireAfterDays) return 'EXPIRED';
        if (d >= CONFIG.staleAfterDays) return 'STALE';
        return 'FRESH';
    }
    function lifecycle(p, now = Date.now()) {
        const rows = execution.read(p),
            groups = new Map();
        for (const r of rows) {
            const k = r.experimentId;
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(r);
        }
        const items = [];
        for (const [id, rs] of groups) {
            const latest = rs.slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
            const rep = reproducibility
                .analyse(p)
                .replications.filter((x) => x.experimentId === id);
            items.push({
                experimentId: id,
                latestAt: latest.at,
                observations: rs.length,
                status: status(latest.at, false, now),
                latestOutcome: latest.outcome,
                reproducibleGroups: rep.filter((x) => x.reproducible).length,
                replicationGroups: rep.length,
                causalClaim: 'NONE',
            });
        }
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            items,
            summary: {
                experiments: items.length,
                fresh: items.filter((x) => x.status === 'FRESH').length,
                stale: items.filter((x) => x.status === 'STALE').length,
                expired: items.filter((x) => x.status === 'EXPIRED').length,
                archived: 0,
            },
            causalClaim: 'NONE',
        };
    }
    function schedule(p, now = Date.now()) {
        const l = lifecycle(p, now),
            out = l.items.map((x) => {
                const d = ageDays(x.latestAt, now);
                // An unparseable latestAt yields Infinity, and Infinity >= interval is true —
                // so without this the scheduler reported DUE with ageDays null (Infinity does
                // not survive JSON) and reason 'replication interval elapsed' over evidence
                // whose age was never measured. lifecycle() already reports UNKNOWN for this
                // input; the schedule cannot decide, so it is BLOCKED like EXPIRED — a human
                // reviews the evidence — rather than DUE on an unmeasured age.
                if (!Number.isFinite(d))
                    return {
                        experimentId: x.experimentId,
                        status: 'BLOCKED',
                        ageDays: null,
                        intervalDays: CONFIG.defaultReplicationIntervalDays,
                        reason: 'latest evidence timestamp is not a readable date — human review required',
                        execution: 'HOST_OWNED',
                        causalClaim: 'NONE',
                    };
                const due = d >= CONFIG.defaultReplicationIntervalDays;
                return {
                    experimentId: x.experimentId,
                    status: x.status === 'EXPIRED' ? 'BLOCKED' : due ? 'DUE' : 'NOT_DUE',
                    ageDays: Number(d.toFixed(2)),
                    intervalDays: CONFIG.defaultReplicationIntervalDays,
                    reason:
                        x.status === 'EXPIRED'
                            ? 'expired evidence requires human review'
                            : due
                              ? 'replication interval elapsed'
                              : 'replication interval not elapsed',
                    execution: 'HOST_OWNED',
                    causalClaim: 'NONE',
                };
            });
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            schedule: out,
            summary: {
                due: out.filter((x) => x.status === 'DUE').length,
                notDue: out.filter((x) => x.status === 'NOT_DUE').length,
                blocked: out.filter((x) => x.status === 'BLOCKED').length,
            },
            executionPolicy: 'HOST_OWNED',
            causalClaim: 'NONE',
        };
    }
    function save(p, r, n) {
        fs.mkdirSync(file(p, ''), { recursive: true });
        fs.appendFileSync(file(p, n), JSON.stringify(r) + '\n');
        return r;
    }
    function validate(p) {
        const l = lifecycle(p),
            s = schedule(p),
            problems = [];
        if (l.causalClaim !== 'NONE' || s.causalClaim !== 'NONE')
            problems.push('causal claim is prohibited');
        for (const x of l.items)
            if (!CONFIG.statuses.includes(x.status))
                problems.push(`${x.experimentId}: invalid lifecycle status`);
        for (const x of s.schedule)
            if (!CONFIG.scheduleStatuses.includes(x.status))
                problems.push(`${x.experimentId}: invalid schedule status`);
        const w = execution.windowReport(p);
        problems.push(...w.problems);
        return {
            status: problems.length ? 'FAIL' : 'PASS',
            lifecycle: l.summary,
            schedule: s.summary,
            records: w.records,
            maxRecords: w.maxRecords,
            recordsOnDisk: w.recordsOnDisk,
            unreadableRecords: w.unreadableRecords,
            windowed: w.windowed,
            problems,
        };
    }
    function main(a) {
        const p = projectOf(a);
        const l = lifecycle(p),
            s = schedule(p);
        if (a.includes('--save')) {
            save(p, l, 'lifecycle.jsonl');
            save(p, s, 'schedule.jsonl');
        }
        console.log(JSON.stringify({ lifecycle: l, schedule: s }, null, 2));
        if (a.includes('--validate')) {
            const v = validate(p);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
        }
    }
    return { ageDays, status, lifecycle, schedule, validate, main };
})();

// ---------------------------------------------------------------- CLI router
const ROUTES = {
    design: (r) => design.main(r),
    'design:save': (r) => design.main(['--save', ...r]),
    'design:validate': (r) => design.main(['--validate', ...r]),
    execute: (r) => execution.main(['record', ...r]),
    'execution:validate': (r) => execution.main(['validate', ...r]),
    'execution:summary': (r) => execution.main(r),
    stats: (r) => stats.main(r),
    'stats:validate': (r) => stats.main(['--validate', ...r]),
    reproducibility: (r) => reproducibility.main(r),
    'reproducibility:validate': (r) => reproducibility.main(['--validate', ...r]),
    lifecycle: (r) => lifecycle.main(r),
    'lifecycle:save': (r) => lifecycle.main(['--save', ...r]),
    'lifecycle:validate': (r) => lifecycle.main(['--validate', ...r]),
    schedule: (r) => lifecycle.main(r),
};
function main() {
    const [command, ...rest] = process.argv.slice(2);
    const route = ROUTES[command];
    if (!route) {
        console.log(`experiment: unknown subcommand '${command || ''}'`);
        console.log(
            'usage: node scripts/experiment.js <' +
                Object.keys(ROUTES).join(' | ') +
                '> [--project=...]',
        );
        process.exit(1);
    }
    route(rest);
}
if (require.main === module) main();
module.exports = { design, execution, stats, reproducibility, lifecycle };
