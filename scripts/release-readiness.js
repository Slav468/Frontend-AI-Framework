#!/usr/bin/env node
// Release readiness is a gate report, not a benchmark or agent simulator.
//
// It was previously a list: every gate with `requiresExternalAgent` or
// `requiresHumanReview` was reported BLOCKED without running anything, and the
// tool could never report PASS. That made it a todo list wearing a lanyard —
// and it hid the fact that `real-agent` has a runnable command and was passing
// already.
//
// A gate is now resolved by what it actually is:
//
//   1. it has a `command`  → run it, report its exit code. `real-agent` is in
//      this class: `agent:preflight` exits 0 only when a host agent is really
//      available, and 2 when none is.
//   2. it has no `command`  → nothing here can prove it. Reported
//      NOT_VERIFIABLE with what would satisfy it, never as PASS and never as a
//      fabricated failure.
//
// Local gates are run only with --run, because `npm test` is minutes long and a
// report should not silently cost that. Without it they are reported PENDING.
//
// Usage:
//   node scripts/release-readiness.js            # report, nothing executed
//   node scripts/release-readiness.js --run      # execute the runnable gates
//   node scripts/release-readiness.js --json
//
// Exit: 0 all blocking gates PASS · 2 something blocking is not PASS ·
//       3 everything blocking is PASS or is not verifiable here.
'use strict';

const fs = require('fs');
const path = require('path');
const packageManager = require('./package-manager');

const ROOT = path.resolve(__dirname, '..');
const CONFIG_REL = path.join('config', 'release-gates-v1.json');

function loadGates() {
    const config = JSON.parse(fs.readFileSync(path.join(ROOT, CONFIG_REL), 'utf8'));
    return config.gates || [];
}

function runCommand(command) {
    // Gate commands are `npm <verb> [script]`. Windows cannot spawn the npm shim
    // without a shell, and FAIF's execution contract is shell-free, so resolve the
    // command through package-manager (node <npm-cli.js> …) exactly as the other
    // gates do. See scripts/package-manager.js.
    const parts = command.trim().split(/\s+/);
    const [pm, ...args] = parts;
    const r = packageManager.run(pm, args, { cwd: ROOT, encoding: 'utf8', timeout: 1800000 });
    if (r.error) return { ok: false, code: null, reason: r.error.message };
    return {
        ok: r.status === 0,
        code: r.status,
        reason: r.status === 0 ? 'exit 0' : `exit ${r.status}`,
    };
}

/** What a gate with no command needs, so the report is actionable. */
function expectation(gate) {
    if (gate.requiresHumanReview) {
        return 'a human must record the review; there is no command to run here';
    }
    if (gate.id === 'benchmark') {
        return 'run the real baseline/FAIF benchmark; a harness exists under benchmarks/ but is not wired as a gate command';
    }
    if (gate.id === 'long-running-live-soak') {
        return 'run a multi-hour live session against a real host agent (Cline/Cursor); this cannot run in CI';
    }
    return 'no command configured';
}

function resolveGate(gate, run) {
    const id = gate.id;
    if (gate.command) {
        if (run) {
            const r = runCommand(gate.command);
            return {
                id,
                command: gate.command,
                blocking: gate.blocking === true,
                status: r.ok ? 'PASS' : 'FAIL',
                reason: r.reason,
            };
        }
        return {
            id,
            command: gate.command,
            blocking: gate.blocking === true,
            status: 'PENDING',
            reason: 'runnable; pass --run to execute',
        };
    }
    return {
        id,
        command: null,
        blocking: gate.blocking === true,
        status: 'NOT_VERIFIABLE',
        reason: expectation(gate),
        requiresHumanReview: gate.requiresHumanReview === true,
        requiresExternalAgent: gate.requiresExternalAgent === true,
    };
}

function report(run) {
    const gates = loadGates().map((g) => resolveGate(g, run));
    const blocking = gates.filter((g) => g.blocking);
    const failing = blocking.filter((g) => g.status === 'FAIL');
    const unresolved = blocking.filter(
        (g) => g.status === 'NOT_VERIFIABLE' || g.status === 'PENDING',
    );
    const status =
        failing.length > 0 ? 'BLOCKED' : unresolved.length > 0 ? 'REQUIRES_VERIFICATION' : 'PASS';
    return {
        schemaVersion: 2,
        status,
        executed: run,
        gates,
        blockingGates: blocking.map((g) => g.id),
        failedGates: failing.map((g) => g.id),
        unresolvedGates: unresolved.map((g) => g.id),
    };
}

function main() {
    const args = process.argv.slice(2);
    const run = args.includes('--run');
    const asJson = args.includes('--json');
    const out = report(run);

    if (asJson) {
        console.log(JSON.stringify(out, null, 2));
    } else {
        console.log(
            `release readiness: ${out.status}${run ? '' : ' (nothing executed; --run to execute runnable gates)'}`,
        );
        for (const g of out.gates) {
            const mark = g.blocking ? '[blocking]' : '[optional]';
            console.log(`  ${mark} ${g.id.padEnd(16)} ${g.status.padEnd(16)} ${g.reason}`);
        }
        if (out.failedGates.length > 0) console.log(`  failing:    ${out.failedGates.join(', ')}`);
        if (out.unresolvedGates.length > 0)
            console.log(`  unresolved: ${out.unresolvedGates.join(', ')}`);
    }

    if (out.status === 'PASS') return 0;
    if (out.status === 'BLOCKED') return 2;
    return 3;
}

module.exports = { report, resolveGate, loadGates };

if (require.main === module) {
    process.exit(main());
}
