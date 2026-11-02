#!/usr/bin/env node
// workspace-check.js — flag temporary files left in the working tree.
//
// WHY THIS EXISTS
// policies/behavior/workspace-cleanliness says to remove what you created. A
// written rule is easy to forget, and the failure is invisible: `git status`
// shows a leftover among a dozen other untracked entries, module-inventory
// counts it as a module, and the next session cannot tell a fixture from a
// draft. This repository grew its own evidence — a `nul` file created by shell
// redirection, a `_probe.js` that survived a `git stash`. No existing gate looked
// for untracked files at all.
//
// WHAT IT DOES NOT DO
// It never deletes anything. Deleting is the agent's decision, because only the
// agent knows whether a file is a leftover or somebody's draft. This reports.
//
// NARROW PATTERNS ON PURPOSE
// A false positive on a real document is worse than the leftover it is meant to
// catch, so every pattern here is one this project has actually produced. A
// generic "looks temporary" heuristic would flag real work on the first run and
// be disabled.
//
// Usage:
//   node scripts/workspace-check.js
//   node scripts/workspace-check.js --json

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

const SCRATCH_PATTERNS = [
    // Written by this project's own verification runs, named for the purpose.
    { re: /^_(probe|msg)\.js$/, why: 'scratch probe / commit-message file' },
    { re: /^_[a-z]\d+tests\.js$/, why: 'staged test fragment, appended then deleted' },
    // Windows redirection in a POSIX shell: `2>nul` creates a file named `nul`.
    { re: /^nul$/, why: 'created by shell redirection (2>nul) in Git Bash' },
    // The name one-off diagnostics have taken in this repo before.
    { re: /^tmp-diag/, why: 'one-off diagnostic scratch file' },
];

const IGNORED_DIRS = new Set(['node_modules', '.git', '.faif', '.cline', 'coverage']);

function walk(dir, out, depth) {
    if (depth > 3) return;
    let entries;
    try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
        return;
    }
    for (const e of entries) {
        if (e.isDirectory()) {
            if (IGNORED_DIRS.has(e.name)) continue;
            walk(path.join(dir, e.name), out, depth + 1);
        } else {
            out.push(path.join(dir, e.name));
        }
    }
}

function untrackedFiles() {
    // `git status --porcelain` rather than `git ls-files --others`: it excludes
    // ignored files by itself, so a .gitignore entry is respected without this
    // script keeping a second ignore list in sync.
    let raw;
    try {
        raw = execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], {
            cwd: root,
            encoding: 'utf8',
            maxBuffer: 8 << 20,
        }).split('\n');
    } catch {
        return null; // not a git repository — nothing to say
    }
    return raw
        .filter((l) => l.startsWith('??'))
        .map((l) => l.slice(3).trim().replace(/^"|"$/g, ''))
        .filter(Boolean);
}

function main() {
    const asJson = process.argv.includes('--json');
    const untracked = untrackedFiles();
    if (untracked === null) {
        console.log(
            asJson
                ? JSON.stringify({ schemaVersion: 1, checked: false, findings: [] }, null, 2)
                : 'workspace-check: not a git repository, nothing to check',
        );
        return 0;
    }

    const onDisk = [];
    walk(root, onDisk, 0);

    // Tracked state comes from ls-files, not from the absence of a `??` entry: an
    // untracked file is also absent from ls-files, so inferring it that way labels
    // every leftover as committed. That is the alarming direction to be wrong in.
    let trackedSet = new Set();
    try {
        trackedSet = new Set(
            execFileSync('git', ['ls-files', '-z'], {
                cwd: root,
                encoding: 'utf8',
                maxBuffer: 8 << 20,
            })
                .split('\0')
                .filter(Boolean),
        );
    } catch {
        trackedSet = new Set();
    }

    // Scanned on disk rather than taken from `git status`, so a scratch file that
    // got `git add`ed is still found — that one is permanent, and it matters more.
    const findings = [];
    for (const abs of onDisk) {
        const base = path.basename(abs);
        const rel = path.relative(root, abs).replace(/\\/g, '/');
        for (const p of SCRATCH_PATTERNS) {
            if (!p.re.test(base)) continue;
            findings.push({ file: rel, why: p.why, tracked: trackedSet.has(rel) });
            break;
        }
    }

    if (asJson) {
        console.log(
            JSON.stringify(
                { schemaVersion: 1, checked: true, untrackedCount: untracked.length, findings },
                null,
                2,
            ),
        );
    } else if (findings.length === 0) {
        console.log(
            `workspace-check: clean (${untracked.length} untracked file(s) present, none look like scratch).`,
        );
    } else {
        console.log(`workspace-check: ${findings.length} leftover file(s):`);
        for (const f of findings) {
            console.log(
                ` - ${f.file} — ${f.why}${f.tracked ? ' (TRACKED: committed by accident)' : ''}`,
            );
        }
        console.log('');
        console.log(
            'Delete them, or say why they stay. See policies/behavior/workspace-cleanliness.md.',
        );
    }
    return findings.length ? 1 : 0;
}

process.exit(main());
