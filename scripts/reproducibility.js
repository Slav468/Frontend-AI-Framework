#!/usr/bin/env node
// FAIF Reproducibility Manifest v1 — deterministic environment/config/context snapshot.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const RUNTIME = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'runtime-v2.json'), 'utf8'));
function arg(name, fallback = null) {
    const p = `${name}=`;
    const x = process.argv.find((a) => a.startsWith(p));
    return x ? x.slice(p.length) : fallback;
}
function sha(v) {
    return crypto.createHash('sha256').update(v).digest('hex');
}
function readJson(p) {
    try {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
        return null;
    }
}
function fileMeta(p) {
    if (!fs.existsSync(p)) return null;
    const b = fs.readFileSync(p);
    return { path: path.relative(ROOT, p), sha256: sha(b), bytes: b.length };
}
function git(cmd) {
    try {
        return execFileSync('git', cmd, {
            cwd: ROOT,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
    } catch {
        return null;
    }
}
function build(project, runId = null) {
    project = path.resolve(project);
    const statePath = path.join(project, RUNTIME.stateFile);
    if (!fs.existsSync(statePath)) throw new Error(`Runtime state not found: ${statePath}`);
    const state = readJson(statePath);
    const id = runId || state.runId;
    if (!id) throw new Error('runId missing');
    const files = [
        'package.json',
        'config/runtime-v2.json',
        'config/agent-registry-v1.json',
        'benchmarks/tasks.json',
        'benchmarks/agents.example.json',
    ]
        .map((x) => path.join(ROOT, x))
        .map(fileMeta)
        .filter(Boolean);
    const env = {
        node: process.version,
        platform: process.platform,
        arch: process.arch,
        cwd: project,
        faifRoot: ROOT,
        timezone: process.env.TZ || null,
    };
    const manifest = {
        schemaVersion: 1,
        deterministic: true,
        generatedAt: new Date().toISOString(),
        runId: id,
        source: {
            gitHead: git(['rev-parse', 'HEAD']),
            gitStatus: git(['status', '--short']),
            project: project,
        },
        runtime: { config: RUNTIME, configSha256: sha(JSON.stringify(RUNTIME)) },
        environment: env,
        agent: {
            registry: readJson(path.join(ROOT, 'config/agent-registry-v1.json')),
            hostCommandConfigured: Boolean(process.env.FAIF_HOST_AGENT_COMMAND),
        },
        configFiles: files,
        contextSnapshot: {
            route: state.route || null,
            context: state.context || null,
            feedback: state.contextFeedback || null,
        },
        task: state.task || null,
        state: { schemaVersion: state.schemaVersion, status: state.status },
    };
    manifest.snapshotHash = sha(JSON.stringify({ ...manifest, generatedAt: undefined }));
    return manifest;
}
function main() {
    const project = arg('--project', process.cwd());
    const out = arg(
        '--output',
        path.join(
            path.resolve(project),
            '.faif',
            `reproducibility-${arg('--run-id') || 'latest'}.json`,
        ),
    );
    const m = build(project, arg('--run-id'));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(m, null, 2) + '\n');
    console.log(`Reproducibility manifest: ${out}`);
    if (process.argv.includes('--json')) console.log(JSON.stringify(m, null, 2));
}
if (require.main === module)
    try {
        main();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
module.exports = { build, sha };
