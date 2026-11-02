// verification.js — deterministic post-implementation verification engine.
//
// Usage:
//   node scripts/verification.js [project-root] [options]
//   --task "Fix login form"
//   --json
//   --no-run
//   --max-files=12
//
// The engine verifies the target project, not the FAIF repository itself.
// It discovers package-manager scripts, runs safe quality gates, inspects the
// git diff when available, and returns an explainable PASS/WARN/FAIL result.
// No LLM is required for this layer.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const packageManager = require('./package-manager');

const FAIF_ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(FAIF_ROOT, 'config', 'verification-v2.json');
const CONFIG = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

function argValue(name, fallback = null) {
    const prefix = `${name}=`;
    const hit = process.argv.find((a) => a.startsWith(prefix));
    return hit ? hit.slice(prefix.length) : fallback;
}

function hasFlag(name) {
    return process.argv.includes(name);
}

function readPackage(root) {
    const file = path.join(root, 'package.json');
    if (!fs.existsSync(file)) return null;
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
        return null;
    }
}

function detectPackageManager(root) {
    if (fs.existsSync(path.join(root, 'pnpm-lock.yaml'))) return 'pnpm';
    if (fs.existsSync(path.join(root, 'yarn.lock'))) return 'yarn';
    if (fs.existsSync(path.join(root, 'bun.lockb')) || fs.existsSync(path.join(root, 'bun.lock')))
        return 'bun';
    return 'npm';
}

function scriptCommand(pm, script) {
    if (pm === 'yarn') return packageManager.resolve('yarn', [script]);
    if (pm === 'pnpm') return packageManager.resolve('pnpm', [script]);
    if (pm === 'bun') return packageManager.resolve('bun', ['run', script]);
    return packageManager.resolve('npm', ['run', script]);
}

function runCommand(cmd, cwd, timeoutMs) {
    const started = Date.now();
    const r = spawnSync(cmd[0], cmd.slice(1), {
        cwd,
        encoding: 'utf8',
        timeout: timeoutMs,
        windowsHide: true,
        maxBuffer: 4 * 1024 * 1024,
    });
    const timedOut = r.error && r.error.code === 'ETIMEDOUT';
    return {
        ok: r.status === 0 && !timedOut,
        code: timedOut ? 124 : r.status,
        durationMs: Date.now() - started,
        stdout: (r.stdout || '').trim(),
        stderr: (r.stderr || '').trim(),
        command: cmd.join(' '),
    };
}

function selectScript(scripts, candidates) {
    for (const candidate of candidates) if (scripts[candidate]) return candidate;
    return null;
}

function runQualityGates(root, pkg, opts) {
    if (opts.noRun || !pkg) return [];
    const pm = detectPackageManager(root);
    const scripts = pkg.scripts || {};
    const rows = [];
    for (const check of CONFIG.checks) {
        const script = selectScript(scripts, check.scriptCandidates);
        if (!script) {
            rows.push({ id: check.id, status: 'SKIP', reason: 'no matching package script' });
            continue;
        }
        const result = runCommand(scriptCommand(pm, script), root, CONFIG.defaultTimeoutMs);
        rows.push({
            id: check.id,
            status: result.ok ? 'PASS' : 'FAIL',
            script,
            ...result,
        });
        // Do not run expensive later gates after a hard failure; the first failure
        // is more actionable and prevents a cascade of secondary errors.
        if (!result.ok) break;
    }
    return rows;
}

function gitAvailable(root) {
    const r = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], {
        cwd: root,
        encoding: 'utf8',
    });
    return r.status === 0 && r.stdout.trim() === 'true';
}

function gitDiff(root) {
    if (!gitAvailable(root)) return { available: false, files: [], raw: '' };
    const unstaged = spawnSync('git', ['diff', '--name-status', '--find-renames'], {
        cwd: root,
        encoding: 'utf8',
    });
    const staged = spawnSync('git', ['diff', '--cached', '--name-status', '--find-renames'], {
        cwd: root,
        encoding: 'utf8',
    });
    const status = spawnSync('git', ['status', '--short'], { cwd: root, encoding: 'utf8' });
    if (unstaged.status !== 0 || staged.status !== 0 || status.status !== 0)
        return {
            available: false,
            files: [],
            raw: unstaged.stderr || staged.stderr || status.stderr || '',
        };
    const rows = [];
    for (const text of [staged.stdout || '', unstaged.stdout || '']) {
        for (const line of text.split(/\r?\n/).filter(Boolean)) {
            const parts = line.split(/\s+/);
            rows.push({ status: parts[0], path: parts.slice(1).join(' ') });
        }
    }
    // `git diff` does not report untracked files. Include them so an agent cannot
    // evade the changed-file guard by creating new source files.
    for (const line of (status.stdout || '').split(/\r?\n/).filter(Boolean)) {
        if (line.startsWith('?? ')) rows.push({ status: '??', path: line.slice(3) });
    }
    const seen = new Set();
    const files = rows.filter((row) => {
        const key = `${row.status}:${row.path}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
    return {
        available: true,
        files,
        raw: [staged.stdout, unstaged.stdout, status.stdout].filter(Boolean).join('\n'),
    };
}

function changedFilesCheck(diff, opts) {
    if (!diff.available) return { status: 'SKIP', reason: 'git diff unavailable' };
    const maxFiles = opts.maxFiles;
    const problems = [];
    if (diff.files.length > maxFiles)
        problems.push(`changed files ${diff.files.length} > limit ${maxFiles}`);
    for (const row of diff.files) {
        for (const pattern of CONFIG.negative.forbidPatterns) {
            if (row.path.startsWith(pattern) || row.path.includes(`/${pattern}`))
                problems.push(`forbidden changed path: ${row.path}`);
        }
    }
    return {
        status: problems.length ? 'FAIL' : 'PASS',
        changedFiles: diff.files.length,
        maxFiles,
        problems,
    };
}

function taskSignalCheck(task, diff) {
    if (!task) return { status: 'SKIP', reason: 'no task supplied' };
    if (!diff.available) return { status: 'SKIP', reason: 'git diff unavailable' };
    const normalized = task.toLowerCase();
    const files = diff.files.map((f) => f.path.toLowerCase());
    const tokens = normalized.match(/[a-z0-9@#/_-]{3,}/g) || [];
    const fileHints = tokens.filter(
        (t) => /\.(tsx?|jsx?|scss|css|vue|svelte)$/.test(t) || t.includes('/'),
    );
    if (!fileHints.length)
        return { status: 'WARN', reason: 'task has no concrete file/path signal' };
    const matched = fileHints.filter((hint) =>
        files.some((f) => f.includes(hint.replace(/^\.\//, ''))),
    );
    return {
        status: matched.length ? 'PASS' : 'WARN',
        hints: fileHints,
        matched,
        reason: matched.length ? undefined : 'no task path hint appears in git diff',
    };
}

function buildReport(root, task, opts) {
    const pkg = readPackage(root);
    if (!pkg && !opts.noRun) {
        // Verification can still inspect git, but a non-JS project has no package scripts.
    }
    const gates = runQualityGates(root, pkg, opts);
    if (opts.noRun)
        gates.push({
            id: 'quality-gates',
            status: 'SKIP',
            reason: 'execution disabled by --no-run',
        });
    const diff = gitDiff(root);
    const diffCheck = changedFilesCheck(diff, opts);
    const taskCheck = taskSignalCheck(task, diff);
    const hardFailures = [
        ...gates.filter((x) => x.status === 'FAIL'),
        ...(diffCheck.status === 'FAIL' ? [diffCheck] : []),
    ];
    const warnings = [
        ...gates.filter((x) => x.status === 'WARN' || x.status === 'SKIP'),
        ...(diffCheck.status === 'WARN' || diffCheck.status === 'SKIP' ? [diffCheck] : []),
        ...(taskCheck.status === 'WARN' || taskCheck.status === 'SKIP' ? [taskCheck] : []),
    ];
    return {
        version: 2,
        root,
        task: task || null,
        packageManager: pkg ? detectPackageManager(root) : null,
        checks: {
            qualityGates: gates,
            changedFiles: diffCheck,
            taskSignal: taskCheck,
        },
        status: hardFailures.length ? 'FAIL' : warnings.length ? 'WARN' : 'PASS',
        summary: {
            hardFailures: hardFailures.length,
            warnings: warnings.length,
            changedFiles: diff.available ? diff.files.length : null,
            qualityGateFailures: gates.filter((x) => x.status === 'FAIL').length,
        },
    };
}

function printHuman(report) {
    console.log(`Verification Engine v${report.version}`);
    console.log(`project: ${report.root}`);
    if (report.task) console.log(`task: ${report.task}`);
    console.log(`status: ${report.status}`);
    for (const row of report.checks.qualityGates) {
        console.log(
            `  [${row.status}] ${row.id}${row.script ? ` (${row.script})` : ''}${row.reason ? ` — ${row.reason}` : ''}`,
        );
    }
    const d = report.checks.changedFiles;
    console.log(
        `  [${d.status}] changed-files${d.changedFiles != null ? `: ${d.changedFiles}/${d.maxFiles}` : ''}${d.reason ? ` — ${d.reason}` : ''}`,
    );
    const t = report.checks.taskSignal;
    console.log(`  [${t.status}] task-signal${t.reason ? ` — ${t.reason}` : ''}`);
    console.log(
        `summary: failures=${report.summary.hardFailures}, warnings=${report.summary.warnings}`,
    );
}

function main() {
    const positional = process.argv.slice(2).filter((a) => !a.startsWith('--') && !a.includes('='));
    const root = path.resolve(positional[0] || process.cwd());
    const task = argValue('--task');
    const maxFiles = Number(argValue('--max-files', CONFIG.negative.maxChangedFilesDefault));
    const report = buildReport(root, task, {
        noRun: hasFlag('--no-run'),
        maxFiles: Number.isFinite(maxFiles) ? maxFiles : CONFIG.negative.maxChangedFilesDefault,
    });
    if (hasFlag('--json')) console.log(JSON.stringify(report, null, 2));
    else printHuman(report);
    process.exit(report.status === 'FAIL' ? 1 : 0);
}

if (require.main === module) main();

module.exports = {
    buildReport,
    detectPackageManager,
    runQualityGates,
    gitDiff,
    changedFilesCheck,
    taskSignalCheck,
};
