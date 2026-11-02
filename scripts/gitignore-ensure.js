#!/usr/bin/env node
// gitignore-ensure.js — keep a host project's .gitignore aligned with an install.
//
// WHY THIS EXISTS
// A project install writes vendored framework content into the host: the adapter
// root, the runtime payload and the transient `.faif` state. Without an ignore
// entry, `git add .` commits several hundred files of installed tooling and the
// host's history becomes unreadable. The installer used to leave this entirely to
// the user, which meant every host discovered it the same way.
//
// THE CONTRACT: TWO PATTERNS, EXCEPT COPILOT
// Every adapter whose root the framework owns outright (`.cline`, `.claude`,
// `.cursor`, `.gemini/framework`, `.agents/framework`) gets exactly two patterns:
// the root and `.faif/`. The root rule implies the runtime payload, the layer
// directories and the version stamps, and unlike an enumerated list it cannot
// drift when a layer is added.
//
// The cost of the blanket rule is deliberate and accepted: git cannot re-include
// a file inside an excluded directory, so `<root>/context/` and the project
// records under `<root>/config` and `<root>/docs` are no longer tracked either.
// An enumerated list promised the opposite and was a list to keep in sync.
//
// COPILOT IS THE EXCEPTION
// Its adapter root is the project's own `.github`, whose workflows, issue
// templates and instructions are the project's, not the framework's — a blanket
// `.github/` would delete them from git. Copilot therefore keeps the granular
// derivation: the runtime payload, non-project layer directories, the version
// stamps, and only the native artifacts the Copilot installation contract marks
// `create-or-update` (a `create-if-absent` artifact may be the user's own
// writing). Bootstrap entrypoints (CLAUDE.md, AGENTS.md, GEMINI.md,
// .github/copilot-instructions.md) are never ignored by any adapter.
//
// WHY THE COPILOT HALF IS DERIVED, NOT LISTED
// Every pattern comes from the adapter registry (`runtimeRoot`, layer
// destinations via `layersView`) or from the Copilot installation contract
// (`artifactsFor`). There is deliberately no second table to keep in sync: a
// seventh adapter must be covered by editing nothing here.
//
// PATTERNS ARE PROJECT-RELATIVE
// A .gitignore rule is resolved against the directory holding the file, so the
// patterns below are relative ("`.cline/`"), never absolute. That also
// keeps the file portable: a host committed with this block can be cloned to any
// path and still ignore the right things.
//
// Usage:
//   node scripts/gitignore-ensure.js <projectRoot> <adapter>
//   node scripts/gitignore-ensure.js <projectRoot> <adapter> --json

const fs = require('fs');
const path = require('path');

const adapterRegistry = require('./adapter-registry');
const { getAgentPlan } = require('./agent-installation');

const ROOT = path.resolve(__dirname, '..');

// Written by install-agent.js; the one place that decides what a host owns.
const STAMP_FILE = 'agent-version.json';

// The ownership manifest sits beside the stamp. Both are machine state: the
// manifest carries a per-file hash and a fresh `installedAt` on every run, so
// committing it guarantees a merge conflict for everyone who installed FAIF
// independently. It is regenerated from scratch by the next install.
const OWNERSHIP_FILE = 'agent-ownership.json';

// Transient runtime state, identical for every adapter.
const RUNTIME_STATE_DIR = '.faif';

// Layers the host owns rather than the framework (install-agent.js:
// "context: kept existing project context (project-owned)").
const PROJECT_OWNED_LAYERS = new Set(['context']);

// Marks the managed region so later installs insert into it instead of
// scattering entries, and so a human can see what is safe to delete.
const BEGIN = '# >>> faif managed block — regenerate with `npm run install:agent`';
const END = '# <<< faif managed block';

function toPosix(p) {
    return p.split(path.sep).join('/');
}

// A pattern is either a directory (trailing "/") or a file. Getting this wrong
// is not cosmetic: git will not match a file under a pattern that ends in "/".
function dir(rel) {
    return { pattern: toPosix(rel).replace(/\/+$/, '') + '/', isDir: true };
}
function file(rel) {
    return { pattern: toPosix(rel), isDir: false };
}

/**
 * Paths this adapter's project install owns, as project-relative patterns.
 * Stable order, so a reinstall produces a stable diff.
 */
function patternsFor(adapter) {
    const spec = adapterRegistry.ADAPTERS[adapter];
    if (!spec) {
        const error = new Error(`GITIGNORE_ADAPTER_UNKNOWN: ${adapter}`);
        error.code = 'GITIGNORE_ADAPTER_UNKNOWN';
        throw error;
    }

    const entries = [];

    if (adapter === 'copilot') {
        // The exception spelled out in the header: `.github` belongs to the project,
        // so only what the framework itself writes may be ignored — derived from the
        // registry and the Copilot installation contract, never from a second table.
        const plan = getAgentPlan(adapter, ROOT);
        const overrides = adapterRegistry.layersView(adapter);

        // 1. Runtime payload — always framework-owned, and the largest chunk.
        entries.push(dir(spec.runtimeRoot));

        // 2. Layer destinations. `layersView` returns overrides only; anything absent
        //    lands under a directory named after the layer itself. The plan comes from
        //    the framework's own installation manifest (the second argument is the
        //    framework root, NOT the host — a host has no config/agent-installation-v1.json).
        for (const layer of [...plan.projectLayers].sort()) {
            if (PROJECT_OWNED_LAYERS.has(layer)) continue;
            if (layer === 'runtime') continue; // already covered, and not a content dir
            entries.push(dir(path.posix.join(spec.adapterRoot, overrides[layer] || layer)));
        }

        // 3. The version stamp that doctor.js reads, and the ownership manifest beside
        //    it (fresh `installedAt` per run — committing it conflicts for everyone).
        entries.push(file(path.posix.join(spec.adapterRoot, STAMP_FILE)));
        entries.push(file(path.posix.join(spec.adapterRoot, OWNERSHIP_FILE)));

        // 4. Copilot also writes native artifacts outside the layer system. Only the
        //    `create-or-update` ones are framework-owned (see the file header).
        const contract = require('./agent-install-copilot');
        for (const artifact of contract.artifactsFor('project')) {
            if (artifact.write !== 'create-or-update') continue;
            entries.push(file(artifact.relativePath));
        }
        entries.push(file(path.posix.join(spec.adapterRoot, contract.STAMP_FILE)));
    } else {
        // The blanket rule: the framework owns this adapter's root outright, so the
        // root plus the transient state below is the whole contract. Two entries that
        // cannot drift when a layer is added (see the file header for the cost).
        entries.push(dir(spec.adapterRoot));
    }

    // Transient state, same for every adapter.
    entries.push(dir(RUNTIME_STATE_DIR));

    // Dedupe on the bare path, and always emit the canonical form.
    const seen = new Set();
    const out = [];
    for (const entry of entries) {
        const key = entry.pattern.replace(/\/$/, '');
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(entry.pattern);
    }
    return out;
}

function bare(pattern) {
    return String(pattern).trim().replace(/^\/+/, '').replace(/\/$/, '');
}

/**
 * Add the missing patterns to <projectRoot>/.gitignore.
 * Never rewrites, reorders or removes anything the project already has.
 * Returns what changed so the installer and the tests can both assert on it.
 */
function ensureGitignore(projectRoot, adapter) {
    const patterns = patternsFor(adapter);
    const file = path.join(projectRoot, '.gitignore');
    const existed = fs.existsSync(file);
    const before = existed ? fs.readFileSync(file, 'utf8') : '';

    // Consider every non-comment line the project already has, whether hand-written
    // or from a previous install, so we never duplicate a rule the user added.
    const present = new Set(
        before
            .split(/\r?\n/)
            .map(bare)
            .filter((line) => line !== '' && line.startsWith('#') === false),
    );
    const missing = patterns.filter((p) => present.has(bare(p)) === false);

    if (missing.length === 0) {
        return { created: existed === false, added: [], patterns, unchanged: true };
    }

    const lines = before.split(/\r?\n/);
    const beginAt = lines.findIndex((l) => l.trim() === BEGIN);
    const endAt = lines.findIndex((l) => l.trim() === END);

    if (beginAt !== -1 && endAt !== -1 && endAt > beginAt) {
        // Append inside the existing managed block, so the markers keep wrapping
        // everything this module owns.
        lines.splice(endAt, 0, ...missing);
    } else {
        // No block yet: normalise trailing blank lines, then append a fresh one.
        while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();
        lines.push('', BEGIN, ...missing, END);
    }

    fs.writeFileSync(file, lines.join('\n').replace(/\n+$/, '') + '\n', 'utf8');
    return { created: existed === false, added: missing, patterns, unchanged: false };
}

if (require.main === module) {
    const args = process.argv.slice(2).filter((a) => a.startsWith('--') === false);
    const asJson = process.argv.includes('--json');
    const [projectRoot, adapter] = args;
    if (projectRoot === undefined || adapter === undefined) {
        console.error('usage: gitignore-ensure.js <projectRoot> <adapter> [--json]');
        process.exit(2);
    }
    try {
        const result = ensureGitignore(path.resolve(projectRoot), adapter);
        if (asJson) {
            console.log(JSON.stringify(result, null, 2));
        } else if (result.unchanged) {
            console.log(`gitignore: already covers all ${result.patterns.length} managed path(s)`);
        } else {
            console.log(
                `gitignore: ${result.created ? 'created' : 'updated'} ` +
                    `(+${result.added.length} pattern(s))`,
            );
        }
        process.exit(0);
    } catch (err) {
        console.error(err.message);
        process.exit(err.code === 'GITIGNORE_ADAPTER_UNKNOWN' ? 2 : 1);
    }
}

module.exports = {
    patternsFor,
    ensureGitignore,
    STAMP_FILE,
    RUNTIME_STATE_DIR,
    PROJECT_OWNED_LAYERS,
    BEGIN,
    END,
};
