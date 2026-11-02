// examples/run-ci.js — CI gate for the coded examples.
// Replaces the old run-ci.sh so it works cross-platform (Windows included).
//
// 1. Ensures node_modules are installed (calls `npm ci` if missing).
// 2. Runs TypeScript type-check (tsc --noEmit).
// 3. Runs vitest.
//
// Usage: node examples/run-ci.js

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname);

function run(cmd, args, opts = {}) {
    // On Windows npm shims are `npx.cmd`/`npm.cmd` and need a shell to spawn.
    const winExePatched = process.platform === 'win32' && !cmd.includes('.') ? `${cmd}.cmd` : cmd;
    const r = spawnSync(winExePatched, args, {
        cwd: root,
        encoding: 'utf8',
        stdio: 'inherit',
        shell: process.platform === 'win32',
        ...opts,
    });
    if (r.error) {
        console.error(`FAIL: could not spawn "${winExePatched}" —`, r.error.message);
        process.exit(1);
    }
    return r.status;
}

// ── 1. Ensure dependencies ────────────────────────────────────────────────
const nodeModules = resolve(root, 'node_modules');
if (!existsSync(nodeModules)) {
    console.log('→ node_modules not found, running npm ci …');
    const status = run('npm', ['ci']);
    if (status !== 0) {
        console.error('FAIL: npm ci failed.');
        process.exit(status);
    }
    console.log('→ node_modules installed.\n');
}

// ── 2. TypeScript type-check ──────────────────────────────────────────────
console.log('→ TypeScript type-check (tsc --noEmit) …');
const tscStatus = run('npx', ['tsc', '--noEmit', '-p', 'tsconfig.json']);
if (tscStatus !== 0) {
    console.error('FAIL: TypeScript type-check failed.');
    process.exit(tscStatus);
}
console.log('→ TypeScript OK.\n');

// ── 3. Run tests ──────────────────────────────────────────────────────────
console.log('→ Vitest …');
const testStatus = run('npx', ['vitest', 'run']);
if (testStatus !== 0) {
    console.error('FAIL: tests failed.');
    process.exit(testStatus);
}
console.log('\n✓ All examples pass.');
