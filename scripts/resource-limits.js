#!/usr/bin/env node
// P10 resource-limit policy: deterministic, host-owned, fail-closed checks.
const fs = require('fs');
const path = require('path');
const CONFIG = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'config', 'resource-limits-v1.json'), 'utf8'),
);
// A limit nobody could read is not a limit that was met. `Number('abc')` is NaN
// and every comparison against NaN is false, so a garbage value passed a module
// whose header promises fail-closed checks — silently, and identically to a value
// that was genuinely absent. An unreadable limit now fails and names itself.
function bounded(value, code, max) {
    if (value == null) return [];
    if (String(value).trim() === '') return [`${code}:INVALID:${String(value)}`];
    const n = Number(value);
    if (!Number.isFinite(n)) return [`${code}:INVALID:${String(value)}`];
    return n > max ? [`${code}:${n}>${max}`] : [];
}

function validate(opts = {}) {
    const problems = [];
    const task = String(opts.task || '');
    if (task.length > CONFIG.maxTaskChars)
        problems.push(`TASK_TOO_LARGE:${task.length}>${CONFIG.maxTaskChars}`);
    const paths = Array.isArray(opts.paths) ? opts.paths : [];
    if (paths.length > CONFIG.maxPaths)
        problems.push(`PATH_COUNT_EXCEEDED:${paths.length}>${CONFIG.maxPaths}`);
    for (const p of paths)
        if (String(p).length > CONFIG.maxPathChars)
            problems.push(`PATH_TOO_LARGE:${String(p).length}>${CONFIG.maxPathChars}`);
    problems.push(
        ...bounded(opts.agentTimeoutMs, 'AGENT_TIMEOUT_EXCEEDED', CONFIG.maxAgentTimeoutMs),
    );
    problems.push(
        ...bounded(opts.maxAttempts, 'REWORK_ATTEMPTS_EXCEEDED', CONFIG.maxReworkAttempts),
    );
    problems.push(...bounded(opts.maxFiles, 'MAX_FILES_EXCEEDED', CONFIG.maxFiles));
    if (opts.implementCommand && String(opts.implementCommand).length > CONFIG.maxCommandChars)
        problems.push(
            `COMMAND_TOO_LARGE:${String(opts.implementCommand).length}>${CONFIG.maxCommandChars}`,
        );
    if (opts.reworkCommand && String(opts.reworkCommand).length > CONFIG.maxCommandChars)
        problems.push(
            `REWORK_COMMAND_TOO_LARGE:${String(opts.reworkCommand).length}>${CONFIG.maxCommandChars}`,
        );
    return { status: problems.length ? 'FAIL' : 'PASS', problems, config: CONFIG };
}
function checkFile(file, maxBytes) {
    try {
        const bytes = fs.statSync(file).size;
        return { status: bytes > maxBytes ? 'FAIL' : 'PASS', bytes, maxBytes };
    } catch (e) {
        return { status: 'MISSING', bytes: 0, maxBytes, error: e.message };
    }
}
module.exports = { CONFIG, validate, checkFile };
if (require.main === module) {
    const args = Object.fromEntries(
        process.argv
            .slice(2)
            .filter((x) => x.startsWith('--'))
            .map((x) => {
                const [k, ...v] = x.slice(2).split('=');
                return [k, v.join('=') || true];
            }),
    );
    const result = validate(args);
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.status === 'PASS' ? 0 : 1);
}
