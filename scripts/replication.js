#!/usr/bin/env node
// FAIF replication advisory dispatcher (C1 consolidation, group 3/5).
// Absorbs three v2.21-v2.23 modules behind one CLI file:
//   replication-queue.js, replication-worker.js, worker-result-reconciliation.js
//
// Subcommands preserve the former npm surface verbatim:
//   queue | queue:save | queue:validate
//   worker | worker:validate
//   result | result:record | result:reconcile | result:validate
//
// Module bodies below are moved verbatim (no re-indentation); only four
// mechanical edits per module: the shebang is dropped, the fs/path/crypto
// requires come from the dispatcher scope, intra-group requires bind to the
// sibling IIFE namespaces instead of their former files, and main() takes an
// explicit argv array instead of reading process.argv itself.
//
// Old module APIs stay exported for runtime.js and the test suite:
// require("./replication").replicationQueue / .replicationWorker /
// .workerResultReconciliation.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// (was scripts/replication-queue.js)
const replicationQueue = (() => {
    // FAIF v2.21 — Replication Queue.
    // Produces a bounded advisory queue from v2.20 scheduling evidence. It never executes work.
    const CONFIG = JSON.parse(
        fs.readFileSync(path.join(__dirname, '..', 'config', 'replication-queue-v2.json'), 'utf8'),
    );
    const lifecycle = require('./experiment').lifecycle;
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function queue(p, now = Date.now()) {
        const s = lifecycle.schedule(p, now).schedule || [];
        const items = s
            .filter((x) => CONFIG.priorityOrder.includes(x.status))
            .sort(
                (a, b) =>
                    CONFIG.priorityOrder.indexOf(a.status) -
                        CONFIG.priorityOrder.indexOf(b.status) || b.ageDays - a.ageDays,
            )
            .slice(0, CONFIG.maxQueueItems)
            .map((x, i) => ({
                ...x,
                queueId: `rep-${x.experimentId}-${i + 1}`,
                eligible: CONFIG.eligibleStatuses.includes(x.status),
                execution: CONFIG.executionPolicy,
                causalClaim: 'NONE',
            }));
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date(now).toISOString(),
            items,
            summary: {
                items: items.length,
                eligible: items.filter((x) => x.eligible).length,
                blocked: items.filter((x) => CONFIG.blockedStatuses.includes(x.status)).length,
            },
            executionPolicy: CONFIG.executionPolicy,
            causalClaim: 'NONE',
        };
    }
    function save(p, r) {
        const f = path.join(p, CONFIG.root, CONFIG.queueFile);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.appendFileSync(f, JSON.stringify(r) + '\n');
        return r;
    }
    function validate(p) {
        const q = queue(p),
            problems = [];
        if (q.causalClaim !== 'NONE') problems.push('causal claim is prohibited');
        if (q.items.length > CONFIG.maxQueueItems) problems.push('queue exceeds bound');
        for (const x of q.items) {
            if (!CONFIG.priorityOrder.includes(x.status))
                problems.push(`${x.experimentId}: invalid status`);
            if (x.eligible !== CONFIG.eligibleStatuses.includes(x.status))
                problems.push(`${x.experimentId}: eligibility mismatch`);
            if (x.execution !== CONFIG.executionPolicy)
                problems.push(`${x.experimentId}: execution policy mismatch`);
            if (x.causalClaim !== 'NONE')
                problems.push(`${x.experimentId}: causal claim is prohibited`);
        }
        return { status: problems.length ? 'FAIL' : 'PASS', summary: q.summary, problems };
    }
    function main(a) {
        const p = projectOf(a);
        if (a.includes('--validate')) {
            const v = validate(p);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
            return;
        }
        const q = queue(p);
        if (a.includes('--save')) save(p, q);
        console.log(JSON.stringify(q, null, 2));
    }
    return { main, queue, save, validate };
})();

// (was scripts/replication-worker.js)
const replicationWorker = (() => {
    // FAIF v2.22 — Replication Worker Contract.
    // Produces a host-owned execution contract from eligible replication queue items.
    const CONFIG = JSON.parse(
        fs.readFileSync(path.join(__dirname, '..', 'config', 'replication-worker-v2.json'), 'utf8'),
    );
    const queue = replicationQueue;
    const execution = require('./experiment').execution;
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function hash(v) {
        return crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);
    }
    function prepare(p) {
        const q = queue.queue(p),
            rows = execution.read(p);
        const latest = new Map();
        for (const r of rows) {
            const old = latest.get(r.experimentId);
            if (!old || Date.parse(r.at) > Date.parse(old.at)) latest.set(r.experimentId, r);
        }
        const items = q.items
            .filter((x) => CONFIG.eligibleStatuses.includes(x.status) && x.eligible)
            .slice(0, CONFIG.maxItems)
            .flatMap((x) => {
                const base = latest.get(x.experimentId);
                if (!base) return [];
                return [
                    {
                        contractId: `worker-${hash(`${x.queueId}|${base.id}`)}`,
                        queueId: x.queueId,
                        workerAction: CONFIG.workerAction,
                        experimentId: x.experimentId,
                        task: base.task,
                        variant: x.variant || base.variant,
                        baselineEvidence: {
                            executionId: base.id,
                            repositoryStateHash: base.repositoryStateHash,
                            environmentId: base.environmentId,
                            commandFingerprint: base.commandFingerprint,
                            inputFingerprint: base.inputFingerprint,
                        },
                        requirements: {
                            freshEvidence: CONFIG.requiredFreshEvidence,
                            sourceEdits: CONFIG.sourceEditPolicy,
                        },
                        executionPolicy: CONFIG.executionPolicy,
                        causalClaim: 'NONE',
                    },
                ];
            });
        return {
            schemaVersion: 1,
            contractVersion: CONFIG.contractVersion,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            items,
            summary: { items: items.length },
            executionPolicy: CONFIG.executionPolicy,
            sourceEditPolicy: CONFIG.sourceEditPolicy,
            causalClaim: 'NONE',
        };
    }
    function validate(p) {
        const r = prepare(p),
            problems = [];
        if (r.contractVersion !== CONFIG.contractVersion)
            problems.push('contract version mismatch');
        if (r.executionPolicy !== CONFIG.executionPolicy)
            problems.push('execution policy mismatch');
        if (r.sourceEditPolicy !== CONFIG.sourceEditPolicy)
            problems.push('source edit policy mismatch');
        if (r.causalClaim !== 'NONE') problems.push('causal claim is prohibited');
        if (r.items.length > CONFIG.maxItems) problems.push('contract exceeds bound');
        for (const x of r.items) {
            if (!x.contractId || !x.queueId || !x.experimentId || !x.task)
                problems.push(`${x.experimentId || 'item'}: incomplete worker contract`);
            if (x.requirements?.freshEvidence?.join('|') !== CONFIG.requiredFreshEvidence.join('|'))
                problems.push(`${x.experimentId}: fresh evidence requirement mismatch`);
            if (x.causalClaim !== 'NONE')
                problems.push(`${x.experimentId}: causal claim is prohibited`);
        }
        return { status: problems.length ? 'FAIL' : 'PASS', summary: r.summary, problems };
    }
    function main(a) {
        const p = projectOf(a),
            r = prepare(p);
        console.log(JSON.stringify(a.includes('--validate') ? validate(p) : r, null, 2));
        if (a.includes('--validate') && validate(p).status === 'FAIL') process.exit(1);
    }
    return { main, prepare, validate };
})();

// (was scripts/worker-result-reconciliation.js)
const workerResultReconciliation = (() => {
    // FAIF v2.23 — Worker Result Reconciliation.
    // Reconciles host-owned worker results against issued contracts without accepting causality or policy changes.
    const CONFIG = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, '..', 'config', 'worker-result-reconciliation-v2.json'),
            'utf8',
        ),
    );
    const worker = replicationWorker;
    const execution = require('./experiment').execution;
    function projectOf(a) {
        return path.resolve(
            (a.find((x) => x.startsWith('--project=')) || '').slice(10) || process.cwd(),
        );
    }
    function file(p) {
        return path.join(p, CONFIG.root, CONFIG.resultFile);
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
    function hash(v) {
        return crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16);
    }
    function contracts(p) {
        return worker.prepare(p).items;
    }
    function reconcile(p, input = {}) {
        const rows = read(p);
        const issued = input.contracts || contracts(p);
        const cs = new Map(issued.map((x) => [x.contractId, x]));
        const problems = [];
        const matched = [];
        for (const r of rows) {
            const c = cs.get(r.contractId);
            if (!c) {
                problems.push(`${r.contractId}: unknown contract`);
                continue;
            }
            const fields = ['experimentId', 'task', 'variant'];
            for (const k of fields)
                if (String(r[k]) !== String(c[k])) problems.push(`${r.contractId}: ${k} mismatch`);
            if (r.repositoryStateHash === c.baselineEvidence.repositoryStateHash)
                problems.push(`${r.contractId}: repositoryStateHash was not refreshed`);
            if (r.environmentId === c.baselineEvidence.environmentId)
                problems.push(`${r.contractId}: environmentId was not refreshed`);
            if (r.commandFingerprint === c.baselineEvidence.commandFingerprint)
                problems.push(`${r.contractId}: commandFingerprint was not refreshed`);
            if (r.inputFingerprint === c.baselineEvidence.inputFingerprint)
                problems.push(`${r.contractId}: inputFingerprint was not refreshed`);
            if (!CONFIG.allowedOutcomes.includes(r.outcome))
                problems.push(`${r.contractId}: invalid outcome`);
            if (r.causalClaim && r.causalClaim !== 'NONE')
                problems.push(`${r.contractId}: causal claim is prohibited`);
            matched.push({
                contractId: r.contractId,
                experimentId: r.experimentId,
                runId: r.runId,
                outcome: r.outcome,
                reconciled: true,
                causalClaim: 'NONE',
            });
        }
        return {
            schemaVersion: 1,
            engine: CONFIG.engine,
            generatedAt: new Date().toISOString(),
            status: problems.length ? 'FAIL' : 'PASS',
            matched,
            summary: {
                results: rows.length,
                matched: matched.length,
                unknownContracts: problems.filter((x) => x.includes('unknown contract')).length,
            },
            problems,
            causalClaim: 'NONE',
        };
    }
    function record(p, x) {
        for (const k of CONFIG.requiredFields) if (!x[k]) throw new Error(`required field: ${k}`);
        if (!CONFIG.allowedOutcomes.includes(x.outcome))
            throw new Error(`invalid outcome: ${x.outcome}`);
        const r = {
            schemaVersion: 1,
            id: `worker-result-${Date.now()}-${hash(JSON.stringify(x))}`,
            at: new Date().toISOString(),
            ...Object.fromEntries(CONFIG.requiredFields.map((k) => [k, String(x[k])])),
            causalClaim: 'NONE',
            notes: String(x.notes || ''),
        };
        fs.mkdirSync(path.dirname(file(p)), { recursive: true });
        fs.appendFileSync(file(p), JSON.stringify(r) + '\n');
        return r;
    }
    // Non-blank JSONL lines actually on disk. The reader keeps the last
    // `maxRecords` entries as a bound, so a `records` count without this can only be
    // reporting the window. Same reader, same omission, in eight places across four
    // modules — this is the fourth one fixed.
    function jsonlLineCount(f) {
        try {
            return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).length;
        } catch {
            return 0;
        }
    }
    function validate(p) {
        const rows = read(p),
            problems = [];
        const ids = new Set();
        for (const r of rows) {
            if (ids.has(r.id)) problems.push(`${r.id}: duplicate id`);
            ids.add(r.id);
            for (const k of CONFIG.requiredFields)
                if (!r[k]) problems.push(`${r.id || 'result'}: missing ${k}`);
            if (!CONFIG.allowedOutcomes.includes(r.outcome))
                problems.push(`${r.id}: invalid outcome`);
            if (r.causalClaim !== 'NONE') problems.push(`${r.id}: causal claim is prohibited`);
        }
        const onDisk = jsonlLineCount(file(p));
        // A line inside the window that did not parse is dropped by `read`, so it never
        // reaches the loop above and never becomes a problem. Without this the validator
        // certified a results file whose every record was unreadable: records=0,
        // onDisk=1, status=PASS. Windowing legitimately drops the oldest lines beyond
        // maxRecords, so only the shortfall inside the window counts.
        const unreadable = Math.max(0, Math.min(onDisk, CONFIG.maxRecords) - rows.length);
        if (unreadable > 0)
            problems.push(`${unreadable} of ${onDisk} result line(s) are unreadable JSON`);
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
    function main(a) {
        const p = projectOf(a),
            get = (k) => a.find((x) => x.startsWith(`--${k}=`))?.slice(k.length + 3);
        if (a.includes('record')) {
            console.log(
                JSON.stringify(
                    record(p, {
                        contractId: get('contract-id'),
                        experimentId: get('experiment-id'),
                        task: get('task'),
                        variant: get('variant'),
                        runId: get('run-id'),
                        repositoryStateHash: get('repo-state'),
                        environmentId: get('environment-id'),
                        commandFingerprint: get('command-fingerprint'),
                        inputFingerprint: get('input-fingerprint'),
                        outcome: get('outcome'),
                        notes: get('notes'),
                    }),
                    null,
                    2,
                ),
            );
            return;
        }
        if (a.includes('reconcile')) {
            const r = reconcile(p);
            console.log(JSON.stringify(r, null, 2));
            if (r.status === 'FAIL') process.exit(1);
            return;
        }
        if (a.includes('--validate')) {
            const v = validate(p);
            console.log(JSON.stringify(v, null, 2));
            if (v.status === 'FAIL') process.exit(1);
            return;
        }
        console.log(JSON.stringify(reconcile(p), null, 2));
    }
    return { main, read, record, reconcile, validate };
})();

// ---------------------------------------------------------------- CLI router
const ROUTES = {
    queue: (r) => replicationQueue.main(r),
    'queue:save': (r) => replicationQueue.main(['--save', ...r]),
    'queue:validate': (r) => replicationQueue.main(['--validate', ...r]),
    worker: (r) => replicationWorker.main(r),
    'worker:validate': (r) => replicationWorker.main(['--validate', ...r]),
    result: (r) => workerResultReconciliation.main(r),
    'result:record': (r) => workerResultReconciliation.main(['record', ...r]),
    'result:reconcile': (r) => workerResultReconciliation.main(['reconcile', ...r]),
    'result:validate': (r) => workerResultReconciliation.main(['--validate', ...r]),
};
function main() {
    const [command, ...rest] = process.argv.slice(2);
    const route = ROUTES[command];
    if (!route) {
        console.log(`replication: unknown subcommand '${command || ''}'`);
        console.log(
            'usage: node scripts/replication.js <' +
                Object.keys(ROUTES).join(' | ') +
                '> [--project=...]',
        );
        process.exit(1);
    }
    route(rest);
}
if (require.main === module) main();
module.exports = { replicationQueue, replicationWorker, workerResultReconciliation };
