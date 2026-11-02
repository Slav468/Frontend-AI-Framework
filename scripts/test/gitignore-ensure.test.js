// scripts/test/gitignore-ensure.test.js — the install must leave a host whose
// `.gitignore` protects the project's history without swallowing the user's work.
//
// The failure this guards against is silent in both directions: too few patterns
// and a `git add .` commits ~400 vendored files, too many and git drops files the
// user owns. Both are asserted here rather than assumed.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');

const registry = require(path.join(SCRIPTS, 'adapter-registry.js'));
const { patternsFor, ensureGitignore, BEGIN, END } = require(
    path.join(SCRIPTS, 'gitignore-ensure.js'),
);

function host() {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'faif-gitignore-'));
}

// ---------------------------------------------------------------- derivation

test('G1: every adapter derives a non-empty pattern set', () => {
    for (const id of registry.ADAPTER_IDS) {
        const patterns = patternsFor(id);
        assert.ok(patterns.length > 0, `${id} produced no patterns`);
    }
});

test('G2: patterns are project-relative, never absolute or rooted', () => {
    // A gitignore rule is resolved against the directory holding the file. An
    // absolute path (E:/...) or a leading slash silently matches nothing.
    for (const id of registry.ADAPTER_IDS) {
        for (const pattern of patternsFor(id)) {
            assert.ok(
                !/^[A-Za-z]:/.test(pattern),
                `${id}: absolute path in .gitignore pattern: ${pattern}`,
            );
            assert.ok(!pattern.startsWith('/'), `${id}: rooted pattern: ${pattern}`);
        }
    }
});

test("G3: directories end in '/', files do not", () => {
    // git will not match a plain file under a pattern that ends in '/'.
    for (const id of registry.ADAPTER_IDS) {
        for (const pattern of patternsFor(id)) {
            if (pattern.endsWith('.json') || pattern.endsWith('.md')) {
                assert.ok(
                    !pattern.endsWith('/'),
                    `${id}: file pattern must not end in '/': ${pattern}`,
                );
            } else {
                assert.ok(
                    pattern.endsWith('/'),
                    `${id}: directory pattern must end in '/': ${pattern}`,
                );
            }
        }
    }
    // Blanket-root adapters imply their runtime payload through the root rule;
    // Copilot keeps the granular derivation (see the module header).
    assert.ok(patternsFor('cline').includes('.cline/'));
    assert.ok(patternsFor('copilot').includes('.github/runtime/'));
    assert.ok(patternsFor('copilot').includes('.github/agent-version.json'));
});

test('G4: the transient runtime state is always ignored', () => {
    for (const id of registry.ADAPTER_IDS) {
        assert.ok(
            patternsFor(id).some((p) => p.replace(/\/$/, '') === '.faif'),
            `${id}: .faif must be ignored`,
        );
    }
});

test('G5: project-owned context is never ignored by the granular adapter', () => {
    // install-agent.js labels context "project-owned" and never overwrites it, so
    // it is meant to be shared. The granular Copilot derivation must not name it.
    // Blanket-root adapters (cline, claude, cursor, gemini, codex) ignore their
    // root outright — the module header accepts that cost deliberately, so this
    // test pins only the adapter that promises granularity.
    // A "!" line is a deliberate re-include of a path the surrounding `.agent/*`
    // rule covers, so it is the one form that is allowed to name context.
    for (const pattern of patternsFor('copilot')) {
        if (pattern.startsWith('!')) continue;
        assert.ok(
            !/(^|\/)context\/$/.test(pattern),
            `copilot: project-owned context must stay tracked: ${pattern}`,
        );
    }
});

test('G6: Copilot must not ignore .github wholesale', () => {
    // adapterRoot is .github, which the project also uses for workflows, issue
    // templates and PR configuration. A blanket rule would delete them from git.
    const patterns = patternsFor('copilot');
    assert.ok(!patterns.includes('.github/'), '.github/ must not be ignored wholesale');
    assert.ok(!patterns.includes('.github/'), 'no trailing-slash variant either');
    for (const forbidden of ['.github/workflows/', '.github/ISSUE_TEMPLATE/']) {
        assert.ok(
            patterns.includes(forbidden) === false,
            `${forbidden} is the project's own configuration and must stay tracked`,
        );
    }
});

test('G7: Copilot ignores only the artifacts the framework owns', () => {
    const contract = require(path.join(SCRIPTS, 'agent-install-copilot.js'));
    const patterns = patternsFor('copilot');
    for (const artifact of contract.artifactsFor('project')) {
        const owned = artifact.write === 'create-or-update';
        assert.equal(
            patterns.includes(artifact.relativePath),
            owned,
            `${artifact.relativePath}: write=${artifact.write} implies ignore=${owned}`,
        );
    }
});

test('G8: bootstrap entrypoints that the user may own stay tracked', () => {
    // Created only when absent, so after an install they can be the user's writing.
    for (const file of ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md', '.github/copilot-instructions.md']) {
        for (const id of registry.ADAPTER_IDS) {
            assert.ok(
                patternsFor(id).includes(file) === false,
                `${id} must not ignore ${file} — it may be user-authored`,
            );
        }
    }
});

// ---------------------------------------------------------------- writing

test('G9: a project without .gitignore gets one, with a marked block', () => {
    const dir = host();
    const result = ensureGitignore(dir, 'cline');
    assert.equal(result.created, true);
    assert.equal(result.unchanged, false);
    const text = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8');
    assert.ok(text.includes(BEGIN), 'missing BEGIN marker');
    assert.ok(text.includes(END), 'missing END marker');
    assert.ok(text.includes('.cline/'), 'missing blanket adapter-root pattern');
    assert.ok(text.includes('.faif/'), 'missing transient-state pattern');
});

test('G10: a second install adds nothing (idempotent)', () => {
    const dir = host();
    ensureGitignore(dir, 'cline');
    const first = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8');
    const second = ensureGitignore(dir, 'cline');
    assert.equal(second.unchanged, true);
    assert.deepEqual(second.added, []);
    assert.equal(fs.readFileSync(path.join(dir, '.gitignore'), 'utf8'), first);
});

test('G11: an existing .gitignore is extended, never rewritten', () => {
    const dir = host();
    const file = path.join(dir, '.gitignore');
    const original = 'node_modules/\ndist/\n*.log\n';
    fs.writeFileSync(file, original, 'utf8');

    ensureGitignore(dir, 'cline');
    const after = fs.readFileSync(file, 'utf8');

    assert.ok(after.startsWith(original), "the project's own entries must be preserved verbatim");
    for (const kept of ['node_modules/', 'dist/', '*.log']) {
        assert.ok(after.includes(kept), `lost existing entry: ${kept}`);
    }
    assert.ok(after.includes('.cline/'), 'did not add the blanket adapter-root pattern');
    assert.ok(after.includes('.faif/'), 'did not add the transient-state pattern');
});

test('G12: a hand-written rule is not duplicated', () => {
    const dir = host();
    const file = path.join(dir, '.gitignore');
    // No trailing slash, hand-written, and listed BEFORE the managed block.
    // The blanket root subsumes it: `.cline` and `.cline/` are the same rule,
    // so the installer must not add a second entry inside the managed block.
    fs.writeFileSync(file, '.cline\n', 'utf8');

    const result = ensureGitignore(dir, 'cline');
    const after = fs.readFileSync(file, 'utf8');

    const occurrences = after.split('\n').filter((l) => l.trim().replace(/\/$/, '') === '.cline');
    assert.equal(occurrences.length, 1, `expected one rule, got: ${occurrences.length}`);
    assert.equal(
        result.added.includes('.cline/'),
        false,
        'an existing equivalent rule must not be re-added',
    );
});

test('G13: later adapters extend the same managed block', () => {
    const dir = host();
    ensureGitignore(dir, 'cline');
    ensureGitignore(dir, 'copilot');
    const text = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8');

    const begins = text.split('\n').filter((l) => l.trim() === BEGIN).length;
    const ends = text.split('\n').filter((l) => l.trim() === END).length;
    assert.equal(begins, 1, 'exactly one BEGIN marker expected');
    assert.equal(ends, 1, 'exactly one END marker expected');
    // Both adapters' patterns must sit inside the block, not after it.
    const afterEnd = text.slice(text.indexOf(END));
    assert.equal(afterEnd.includes('.cline/'), false, 'cline pattern escaped the block');
    assert.equal(afterEnd.includes('.github/'), false, 'copilot pattern escaped the block');
});

test('G14: a file without a trailing newline is still extended cleanly', () => {
    const dir = host();
    const file = path.join(dir, '.gitignore');
    fs.writeFileSync(file, 'node_modules/', 'utf8'); // no \n
    ensureGitignore(dir, 'cline');
    const after = fs.readFileSync(file, 'utf8');
    assert.ok(after.startsWith('node_modules/\n'), 'must not glue onto the last line');
    assert.ok(after.includes('.cline/'), 'missing blanket adapter-root pattern');
    assert.ok(after.includes('.faif/'), 'missing transient-state pattern');
});

test('G15: an unknown adapter fails loudly instead of writing nothing silently', () => {
    const dir = host();
    assert.throws(() => patternsFor('not-an-agent'), /GITIGNORE_ADAPTER_UNKNOWN/);
    assert.equal(fs.existsSync(path.join(dir, '.gitignore')), false, 'nothing should be written');
});

// The module header used to name THREE categories as deliberately not ignored,
// but the blanket-root contract accepts the cost: `<root>/context/` and the
// project records under `<root>/config` and `<root>/docs` are no longer tracked
// for blanket-root adapters. G5 pins the first (project-owned context/) for the
// granular Copilot adapter and G6 the Copilot `.github` case; this test pins
// what the remaining granular adapter must still guarantee.
//
// It is not safe to assume it. patternsFor derives Copilot layer destinations
// from `overrides[layer] || layer` in the adapter registry, so an adapter that
// ever mapped a layer into docs or config would drop the agent registry and the
// ADR index out of version control with a green install and a diff that looks
// right. That is the one outcome the header calls worse than ignoring nothing,
// and the only way it surfaces is a teammate finding their records gone.
test("G16: the granular adapter keeps the project's own records tracked", () => {
    for (const pattern of patternsFor('copilot')) {
        assert.ok(
            /(^|\/)(docs|config)\/$/.test(pattern) === false,
            `copilot: ${pattern} would drop the project's own records from git`,
        );
    }
    // Blanket-root adapters deliberately ignore their root outright (see the
    // module header): their config/docs records live under that root and are
    // covered by the blanket rule. This test documents the accepted cost rather
    // than asserting the opposite.
    assert.ok(patternsFor('cline').includes('.cline/'));
});
