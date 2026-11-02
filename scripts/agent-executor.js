#!/usr/bin/env node
// FAIF Agent Execution Layer v2.6.
// Stable machine-readable handoff contract between a host AI agent and FAIF.
// FAIF does not call proprietary host APIs; the host agent performs implementation.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { tokenize, resolveSpawn } = require('./secure-command');
const { run: runtimeRun } = require('./runtime');
const { analyze: analyzeImpact } = require('./impact');
const { analyze: analyzeRisk } = require('./risk');
const { review: selfReview } = require('./self-review');

const ROOT = path.resolve(__dirname, '..');
const agentPaths = require('./agent-paths');
const CONTRACT_VERSION = 1;

function arg(name, fallback = null) {
    const hit = process.argv.find((a) => a.startsWith(`${name}=`));
    return hit ? hit.slice(name.length + 1) : fallback;
}
function flag(name) {
    return process.argv.includes(name);
}
function inputJson() {
    const raw = arg('--input');
    if (raw) return JSON.parse(fs.readFileSync(path.resolve(raw), 'utf8'));
    if (!process.stdin.isTTY) {
        const data = fs.readFileSync(0, 'utf8').trim();
        if (data) return JSON.parse(data);
    }
    return {};
}
function emit(value) {
    console.log(JSON.stringify(value, null, 2));
}
function event(root, type, payload = {}) {
    const dir = path.join(root, '.faif');
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(
        path.join(root, '.faif', 'runtime-events.jsonl'),
        JSON.stringify({ at: new Date().toISOString(), type, ...payload }) + '\n',
    );
}
function writeArtifact(root, name, value) {
    const dir = path.join(root, '.faif', 'execution');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, name);
    fs.writeFileSync(
        file,
        typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n',
    );
    return file;
}
function baseResult(command, root, task) {
    // Framework descriptor travels with the contract: identity + resolution
    // source, never an absolute path (a secondary agent resolves it itself).
    const framework = agentPaths.resolveFrameworkRoot(root);
    const location = agentPaths.readFrameworkLocation(root) || {};
    return {
        contractVersion: CONTRACT_VERSION,
        command,
        root,
        task,
        at: new Date().toISOString(),
        framework: {
            package: location.packageName || agentPaths.FRAMEWORK_PACKAGE,
            version: location.version || null,
            resolvedVia: framework ? framework.via : 'not-configured',
            locator: location.root || null,
        },
    };
}

async function execute(input) {
    const command = input.command || 'prepare';
    const root = path.resolve(input.project || process.cwd());
    const task = input.task || '';
    if (!task && command !== 'verify') throw new Error('task is required');
    if (!fs.existsSync(root)) throw new Error(`project does not exist: ${root}`);

    if (command === 'prepare') {
        const result = await runtimeRun(root, task, { paths: input.paths || [], maxAttempts: 1 });
        const handoffFile = writeArtifact(root, 'handoff.md', result.handoff || '');
        event(root, 'execution.prepare', { task, status: result.status });
        return {
            ...baseResult(command, root, task),
            status: result.status,
            handoff: result.handoff,
            handoffFile,
            route: result.route,
            context: result.context,
            risk: result.risk,
            impact: result.impact,
            constraints: result.constraints,
        };
    }

    if (command === 'verify') {
        const impact = analyzeImpact(root, null);
        const risk = analyzeRisk(task || '', impact.changedFiles, impact.impact);
        const verification = require('./verification').buildReport(root, task || null, {
            noRun: input.noRun === true,
            maxFiles: Number(input.maxFiles || 12),
        });
        const review = selfReview(task || '', root, {
            noVerify: true,
            maxFiles: Number(input.maxFiles || 12),
        });
        const result = {
            ...baseResult(command, root, task),
            status:
                verification.status === 'FAIL' || review.status === 'FAIL'
                    ? 'FAIL'
                    : verification.status,
            verification,
            impact,
            risk,
            selfReview: review,
        };
        writeArtifact(root, 'verification.json', verification);
        event(root, 'execution.verify', { task, status: verification.status });
        return result;
    }

    if (command === 'judge') {
        const verification =
            input.verification ||
            require('./verification').buildReport(root, task || null, {
                noRun: false,
                maxFiles: Number(input.maxFiles || 12),
            });
        const repository = input.repository || require('./repo-intel').collect(root);
        const diff = input.diff || '';
        const judge = await require('./verification-judge').judge(
            {
                task,
                verification,
                repository,
                diff,
                constraints: input.constraints || {},
                selfReview: input.selfReview || {},
            },
            { provider: input.provider, model: input.model },
        );
        writeArtifact(root, 'judge.json', judge);
        event(root, 'execution.judge', { task, verdict: judge.verdict, score: judge.score });
        return {
            ...baseResult(command, root, task),
            status: judge.verdict === 'PASS' ? 'PASS' : 'REWORK_REQUIRED',
            judge,
        };
    }

    if (command === 'rework') {
        if (!input.reworkCommand) throw new Error('reworkCommand is required for command=rework');
        const evidence =
            typeof input.evidence === 'string'
                ? input.evidence
                : JSON.stringify(input.evidence || {}, null, 2);
        const commandLine = input.reworkCommand
            .replaceAll('{task}', task)
            .replaceAll('{evidence}', evidence);
        const [program, ...rest] = tokenize(commandLine);
        const { file, args } = resolveSpawn(program, rest);
        const r = spawnSync(file, args, {
            cwd: root,
            encoding: 'utf8',
            maxBuffer: 8 * 1024 * 1024,
        });
        const status = r.status === 0 ? 'PASS' : 'FAIL';
        const result = {
            ...baseResult(command, root, task),
            status,
            command: commandLine,
            stdout: (r.stdout || '').slice(-6000),
            stderr: (r.stderr || '').slice(-6000),
        };
        writeArtifact(root, 'rework.json', result);
        event(root, 'execution.rework', { task, status });
        return result;
    }

    if (command === 'run') {
        const result = await runtimeRun(root, task, {
            paths: input.paths || [],
            implementCommand: input.implementCommand,
            reworkCommand: input.reworkCommand,
            judge: input.judge === true,
            provider: input.provider,
            model: input.model,
            maxAttempts: Number(input.maxAttempts || 3),
            maxFiles: Number(input.maxFiles || 12),
        });
        writeArtifact(root, 'run.json', result);
        return { ...baseResult(command, root, task), ...result };
    }

    throw new Error(`unknown execution command: ${command}`);
}

async function main() {
    try {
        const input = inputJson();
        const result = await execute(input);
        emit(result);
        process.exit(['PASS', 'IMPLEMENTATION_HANDOFF'].includes(result.status) ? 0 : 1);
    } catch (e) {
        emit({ contractVersion: CONTRACT_VERSION, status: 'ERROR', error: e.message });
        process.exit(1);
    }
}
if (require.main === module) main();
module.exports = { execute, CONTRACT_VERSION, writeArtifact };
