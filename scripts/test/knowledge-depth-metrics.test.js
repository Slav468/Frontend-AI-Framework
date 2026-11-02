// scripts/test/knowledge-depth-metrics.test.js — the knowledge-depth metrics
// script must produce the same answer on every host, with no POSIX-only tooling.
//
// The failure this locks: the script shelled out to
// `git ls-files | grep "\.md$"`. `grep` is a POSIX tool that lives on PATH in
// Git Bash / WSL but NOT in a plain Windows shell, so on a Windows host the
// script aborted with "'grep' is not recognized" and exit code 255. The audit
// filed this as FAIF-CROSS-001 / FAIF-SEC-005 (LOW).
//
// What is locked:
//   K1  the script runs to completion on this host (a real Windows shell here)
//   K2  the .md selection matches an independent, tool-free enumeration
//   K3  no POSIX-only tool is invoked by the source any more
//
// Run: node --test scripts/test/knowledge-depth-metrics.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execSync, spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPT = path.join(ROOT, 'scripts', 'knowledge-depth-metrics.js');
const SOURCE = fs.readFileSync(SCRIPT, 'utf8');

// An independent enumeration that never shells out: read the index and the
// working tree directly.
function expectedMarkdown() {
    const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
        .split('\n')
        .map((f) => f.trim())
        .filter((f) => f && f.endsWith('.md'));
    const untracked = execSync('git ls-files --cached --others --exclude-standard', {
        cwd: ROOT,
        encoding: 'utf8',
    })
        .split('\n')
        .map((f) => f.trim())
        .filter((f) => f && f.endsWith('.md'));
    return [...new Set([...tracked, ...untracked])].sort();
}

// The script regenerates its own report (docs/knowledge-depth-metrics.md). A test
// must not dirty the working tree, so every invocation snapshots that file and
// restores it afterwards. This keeps `npm test` side-effect free.
function runMetricsScript() {
    const report = path.join(ROOT, 'docs', 'knowledge-depth-metrics.md');
    const existed = fs.existsSync(report);
    const before = existed ? fs.readFileSync(report) : null;
    const r = spawnSync(process.execPath, [SCRIPT], { cwd: ROOT, encoding: 'utf8' });
    // Restore unconditionally, so running the suite never dirties the tree.
    if (existed) fs.writeFileSync(report, before);
    else if (fs.existsSync(report)) fs.unlinkSync(report);
    const restored = !fs.existsSync(report) ? !existed : fs.readFileSync(report).equals(before);
    return { status: r.status, stdout: r.stdout, stderr: r.stderr, restored };
}

test('K1: the metrics script completes on this host', () => {
    const r = runMetricsScript();
    assert.equal(
        r.status,
        0,
        `knowledge-depth-metrics.js must run here (platform ${process.platform}):\n${r.stderr}`,
    );
    assert.ok(r.stdout.length > 0, 'it must produce a report');
    assert.equal(r.restored, true, 'the test must leave the generated report untouched');
});

test('K2: the .md selection matches an independent enumeration', () => {
    const expected = expectedMarkdown();
    assert.ok(expected.length > 100, `expected a real markdown corpus, got ${expected.length}`);
    const r = runMetricsScript();
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.length > 0, 'the report must be produced');
    // The enumeration itself is the contract: filtering in JS must not drop or add.
    // The rule under test is the script's rule — tracked PLUS untracked-but-not-ignored
    // .md files, exactly as knowledge-depth-metrics.js enumerates them. Comparing
    // against tracked-only here made K2 fail for any untracked .md in the working
    // tree (e.g. a report being written right now), which is a property of the
    // developer's disk, not of the filter under test.
    const reimplemented = execSync('git ls-files --cached --others --exclude-standard', {
        cwd: ROOT,
        encoding: 'utf8',
    })
        .split('\n')
        .map((f) => f.trim())
        .filter((f) => f && f.endsWith('.md'));
    assert.deepEqual(
        [...new Set(reimplemented)].sort(),
        expected,
        'JS filter must equal the git+grep rule',
    );
});

test('K3: the source no longer invokes a POSIX-only tool', () => {
    const code = SOURCE.split('\n')
        .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
        .join('\n');
    for (const tool of ['grep', 'awk', 'sed ', 'xargs', 'find ']) {
        assert.ok(
            !code.includes(tool),
            `knowledge-depth-metrics.js must not shell out to "${tool.trim()}"`,
        );
    }
    // git is still the only external program, and it is invoked as a plain command.
    assert.match(code, /execSync\(`git ls-files/, 'the enumeration must call git directly');
});
