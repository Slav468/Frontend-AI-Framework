// host-records.js — where a host keeps the records it owns, in ONE place.
//
// Before this module the host's own records were addressed by hand-written
// `path.join(root, 'config', …)` in four different files, and moving one had to
// be found by grep or it would silently fall back to defaults — a missing agent
// registry reads as "no agents configured", which is indistinguishable from a
// real misconfiguration. Every reader and writer resolves through here instead.
//
// These records live inside the agent's own directory (<project>/.cline/config,
// <project>/.cline/docs), so a project carries exactly two FAIF folders: the
// agent's and the runtime state. For the granular Copilot adapter they stay in
// version control (its derivation skips project-owned paths and records); for
// blanket-root adapters the root rule covers them — the accepted cost spelled
// out in gitignore-ensure's header.
// The installer never regenerates them: they are project state, written once and
// edited by the team.
const fs = require('fs');
const path = require('path');

// The adapter root is resolved per adapter, so the adapter is part of the key:
// the same record under `.cline/` and under `.claude/` is two different files.
const RECORDS = {
    'agent-registry': {
        dir: 'config',
        file: 'agent-registry-v1.json',
        description: 'which agents exist in this project',
    },
    'agent-selection': {
        dir: 'config',
        file: 'agent-selection-v1.json',
        description: 'how an agent is chosen among several',
    },
    'adr-index': { dir: 'docs', file: 'adr/README.md', description: 'the ADR index' },
    gaps: { dir: 'docs', file: 'gaps.md', description: 'the project gap log' },
};

function record(key) {
    const spec = RECORDS[key];
    if (!spec) {
        const error = new Error(`HOST_RECORD_UNKNOWN: ${key}`);
        error.code = 'HOST_RECORD_UNKNOWN';
        throw error;
    }
    return spec;
}

// Where a record lives once the agent that owns it is known: inside that
// agent's directory. `agentRoot` is the adapter directory (…/.cline).
function recordPath(agentRoot, key) {
    const spec = record(key);
    return path.join(path.resolve(agentRoot), spec.dir, spec.file);
}

/**
 * Where to READ a record, given only the project root. The owner agent is not
 * known to a reader (agent-registry, agent-selection), so the installed adapter
 * directories are searched in registry order and the first one carrying the file
 * wins. A project with two agents keeps a copy with each, and either is valid.
 * Falls back to <project>/<dir>, the location before the records moved inside
 * the agent directory, so an existing host keeps resolving.
 */
function findRecordPath(projectRoot, key) {
    const spec = record(key);
    const roots = require('./adapter-registry').adapterRootsView();
    for (const root of roots) {
        const candidate = path.join(path.resolve(projectRoot), root, spec.dir, spec.file);
        if (fs.existsSync(candidate)) return candidate;
    }
    return path.join(path.resolve(projectRoot), spec.dir, spec.file);
}

function exists(projectRoot, key) {
    return fs.existsSync(findRecordPath(projectRoot, key));
}

// Reads resolve the owning agent; only writes know it.
function readJson(projectRoot, key) {
    const file = findRecordPath(projectRoot, key);
    if (!fs.existsSync(file)) return null;
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
        // A record is project state the team edits by hand, so an unparseable one is
        // an expected input. It still has to fail: returning null here would read a
        // broken registry as "no agents configured", which is the confusion this
        // module exists to prevent. What the caller cannot afford is a bare
        // SyntaxError naming neither the file nor the record — readers like
        // agent-registry.load() carry no try/catch, so this is what they surface.
        const error = new Error(`HOST_RECORD_UNREADABLE: ${file} (${err.message})`);
        error.code = 'HOST_RECORD_UNREADABLE';
        throw error;
    }
}

// `agentRoot` is the adapter directory the record belongs to (…/.cline).
function writeJson(agentRoot, key, data) {
    const file = recordPath(agentRoot, key);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
    return file;
}

function existsDir(projectRoot, key) {
    const spec = record(key);
    return fs.existsSync(path.join(path.resolve(projectRoot), spec.dir));
}

module.exports = {
    RECORDS,
    record,
    recordPath,
    findRecordPath,
    exists,
    existsDir,
    readJson,
    writeJson,
};
