#!/usr/bin/env node
// benchmark.js — reproducible baseline-vs-FAIF benchmark harness.
// It does not pretend to be an agent: callers provide implementation commands.
// Usage:
//   node scripts/benchmark.js --manifest benchmarks/tasks.json --baseline-command="..." --faif-command="..."
// Commands may use {task}, {project}, {result} placeholders.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { tokenize } = require('./secure-command');

const ROOT = path.resolve(__dirname, '..');
// Where a run's state is read from. Taken from the runtime's own config instead
// of a hard-coded filename: the FAIF arm writes runtime-state.json (see
// config/runtime-v2.json `stateFile`), so a hard-coded .faif/state.json meant the
// FAIF column was never measured and every comparison scored an empty cell.
// benchmark-matrix.js already reads it this way; this keeps both runners on one
// contract, and {result} now points at the same file.
const RUNTIME_STATE_FILE = loadJson(path.join(ROOT, 'config', 'runtime-v2.json')).stateFile;
function arg(name, fallback = null) {
    const p = `${name}=`;
    const hit = process.argv.find((a) => a.startsWith(p));
    return hit ? hit.slice(p.length) : fallback;
}
function flag(name) {
    return process.argv.includes(name);
}
function loadJson(file) {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function copyDir(src, dst) {
    fs.cpSync(src, dst, { recursive: true });
}
function now() {
    return new Date().toISOString();
}
function safeName(value) {
    return value
        .replace(/[^a-z0-9_-]+/gi, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();
}

function metricFromState(state) {
    const verification = state?.attempts?.[state.attempts.length - 1]?.verification || {};
    const selfReview = state?.attempts?.[state.attempts.length - 1]?.selfReview || {};
    return {
        status: state?.status || 'UNKNOWN',
        verification: verification.status || 'UNKNOWN',
        selfReview: selfReview.status || 'UNKNOWN',
        attempts: state?.attempts?.length || 0,
        changedFiles: state?.impact?.changedFiles?.length || 0,
        changedFilesList: state?.impact?.changedFiles || [],
        risk: state?.risk?.risk || 'UNKNOWN',
        impact: state?.impact?.impact || 'UNKNOWN',
        contextTokens:
            state?.route?.budget?.estimatedTokens ||
            state?.context?.budget?.estimatedTokens ||
            null,
        selectedContext: state?.context?.selected?.length || 0,
        routeType: state?.route?.taskType || null,
        primaryTrigger: state?.route?.primaryTrigger || null,
        durationMs:
            state?.startedAt && state?.finishedAt
                ? Math.max(0, new Date(state.finishedAt) - new Date(state.startedAt))
                : null,
        regressionRecurring: state?.regression?.recurring || 0,
    };
}

function runCommand(command, task, project, resultPath) {
    const rendered = command
        .replaceAll('{task}', task)
        .replaceAll('{project}', project)
        .replaceAll('{result}', resultPath);
    const started = Date.now();
    const [file, ...args] = tokenize(rendered);
    const r = spawnSync(file, args, {
        cwd: project,
        encoding: 'utf8',
        timeout: 30 * 60 * 1000,
        maxBuffer: 16 * 1024 * 1024,
    });
    return {
        command: rendered,
        exitCode: r.status,
        durationMs: Date.now() - started,
        stdout: (r.stdout || '').slice(-8000),
        stderr: (r.stderr || '').slice(-8000),
    };
}

function prepareProject(source, runDir) {
    fs.rmSync(runDir, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(runDir), { recursive: true });
    copyDir(source, runDir);
    return runDir;
}

function main() {
    const manifestPath = path.resolve(ROOT, arg('--manifest', 'benchmarks/tasks.json'));
    const manifest = loadJson(manifestPath);
    const baselineCommand = arg('--baseline-command');
    const faifCommand = arg('--faif-command');
    const execute = flag('--execute');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputDir = path.resolve(ROOT, arg('--output', `.faif/benchmarks/${timestamp}`));
    fs.mkdirSync(outputDir, { recursive: true });

    const report = {
        schemaVersion: 1,
        manifest: path.relative(ROOT, manifestPath),
        startedAt: now(),
        mode: execute ? 'execute' : 'plan',
        tasks: [],
        summary: {},
    };

    for (const task of manifest.tasks || []) {
        const source = path.resolve(ROOT, task.project);
        if (!fs.existsSync(source)) throw new Error(`Benchmark project not found: ${task.project}`);
        const row = { id: task.id, task: task.task, project: task.project, runs: {} };
        for (const [label, command] of [
            ['baseline', baselineCommand],
            ['faif', faifCommand],
        ]) {
            const runDir = path.join(outputDir, `${safeName(task.id)}-${label}`);
            const resultPath = path.join(runDir, RUNTIME_STATE_FILE);
            prepareProject(source, runDir);
            if (!execute || !command) {
                row.runs[label] = {
                    status: 'NOT_RUN',
                    reason: !execute ? 'plan-only' : 'command-not-provided',
                    project: runDir,
                };
                continue;
            }
            const commandResult = runCommand(command, task.task, runDir, resultPath);
            let metrics = null;
            if (fs.existsSync(resultPath)) {
                try {
                    metrics = metricFromState(loadJson(resultPath));
                } catch (e) {
                    metrics = { stateReadError: e.message };
                }
            }
            row.runs[label] = { ...commandResult, metrics, project: runDir };
        }
        report.tasks.push(row);
    }

    const pairs = report.tasks.filter((t) => t.runs.baseline?.metrics && t.runs.faif?.metrics);
    report.summary = {
        tasks: report.tasks.length,
        comparable: pairs.length,
        baselinePass: pairs.filter((t) => t.runs.baseline.metrics.verification === 'PASS').length,
        faifPass: pairs.filter((t) => t.runs.faif.metrics.verification === 'PASS').length,
        baselineAvgAttempts: average(pairs.map((t) => t.runs.baseline.metrics.attempts)),
        faifAvgAttempts: average(pairs.map((t) => t.runs.faif.metrics.attempts)),
        baselineAvgChangedFiles: average(pairs.map((t) => t.runs.baseline.metrics.changedFiles)),
        faifAvgChangedFiles: average(pairs.map((t) => t.runs.faif.metrics.changedFiles)),
        baselineAvgContextTokens: average(pairs.map((t) => t.runs.baseline.metrics.contextTokens)),
        faifAvgContextTokens: average(pairs.map((t) => t.runs.faif.metrics.contextTokens)),
    };
    report.finishedAt = now();
    const output = path.join(outputDir, 'report.json');
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
    if (flag('--json')) console.log(JSON.stringify(report, null, 2));
    else {
        console.log(
            `FAIF Benchmark ${report.mode}: ${report.summary.tasks} tasks, ${report.summary.comparable} comparable`,
        );
        console.log(`Report: ${path.relative(ROOT, output)}`);
        if (!execute)
            console.log(
                'Provide --execute plus baseline/FAIF commands to collect measured results.',
            );
    }
}
function average(values) {
    const valid = values.filter((v) => Number.isFinite(v));
    return valid.length
        ? Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2))
        : null;
}
if (require.main === module) main();
module.exports = { metricFromState, average };
