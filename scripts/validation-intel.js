#!/usr/bin/env node
// FAIF validation-intel advisory dispatcher (C1 consolidation, group 4/5).
// Absorbs six v2.12-v2.15 modules behind one CLI file:
//   validation-outcome-attribution.js, test-effectiveness.js,
//   causal-evidence-graph.js, adaptive-validation.js,
//   validation-portfolio.js, validation-policy-learning.js
//
// Subcommands preserve the former npm surface verbatim:
//   attribution:build | attribution:record | attribution:validate
//   test-effectiveness | test-effectiveness:validate
//   causal:build | causal:save | causal:validate
//   portfolio:build | portfolio:validate
//   adaptive:validate | adaptive:record | adaptive:validate:check
//   validation-policy:build | validation-policy:save | validation-policy:validate
//
// Module bodies below are moved verbatim (no re-indentation). Mechanical edits
// per module: the shebang is dropped, the fs/path/crypto requires come from the
// dispatcher scope, intra-group requires bind to sibling IIFE namespaces, and
// main() takes an explicit argv array instead of reading process.argv.
//
// Old module APIs stay exported for runtime.js, experiment.js and the test
// suite: require("./validation-intel").validationOutcomeAttribution /
// .testEffectiveness / .causalEvidenceGraph / .adaptiveValidation /
// .validationPortfolio / .validationPolicyLearning.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// (was scripts/validation-outcome-attribution.js)
const validationOutcomeAttribution = (() => {
    // FAIF v2.14 — Validation Outcome Attribution. Explicit evidence only.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'validation-outcome-attribution-v2.json'),
            'utf8',
        ),
    );
    function file(p) {
        return path.join(p, CONFIG.root, CONFIG.historyFile);
    }
    function read(project) {
        const f = file(project);
        if (!fs.existsSync(f)) return [];
        return fs
            .readFileSync(f, 'utf8')
            .split(/\r?\n/)
            .filter(Boolean)
            .slice(-CONFIG.maxHistory)
            .flatMap((x) => {
                try {
                    return [JSON.parse(x)];
                } catch {
                    return [];
                }
            });
    }
    // Non-blank JSONL lines actually on disk. The reader keeps the last
    // `maxHistory` entries as a bound, so an `observations` count without this can
    // only be reporting the window. Fifth instance of the silent-drop family
    // (evidence.js, experiment.js execution scope, replication.js result scope,
    // validation-intel.js causal readJsonl still open): a line inside the window
    // that does not parse is dropped by `read` and never reaches the loop in
    // `validate`, so without this a history file whose every record was unreadable
    // validated as PASS with observations=0.
    function jsonlLineCount(f) {
        try {
            return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).length;
        } catch {
            return 0;
        }
    }
    function record(project, event) {
        fs.mkdirSync(path.dirname(file(project)), { recursive: true });
        const row = { at: new Date().toISOString(), schemaVersion: 1, ...event };
        fs.appendFileSync(file(project), JSON.stringify(row) + '\n');
        return row;
    }
    function aggregate(project) {
        const m = new Map();
        for (const e of read(project)) {
            const k = e.fingerprint || 'unknown';
            const r = m.get(k) || {
                fingerprint: k,
                observations: 0,
                caught: 0,
                missed: 0,
                passes: 0,
                testAdded: 0,
                prevented: 0,
                reoccurred: 0,
            };
            r.observations++;
            if (e.outcome === 'CAUGHT') r.caught++;
            if (e.outcome === 'MISSED') r.missed++;
            if (e.outcome === 'PASS') r.passes++;
            if (e.testAdded) r.testAdded++;
            if (e.regressionOutcome === 'PREVENTED') r.prevented++;
            if (e.regressionOutcome === 'REOCCURRED') r.reoccurred++;
            m.set(k, r);
        }
        return [...m.values()].map((r) => ({
            ...r,
            attributionRate: Number((r.caught / Math.max(1, r.caught + r.missed)).toFixed(3)),
            effectivenessObservations: r.prevented + r.reoccurred,
            effectiveness:
                r.prevented + r.reoccurred
                    ? Number((r.prevented / (r.prevented + r.reoccurred)).toFixed(3))
                    : null,
        }));
    }
    function validate(project) {
        const p = [];
        for (const e of read(project)) {
            if (!e.fingerprint) p.push('attribution event missing fingerprint');
            if (!['CAUGHT', 'MISSED', 'PASS'].includes(e.outcome))
                p.push('invalid attribution outcome');
            if (e.regressionOutcome && !['PREVENTED', 'REOCCURRED'].includes(e.regressionOutcome))
                p.push('invalid regression outcome');
        }
        const rows = read(project);
        const onDisk = jsonlLineCount(file(project));
        // A line inside the window that did not parse is dropped by `read`, so it
        // never reaches the loop above and never becomes a problem. Windowing
        // legitimately drops the oldest lines beyond maxHistory, so only the shortfall
        // inside the window counts.
        const unreadable = Math.max(0, Math.min(onDisk, CONFIG.maxHistory) - rows.length);
        if (unreadable > 0)
            p.push(`${unreadable} of ${onDisk} attribution line(s) are unreadable JSON`);
        return {
            status: p.length ? 'FAIL' : 'PASS',
            observations: rows.length,
            maxHistory: CONFIG.maxHistory,
            observationsOnDisk: onDisk,
            unreadableRecords: unreadable,
            windowed: onDisk > rows.length,
            problems: p,
        };
    }
    function main(a) {
        const p = path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
        if (a[0] === 'record') {
            const e = {
                fingerprint: a.find((x) => x.startsWith('--fingerprint='))?.slice(13),
                profiles: (a.find((x) => x.startsWith('--profiles='))?.slice(11) || '')
                    .split(',')
                    .filter(Boolean),
                outcome: a.find((x) => x.startsWith('--outcome='))?.slice(10) || 'PASS',
                testAdded: a.includes('--test-added'),
                regressionOutcome: a.find((x) => x.startsWith('--regression-outcome='))?.slice(21),
            };
            console.log(JSON.stringify(record(p, e), null, 2));
            return;
        }
        if (a[0] === 'validate') {
            const v = validate(p);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
            return;
        }
        console.log(
            JSON.stringify(
                {
                    schemaVersion: 1,
                    engine: CONFIG.engine,
                    history: read(p).length,
                    byFingerprint: aggregate(p),
                },
                null,
                2,
            ),
        );
    }
    return { main, record, read, aggregate, validate };
})();

// (was scripts/test-effectiveness.js)
const testEffectiveness = (() => {
    // FAIF v2.14 — Test Effectiveness. Reports observed prevention, never inferred test existence.
    const attribution = validationOutcomeAttribution;
    const CONFIG = require('../config/test-effectiveness-v2.json');
    function build(project) {
        const rows = attribution.aggregate(project).filter((x) => x.testAdded);
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            items: rows.map((r) => ({
                ...r,
                status:
                    r.effectivenessObservations >= CONFIG.minObservations
                        ? r.effectiveness >= 0.5
                            ? 'EFFECTIVE'
                            : 'INEFFECTIVE'
                        : 'INSUFFICIENT_EVIDENCE',
            })),
            summary: {
                testsObserved: rows.length,
                effective: rows.filter((r) => r.status === 'EFFECTIVE').length,
            },
        };
    }
    function validate(project) {
        const r = build(project);
        return {
            status: r.items.every(
                (x) => x.effectiveness === null || (x.effectiveness >= 0 && x.effectiveness <= 1),
            )
                ? 'PASS'
                : 'FAIL',
            problems: [],
        };
    }
    function main(a) {
        const p = path.resolve(
                (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
            ),
            r = build(p);
        if (a.includes('--validate')) console.log(JSON.stringify(validate(p), null, 2));
        else console.log(JSON.stringify(r, null, 2));
    }
    return { main, build, validate };
})();

// (was scripts/causal-evidence-graph.js)
const causalEvidenceGraph = (() => {
    // FAIF v2.15 — Causal Evidence Graph.
    // Builds an auditable, bounded graph from runtime events and project evidence.
    // Edges describe observed sequence/association only; they are never proof of causality.
    const CONFIG = JSON.parse(
        fs.readFileSync(path.join(__dirname, '..', 'config', 'causal-evidence-v2.json'), 'utf8'),
    );
    function hash(s) {
        return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 12);
    }
    function readJsonl(file) {
        if (!fs.existsSync(file)) return [];
        return fs
            .readFileSync(file, 'utf8')
            .split(/\r?\n/)
            .filter(Boolean)
            .slice(-CONFIG.eventLimit)
            .flatMap((x) => {
                try {
                    return [JSON.parse(x)];
                } catch {
                    return [];
                }
            });
    }
    // Non-blank event lines actually on disk. Same shape as attribution/experiment/
    // replication: the reader keeps the last `eventLimit` entries as a bound, so a
    // count without this can only be the window. Sixth instance of the silent-drop
    // family — a line inside the window that does not parse never reaches validate,
    // and a log whose every record was unreadable validated as PASS with 0 nodes.
    function lineCount(file) {
        try {
            return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).length;
        } catch {
            return 0;
        }
    }
    function node(id, type, label, data = {}) {
        return { id, type, label: String(label || id).slice(0, 300), data };
    }
    function build(project) {
        const eventsFile = path.join(project, '.faif', 'runtime-events.jsonl');
        const events = readJsonl(eventsFile);
        const eventsOnDisk = lineCount(eventsFile);
        const stateFile = path.join(project, '.faif', 'runtime-state.json');
        let state = null;
        if (fs.existsSync(stateFile)) {
            try {
                state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
            } catch (error) {
                const err = new Error(
                    `VALIDATION_STATE_UNREADABLE: ${stateFile} (${error.message})`,
                );
                err.code = 'VALIDATION_STATE_UNREADABLE';
                throw err;
            }
        }
        const nodes = new Map(),
            edges = [];
        const addNode = (n) => {
            if (!nodes.has(n.id) && nodes.size < CONFIG.maxNodes) nodes.set(n.id, n);
        };
        const addEdge = (from, to, label, evidence) => {
            if (edges.length < CONFIG.maxEdges && nodes.has(from) && nodes.has(to))
                edges.push({ from, to, label, evidence: evidence || 'observed' });
        };
        const tasks = new Map();
        for (const e of events) {
            if (e.type === 'runtime.start') {
                const id = `task:${hash(e.task || e.at)}`;
                addNode(node(id, 'task', e.task || 'task', { at: e.at }));
                tasks.set(e.task, id);
            }
        }
        const taskId = state?.task
            ? `task:${hash(state.task)}`
            : tasks.values().next().value || null;
        if (state?.task && !nodes.has(taskId)) addNode(node(taskId, 'task', state.task));
        const changed = state?.impact?.changedFiles || [];
        for (const file of changed) {
            const id = `change:${hash(file)}`;
            addNode(node(id, 'change', file));
            if (taskId) addEdge(taskId, id, 'produced-change');
        }
        for (const a of state?.attempts || []) {
            const vid = `validation:${a.attempt}:${hash(JSON.stringify(a.verification || {}))}`;
            addNode(
                node(vid, 'validation', `verification attempt ${a.attempt}`, {
                    status: a.verification?.status,
                    evidenceQuality: a.evidenceQuality,
                }),
            );
            if (taskId) addEdge(taskId, vid, 'validated-by');
            for (const file of changed) addEdge(`change:${hash(file)}`, vid, 'validated');
        }
        const synth = state?.testSynthesis;
        if (synth?.candidates) {
            const id = `test:candidates:${hash(state.task || 'task')}`;
            addNode(
                node(id, 'test', `${synth.candidates} regression test candidate(s)`, {
                    candidates: synth.candidates,
                }),
            );
            if (taskId) addEdge(taskId, id, 'suggested-test');
        }
        const regression = state?.regression;
        if (regression?.recurring) {
            const id = `regression:recurring:${hash(state.task || 'regression')}`;
            addNode(
                node(id, 'regression', `${regression.recurring} recurring regression finding(s)`, {
                    recurring: regression.recurring,
                    profiles: regression.targetedProfiles || [],
                }),
            );
            if (taskId) addEdge(taskId, id, 'associated-regression', 'associated');
        }
        const testEffectiveness = state?.testEffectiveness;
        if (testEffectiveness?.prevented > 0) {
            const id = `prevention:${hash(state.task || 'prevention')}`;
            addNode(node(id, 'prevention', 'observed regression prevention', testEffectiveness));
            for (const n of nodes.values())
                if (n.type === 'regression')
                    addEdge(n.id, id, 'followed-by-prevention', 'observed');
        }
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            nodes: [...nodes.values()],
            edges,
            summary: {
                events: events.length,
                eventsOnDisk,
                eventLimit: CONFIG.eventLimit,
                windowed: eventsOnDisk > events.length,
                nodes: nodes.size,
                edges: edges.length,
                tasks: [...nodes.values()].filter((n) => n.type === 'task').length,
                changes: [...nodes.values()].filter((n) => n.type === 'change').length,
                validations: [...nodes.values()].filter((n) => n.type === 'validation').length,
                regressions: [...nodes.values()].filter((n) => n.type === 'regression').length,
                tests: [...nodes.values()].filter((n) => n.type === 'test').length,
                preventions: [...nodes.values()].filter((n) => n.type === 'prevention').length,
            },
        };
    }
    function save(project, report) {
        const dir = path.join(project, CONFIG.root);
        fs.mkdirSync(dir, { recursive: true });
        const file = path.join(dir, CONFIG.graphFile);
        fs.writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
        return file;
    }
    function validate(project) {
        const eventsFile = path.join(project, '.faif', 'runtime-events.jsonl');
        const r = build(project),
            ids = new Set(r.nodes.map((n) => n.id)),
            problems = [];
        for (const e of r.edges) {
            if (!ids.has(e.from) || !ids.has(e.to)) problems.push('edge references missing node');
            if (!CONFIG.causalLabels.includes(e.evidence))
                problems.push(`unknown evidence label: ${e.evidence}`);
        }
        const rows = readJsonl(eventsFile);
        const onDisk = lineCount(eventsFile);
        // Windowing legitimately drops the oldest lines past eventLimit, so only the
        // shortfall inside the window counts — the same rule as attribution.validate.
        const unreadable = Math.max(0, Math.min(onDisk, CONFIG.eventLimit) - rows.length);
        if (unreadable > 0)
            problems.push(`${unreadable} of ${onDisk} runtime event line(s) are unreadable JSON`);
        return {
            status: problems.length ? 'FAIL' : 'PASS',
            nodes: r.nodes.length,
            edges: r.edges.length,
            events: rows.length,
            eventsOnDisk: onDisk,
            eventLimit: CONFIG.eventLimit,
            unreadableRecords: unreadable,
            windowed: onDisk > rows.length,
            problems,
        };
    }
    function main(args) {
        const project = path.resolve(
            (args.find((a) => a.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
        const r = (() => {
            try {
                return build(project);
            } catch (error) {
                console.error(error.message);
                process.exit(1);
            }
        })();
        if (args.includes('--save')) console.log(`graph: ${save(project, r)}`);
        else console.log(JSON.stringify(r, null, 2));
        if (args.includes('--validate')) {
            const v = validate(project);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
        }
    }

    return { main, build, save, validate };
})();

// (was scripts/adaptive-validation.js)
const adaptiveValidation = (() => {
    // FAIF Adaptive Validation v2.12.
    // Learns which targeted profiles correlate with caught regressions. Recommendations only.
    const ROOT = path.resolve(__dirname, '..');
    const CONFIG = JSON.parse(
        fs.readFileSync(path.join(ROOT, 'config', 'adaptive-validation-v2.json'), 'utf8'),
    );

    function rootDir(project) {
        return path.join(project, CONFIG.root);
    }
    function stateFile(project) {
        return path.join(rootDir(project), CONFIG.stateFile);
    }
    function historyFile(project) {
        return path.join(rootDir(project), CONFIG.historyFile);
    }
    function readHistory(project) {
        const f = historyFile(project);
        if (!fs.existsSync(f)) return [];
        // Window first, then parse — the same order as attribution.read: the bound
        // applies to the last `maxHistory` non-blank lines on disk, so a garbage line
        // inside the window stays counted as a shortfall instead of falling out of
        // the parse-filter before the window is taken.
        return fs
            .readFileSync(f, 'utf8')
            .split(/\r?\n/)
            .filter(Boolean)
            .slice(-CONFIG.maxHistory)
            .map((x) => {
                try {
                    return JSON.parse(x);
                } catch {
                    return null;
                }
            })
            .filter(Boolean);
    }
    // Non-blank history lines actually on disk. Seventh instance of the silent-drop
    // family: without this, validate looped only over lines it could parse and a
    // history whose every record was unreadable passed with observations 0.
    function historyLineCount(f) {
        try {
            return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).length;
        } catch {
            return 0;
        }
    }
    function record(project, event) {
        fs.mkdirSync(rootDir(project), { recursive: true });
        fs.appendFileSync(
            historyFile(project),
            JSON.stringify({ at: new Date().toISOString(), ...event }) + '\n',
        );
    }
    function aggregate(history) {
        const map = new Map();
        for (const h of history)
            for (const p of h.profiles || []) {
                const row = map.get(p) || {
                    profile: p,
                    observations: 0,
                    caught: 0,
                    missed: 0,
                    passes: 0,
                };
                row.observations++;
                if (h.outcome === 'CAUGHT') row.caught++;
                if (h.outcome === 'MISSED') row.missed++;
                if (h.outcome === 'PASS') row.passes++;
                map.set(p, row);
            }
        return [...map.values()].map((r) => ({
            ...r,
            catchRate: Number((r.caught / Math.max(1, r.caught + r.missed)).toFixed(3)),
            confidence: r.observations >= CONFIG.minObservations ? 'observed' : 'insufficient',
        }));
    }
    function recommend(project, profiles = []) {
        const stats = aggregate(readHistory(project));
        const rows = profiles.map(
            (p) =>
                stats.find((x) => x.profile === p) || {
                    profile: p,
                    observations: 0,
                    caught: 0,
                    missed: 0,
                    passes: 0,
                    catchRate: 0,
                    confidence: 'insufficient',
                },
        );
        const recommended = rows
            .filter(
                (r) =>
                    r.observations >= CONFIG.minObservations &&
                    r.catchRate >= CONFIG.successThreshold,
            )
            .sort((a, b) => b.catchRate - a.catchRate)
            .slice(0, CONFIG.maxRecommendedProfiles)
            .map((r) => r.profile);
        const review = rows
            .filter(
                (r) =>
                    r.observations >= CONFIG.minObservations &&
                    r.catchRate < CONFIG.failureThreshold,
            )
            .map((r) => r.profile);
        return { schemaVersion: 1, engine: CONFIG.engine, profiles: rows, recommended, review };
    }
    function build(project, profiles = []) {
        return recommend(project, profiles);
    }
    function validate(project) {
        const f = historyFile(project);
        const history = readHistory(project);
        const problems = [];
        for (const h of history)
            if (!Array.isArray(h.profiles) || !h.outcome)
                problems.push('malformed adaptive validation event');
        // Windowing legitimately drops the oldest lines past maxHistory, so only the
        // shortfall inside the window counts — the same rule as attribution.validate.
        const onDisk = historyLineCount(f);
        const unreadable = Math.max(0, Math.min(onDisk, CONFIG.maxHistory) - history.length);
        if (unreadable > 0)
            problems.push(`${unreadable} of ${onDisk} history line(s) are unreadable JSON`);
        return {
            status: problems.length ? 'FAIL' : 'PASS',
            observations: history.length,
            maxHistory: CONFIG.maxHistory,
            observationsOnDisk: onDisk,
            unreadableRecords: unreadable,
            windowed: onDisk > history.length,
            problems,
        };
    }
    function main(args) {
        const projectArg = args.find((a) => a.startsWith('--project='));
        const project = path.resolve(projectArg ? projectArg.slice(10) : process.cwd());
        const profilesArg = args.find((a) => a.startsWith('--profiles='));
        const profiles = profilesArg
            ? profilesArg
                  .slice(11)
                  .split(',')
                  .map((x) => x.trim())
                  .filter(Boolean)
            : ['regression'];
        const command = args[0] || 'build';
        if (command === 'record') {
            const outcome = args.find((a) => a.startsWith('--outcome='))?.slice(10) || 'PASS';
            record(project, { profiles, outcome });
            console.log(JSON.stringify({ status: 'RECORDED', profiles, outcome }, null, 2));
            return;
        }
        if (command === 'validate') {
            const r = validate(project);
            console.log(JSON.stringify(r, null, 2));
            if (r.status === 'FAIL') process.exit(1);
            return;
        }
        console.log(JSON.stringify(build(project, profiles), null, 2));
    }

    return { main, record, readHistory, aggregate, recommend, build, validate };
})();

// (was scripts/validation-portfolio.js)
const validationPortfolio = (() => {
    // FAIF v2.15 — Validation Portfolio Optimization.
    // Selects a bounded advisory portfolio. Required risk/constraint gates are immutable.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'validation-portfolio-v2.json'),
            'utf8',
        ),
    );
    const adaptive = adaptiveValidation;
    const regression = require('./regression').regressionRegistry;
    function unique(a) {
        return [...new Set(a)];
    }
    function optimize(project, required = []) {
        const reg = regression.buildRegistry(project);
        const requiredGates = unique(required);
        const requiredProfiles = Object.keys(CONFIG.profileGates).filter((p) =>
            requiredGates.some((g) => CONFIG.profileGates[p].includes(g)),
        );
        const candidates = unique([
            ...requiredProfiles,
            ...reg.regressions.filter((r) => r.recurring).flatMap((r) => r.profiles),
            ...adaptive.recommend(project, reg.summary.targetedProfiles || []).recommended,
        ]);
        const history = adaptive.aggregate(adaptive.readHistory(project));
        const score = (p) => {
            const h = history.find((x) => x.profile === p);
            return h && h.observations >= CONFIG.minObservations ? h.catchRate : 0;
        };
        const selected = [];
        for (const p of candidates.sort(
            (a, b) =>
                requiredProfiles.includes(b) - requiredProfiles.includes(a) || score(b) - score(a),
        )) {
            if (selected.length >= CONFIG.maxProfiles) break;
            selected.push(p);
        }
        let gates = unique(selected.flatMap((p) => CONFIG.profileGates[p] || []));
        for (const gate of requiredGates) {
            if (!gates.includes(gate)) {
                const profile = Object.keys(CONFIG.profileGates).find((p) =>
                    CONFIG.profileGates[p].includes(gate),
                );
                if (profile && !selected.includes(profile)) selected.unshift(profile);
                gates = unique(selected.flatMap((p) => CONFIG.profileGates[p] || []));
            }
        }
        const boundedSelected = unique(selected).slice(0, CONFIG.maxProfiles);
        gates = unique(boundedSelected.flatMap((p) => CONFIG.profileGates[p] || []));
        const missingRequired = requiredGates.filter((g) => !gates.includes(g));
        const cost = gates.reduce((sum, g) => sum + (CONFIG.cost[g] || 1), 0);
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            requiredGates,
            requiredProfiles,
            selected: boundedSelected,
            gates,
            cost,
            rationale: boundedSelected.map((profile) => ({
                profile,
                required: requiredProfiles.includes(profile),
                observedCatchRate: score(profile),
            })),
            safety: { requiredGatesPreserved: missingRequired.length === 0, missingRequired },
        };
    }
    function validate(project, required = []) {
        const r = optimize(project, required);
        const problems = r.safety.requiredGatesPreserved
            ? []
            : ['portfolio would weaken required validation'];
        return {
            status: problems.length ? 'FAIL' : 'PASS',
            selected: r.selected,
            gates: r.gates,
            problems,
        };
    }
    function main(args) {
        const project = path.resolve(
            (args.find((a) => a.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
        const required = (args.find((a) => a.startsWith('--required='))?.slice(11) || '')
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean);
        const r = optimize(project, required);
        if (args.includes('--validate')) {
            const v = validate(project, required);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
            return;
        }
        console.log(JSON.stringify(r, null, 2));
    }

    return { main, optimize, validate };
})();

// (was scripts/validation-policy-learning.js)
const validationPolicyLearning = (() => {
    // FAIF v2.13 — Validation Policy Learning.
    // Converts accepted project decisions + recurring regression evidence into explicit,
    // explainable validation policies. Recommendations never weaken required validation.
    const ROOT = path.resolve(__dirname, '..');
    const CONFIG = JSON.parse(
        fs.readFileSync(path.join(ROOT, 'config', 'validation-policy-learning-v2.json'), 'utf8'),
    );
    const registry = require('./regression').regressionRegistry;

    function walk(dir) {
        if (!fs.existsSync(dir)) return [];
        const out = [];
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) out.push(...walk(p));
            else if (e.name.endsWith('.md')) out.push(p);
        }
        return out;
    }
    function fm(file) {
        let t;
        try {
            t = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
        } catch (error) {
            return {
                file,
                text: '',
                title: path.basename(file, '.md'),
                frontmatter: {},
                unreadable: true,
                reason: `read failed (${error.message})`,
            };
        }
        const m = t.match(/^---\n([\s\S]*?)\n---(\n|$)/);
        // A file that opens with `---` but never closes the block is an unreadable
        // decision, not an absent one: the active filter drops it silently and the
        // report reads 0 policies either way. A file without frontmatter intent
        // (README) stays a document, not a broken decision.
        if (/^---(\n|$)/.test(t) && !m)
            return {
                file,
                text: t,
                title: (t.match(/^#\s+(.+)$/m) || [])[1] || path.basename(file, '.md'),
                frontmatter: {},
                unreadable: true,
                reason: 'frontmatter is never closed',
            };
        const f = {};
        if (m)
            for (const line of m[1].split('\n')) {
                const x = line.match(/^(\w+):\s*(.*)$/);
                if (x) f[x[1]] = x[2].replace(/^['"]|['"]$/g, '');
            }
        return {
            file,
            text: t,
            title: (t.match(/^#\s+(.+)$/m) || [])[1] || path.basename(file, '.md'),
            frontmatter: f,
        };
    }
    function decisionRecords(root) {
        return walk(path.join(root, CONFIG.memoryRoot, 'decisions')).map(fm);
    }
    function build(root) {
        const reg = registry.buildRegistry(root);
        const records = decisionRecords(root);
        const unreadable = records.filter((x) => x.unreadable);
        const active = records.filter((x) => !x.unreadable && x.frontmatter.status === 'active');
        const policies = [];
        for (const d of active) {
            if (
                d.frontmatter.confidence &&
                d.frontmatter.confidence !== CONFIG.minDecisionConfidence
            )
                continue;
            const profiles = registryProfiles(d).slice(0, CONFIG.maxProfilesPerPolicy);
            if (profiles.length)
                policies.push({
                    id: `decision:${d.frontmatter.id || path.basename(d.file)}`,
                    source: path.relative(root, d.file),
                    type: 'decision',
                    profiles,
                    reason: `Accepted decision: ${d.title}`,
                });
        }
        for (const r of reg.regressions.filter(
            (x) => x.recurring && x.occurrences >= CONFIG.minRegressionOccurrences,
        )) {
            policies.push({
                id: `regression:${r.fingerprint}`,
                source: r.sources.slice(0, 5),
                type: 'recurring-regression',
                profiles: r.targetedValidation.slice(0, CONFIG.maxProfilesPerPolicy),
                reason: `Recurring regression evidence (${r.occurrences} occurrences): ${r.title}`,
            });
        }
        const merged = new Map();
        for (const p of policies) {
            const key = p.profiles.slice().sort().join('|');
            const existing = merged.get(key);
            if (existing) {
                existing.sources = [
                    ...(Array.isArray(existing.sources) ? existing.sources : [existing.sources]),
                    ...(Array.isArray(p.sources) ? p.sources : [p.sources]),
                ].slice(0, 10);
                existing.reasons = [...(existing.reasons || [existing.reason]), p.reason];
            } else merged.set(key, { ...p, reasons: [p.reason] });
        }
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            policies: [...merged.values()].slice(0, CONFIG.maxPolicies),
            summary: {
                acceptedDecisions: active.filter(
                    (d) =>
                        !d.frontmatter.confidence ||
                        d.frontmatter.confidence === CONFIG.minDecisionConfidence,
                ).length,
                recurringRegressions: reg.regressions.filter((x) => x.recurring).length,
                policies: merged.size,
                unreadableDecisionFiles: unreadable.length,
                unreadableFiles: unreadable.map((x) => path.relative(root, x.file)),
            },
        };
    }
    function registryProfiles(d) {
        const hay = `${d.title} ${d.text}`.toLowerCase();
        const map = {
            authentication: /auth|login|logout|session|permission|role|middleware/,
            routing: /route|router|navigation|redirect|middleware/,
            forms: /form|input|select|dropdown|validation/,
            state: /state|store|zustand|redux|context|cache/,
            api: /api|fetch|request|endpoint|mutation/,
            ui: /component|button|modal|render|accessib/,
            styling: /css|scss|style|tailwind|responsive|layout/,
        };
        const p = [];
        for (const [k, re] of Object.entries(map)) if (re.test(hay)) p.push(k);
        return p.length ? p : ['regression'];
    }
    function save(root, report) {
        const dir = path.join(root, CONFIG.stateRoot);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, CONFIG.policyFile), JSON.stringify(report, null, 2) + '\n');
        return path.join(dir, CONFIG.policyFile);
    }
    // Unreadable decision files are a failure, not a smaller corpus: absent and
    // unreadable are different facts, and PASS over a file that could not be read
    // certifies a decision that was never seen.
    function validate(root) {
        const r = build(root);
        const problems = [];
        for (const p of r.policies)
            if (!p.profiles.length) problems.push(`policy ${p.id} has no profiles`);
        for (const f of r.summary.unreadableFiles)
            problems.push(`${f}: decision file could not be read (frontmatter is never closed)`);
        return {
            status: problems.length ? 'FAIL' : 'PASS',
            policies: r.policies.length,
            unreadableDecisionFiles: r.summary.unreadableDecisionFiles,
            problems,
        };
    }
    function main(args) {
        const root = path.resolve(
            (args.find((a) => a.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
        const command = args[0] || 'build';
        const report = build(root);
        if (command === 'validate') {
            console.log(JSON.stringify(validate(root), null, 2));
            return;
        }
        if (args.includes('--save')) save(root, report);
        console.log(JSON.stringify(report, null, 2));
    }

    return { main, build, save, validate, registryProfiles };
})();

const ROUTES = {
    'attribution:build': (r) => validationOutcomeAttribution.main(r),
    'attribution:record': (r) => validationOutcomeAttribution.main(['record', ...r]),
    'attribution:validate': (r) => validationOutcomeAttribution.main(['validate', ...r]),
    'test-effectiveness': (r) => testEffectiveness.main(r),
    'test-effectiveness:validate': (r) => testEffectiveness.main(['--validate', ...r]),
    'causal:build': (r) => causalEvidenceGraph.main(r),
    'causal:save': (r) => causalEvidenceGraph.main(['--save', ...r]),
    'causal:validate': (r) => causalEvidenceGraph.main(['--validate', ...r]),
    'portfolio:build': (r) => validationPortfolio.main(r),
    'portfolio:validate': (r) => validationPortfolio.main(['--validate', ...r]),
    'adaptive:validate': (r) => adaptiveValidation.main(['build', ...r]),
    'adaptive:record': (r) => adaptiveValidation.main(['record', ...r]),
    'adaptive:validate:check': (r) => adaptiveValidation.main(['validate', ...r]),
    'validation-policy:build': (r) => validationPolicyLearning.main(['build', ...r]),
    'validation-policy:save': (r) => validationPolicyLearning.main(['build', '--save', ...r]),
    'validation-policy:validate': (r) => validationPolicyLearning.main(['validate', ...r]),
};

function main() {
    const [command, ...rest] = process.argv.slice(2);
    if (!command || command === '--help' || command === '-h') {
        console.log(
            'usage: node scripts/validation-intel.js <' +
                Object.keys(ROUTES).join(' | ') +
                '> [--project=...] [args]',
        );
        process.exit(command ? 0 : 1);
    }
    const route = ROUTES[command];
    if (!route) {
        console.log(`validation-intel: unknown subcommand '${command || ''}'`);
        console.log(
            'usage: node scripts/validation-intel.js <' +
                Object.keys(ROUTES).join(' | ') +
                '> [--project=...] [args]',
        );
        process.exit(1);
    }
    route(rest);
}
if (require.main === module) main();
module.exports = {
    validationOutcomeAttribution,
    testEffectiveness,
    causalEvidenceGraph,
    adaptiveValidation,
    validationPortfolio,
    validationPolicyLearning,
};
