// scripts/test/context-isolation.test.js — A2 (host context isolation),
// A3 (project-local docs scaffold) and A4 (canonical context templates).
//
// Guarantees locked here:
//   - a host's context is seeded from templates/context/, never from the
//     framework repository's own context or another project's facts;
//   - two sibling hosts cannot see each other's context, and reinstall never
//     overwrites project-owned context;
//   - the docs scaffold is project-local, additive, idempotent and free of
//     absolute host paths;
//   - the six canonical templates exist, carry no absolute/host-specific paths,
//     no technology versions and no invented facts, and their framework
//     references resolve.
//
// Run: node --test scripts/test/context-isolation.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const node = process.execPath;
const INSTALL = path.join(SCRIPTS, 'install-agent.js');
const DETECT = path.join(SCRIPTS, 'detect-context.js');

const CANONICAL_TEMPLATES = [
    'architecture.md',
    'decisions.md',
    'lessons.md',
    'project-health.md',
    'stack.md',
    'task-state.md',
];

const FRAMEWORK_OWNED_CONTEXT = ['decisions.md', 'project-health.md', 'lessons.md'];

const ABSOLUTE_PATH = /[A-Za-z]:[\\/]|\/(Users|home)\//;
const HOST_SPECIFIC = /my-youtube-clone|\bMyProject\b|Frontend-AI-Framework|faif-demo/i;
const TECH_VERSION =
    /Next\.js\s?\d|React\s?\d|TypeScript\s?\d|Vitest\s?\d|Vite\s?\d|Sass\s?\d|ESLint\s?\d|Node\s?\d{2}/;
// Markers that identify the framework repository's own context content.
const FRAMEWORK_MARKERS = [
    /This repo actually is/i,
    /Example entries \(project bootstrap\)/i,
    /frontend-ai-framework/i,
    /illustrative — replace with real entries/i,
];

function tmpDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeHost(dir, extraDeps) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
        path.join(dir, 'package.json'),
        JSON.stringify(
            {
                name:
                    'host-' +
                    path
                        .basename(dir)
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-'),
                version: '0.1.0',
                private: true,
                dependencies: extraDeps || {},
            },
            null,
            2,
        ) + '\n',
        'utf8',
    );
    return dir;
}

function installHost(dir, homeRoot) {
    const env = { ...process.env };
    delete env.FAIF_ROOT;
    delete env.FAIF_HOME;
    delete env.FAIF_FEEDBACK_DIR;
    env.CLINE_HOME = path.join(homeRoot, '.cline');
    env.CLAUDE_HOME = path.join(homeRoot, '.claude');
    env.CURSOR_HOME = path.join(homeRoot, '.cursor');
    env.CODEX_HOME = path.join(homeRoot, '.agents', 'codex');
    env.GEMINI_HOME = path.join(homeRoot, '.gemini');
    const r = spawnSync(node, [INSTALL, 'cline', `--cwd=${dir}`], {
        cwd: ROOT,
        encoding: 'utf8',
        env,
    });
    return r;
}

function contextDir(host) {
    return path.join(host, '.cline', 'context');
}

function read(file) {
    return fs.readFileSync(file, 'utf8');
}

// ── A2: host context isolation ─────────────────────────────────────────────

test('A2 fresh host context is seeded from canonical templates, not framework facts', () => {
    const tmp = tmpDir('faif-ctx-');
    const host = writeHost(path.join(tmp, 'host-a'));
    const r = installHost(host, path.join(tmp, 'home'));
    assert.equal(r.status, 0, r.stdout + r.stderr);

    const seeded = contextDir(host);
    for (const name of CANONICAL_TEMPLATES) {
        assert.equal(
            read(path.join(seeded, name)),
            read(path.join(ROOT, 'templates', 'context', name)),
            `${name} must be byte-identical to the canonical template`,
        );
    }
    // Neutral stubs are still seeded, and no framework-owned fact file survives.
    assert.equal(fs.existsSync(path.join(seeded, 'api.md')), true);
    for (const name of FRAMEWORK_OWNED_CONTEXT) {
        const text = read(path.join(seeded, name));
        for (const marker of FRAMEWORK_MARKERS) {
            assert.equal(
                marker.test(text),
                false,
                `${name} must not contain framework marker ${marker}`,
            );
        }
    }
});

test("A2 the framework's own context is never used as a host context", () => {
    const tmp = tmpDir('faif-ctx-');
    const host = writeHost(path.join(tmp, 'host-a'));
    assert.equal(installHost(host, path.join(tmp, 'home')).status, 0);
    // The framework repository keeps its own analysis; the host must not inherit it.
    const frameworkHealth = read(path.join(ROOT, 'context', 'project-health.md'));
    assert.match(frameworkHealth, /This repo actually is/i);
    const hostHealth = read(path.join(contextDir(host), 'project-health.md'));
    assert.doesNotMatch(hostHealth, /This repo actually is/i);
    assert.notEqual(hostHealth, frameworkHealth);
});

test('A2 two sibling hosts stay isolated from each other', () => {
    const tmp = tmpDir('faif-ctx-');
    const home = path.join(tmp, 'home');
    const hostA = writeHost(path.join(tmp, 'host-a'), { react: '^19.2.0' });
    const hostB = writeHost(path.join(tmp, 'host-b'), { vite: '^8.0.0' });
    assert.equal(installHost(hostA, home).status, 0);
    assert.equal(installHost(hostB, home).status, 0);

    const marker = 'HOST_A_ONLY_MARKER';
    fs.writeFileSync(path.join(contextDir(hostA), 'decisions.md'), marker, 'utf8');
    assert.equal(read(path.join(contextDir(hostB), 'decisions.md')).includes(marker), false);
    assert.equal(fs.existsSync(path.join(contextDir(hostB), 'HOST_A_ONLY_MARKER')), false);

    // Running detection in host A touches host A only — neither host B nor the
    // framework repository context is read or written.
    const frameworkStackBefore = read(path.join(ROOT, 'context', 'stack.md'));
    const hostBStackBefore = read(path.join(contextDir(hostB), 'stack.md'));
    const detected = spawnSync(node, [DETECT, hostA], {
        cwd: hostA,
        encoding: 'utf8',
        env: { ...process.env },
    });
    assert.notEqual(detected.status, 1, 'detect-context must find the host project');
    assert.match(read(path.join(contextDir(hostA), 'stack.md')), /React/i);
    assert.equal(
        read(path.join(contextDir(hostB), 'stack.md')),
        hostBStackBefore,
        'host B context must be untouched',
    );
    assert.equal(
        read(path.join(ROOT, 'context', 'stack.md')),
        frameworkStackBefore,
        'framework context must be untouched',
    );
});

test('A2 reinstall keeps an existing project context intact', () => {
    const tmp = tmpDir('faif-ctx-');
    const host = writeHost(path.join(tmp, 'host-a'));
    const home = path.join(tmp, 'home');
    assert.equal(installHost(host, home).status, 0);

    const marker = 'PROJECT_OWNED_DECISION\n';
    const decisions = path.join(contextDir(host), 'decisions.md');
    fs.writeFileSync(decisions, marker, 'utf8');
    const stackBefore = read(path.join(contextDir(host), 'stack.md'));

    const second = installHost(host, home);
    assert.equal(second.status, 0, second.stdout + second.stderr);
    assert.equal(read(decisions), marker, 'reinstall must not overwrite project-owned context');
    assert.equal(read(path.join(contextDir(host), 'stack.md')), stackBefore);
    assert.match(second.stdout, /context: kept existing project context/);
});

// ── A3: project-local docs scaffold ────────────────────────────────────────

test('A3 a fresh host gets a minimal, project-local docs scaffold', () => {
    const tmp = tmpDir('faif-docs-');
    const host = writeHost(path.join(tmp, 'host-a'));
    assert.equal(installHost(host, path.join(tmp, 'home')).status, 0);

    // The docs scaffold lives at <project>/docs/, which is where the
    // "exactly one documentation location" rule now points.
    const adrReadme = path.join(host, '.cline', 'docs', 'adr', 'README.md');
    const gaps = path.join(host, '.cline', 'docs', 'gaps.md');
    assert.equal(fs.existsSync(adrReadme), true);
    assert.equal(fs.existsSync(gaps), true);
    assert.equal(read(adrReadme), read(path.join(ROOT, 'templates', 'project', 'adr-readme.md')));
    assert.equal(read(gaps), read(path.join(ROOT, 'templates', 'project', 'gaps.md')));

    // Exactly one documentation location: inside the agent directory, never in the
    // project root and never in runtime state.
    assert.equal(fs.existsSync(path.join(host, '.faif', 'docs')), false);
    assert.equal(fs.existsSync(path.join(host, 'docs')), false);
    // The framework's own docs are not copied wholesale into a host.
    assert.equal(
        fs.existsSync(path.join(host, '.cline', 'docs', 'AGENT-INSTALLATION-CONTRACT.md')),
        false,
    );
});

test('A3 the scaffold carries no absolute or host-specific paths', () => {
    const tmp = tmpDir('faif-docs-');
    const host = writeHost(path.join(tmp, 'host-a'));
    assert.equal(installHost(host, path.join(tmp, 'home')).status, 0);
    for (const rel of [
        path.join('.cline', 'docs', 'adr', 'README.md'),
        path.join('.cline', 'docs', 'gaps.md'),
    ]) {
        const text = read(path.join(host, rel));
        assert.equal(ABSOLUTE_PATH.test(text), false, `${rel} must not contain an absolute path`);
        assert.equal(
            HOST_SPECIFIC.test(text),
            false,
            `${rel} must not contain a host-specific reference`,
        );
    }
});

test('A3 reinstall preserves existing documentation and is idempotent', () => {
    const tmp = tmpDir('faif-docs-');
    const host = writeHost(path.join(tmp, 'host-a'));
    const home = path.join(tmp, 'home');
    assert.equal(installHost(host, home).status, 0);

    const marker = '# Our own gap log\n\nkept by the team\n';
    fs.writeFileSync(path.join(host, '.cline', 'docs', 'gaps.md'), marker, 'utf8');
    const adrBefore = read(path.join(host, '.cline', 'docs', 'adr', 'README.md'));

    const second = installHost(host, home);
    assert.equal(second.status, 0, second.stdout + second.stderr);
    assert.equal(
        read(path.join(host, '.cline', 'docs', 'gaps.md')),
        marker,
        'existing documentation must never be overwritten',
    );
    assert.equal(read(path.join(host, '.cline', 'docs', 'adr', 'README.md')), adrBefore);
    assert.match(second.stdout, /docs: kept existing/);
});

test('A3 a pre-migration docs/ layout is adopted, not replaced', () => {
    const tmp = tmpDir('faif-docs-legacy-');
    const host = writeHost(path.join(tmp, 'host-a'));
    // A host as it looked before the `.agent/` move: documentation at <project>/docs.
    fs.mkdirSync(path.join(host, '.cline', 'docs', 'adr'), { recursive: true });
    const gapsMarker = '# Our gaps\n\nkept by the team\n';
    const adrMarker = '# ADRs\n\n| 001 | our own decision | accepted |\n';
    fs.writeFileSync(path.join(host, '.cline', 'docs', 'gaps.md'), gapsMarker, 'utf8');
    fs.writeFileSync(path.join(host, '.cline', 'docs', 'adr', 'README.md'), adrMarker, 'utf8');

    const r = installHost(host, path.join(tmp, 'home'));
    assert.equal(r.status, 0, r.stdout + r.stderr);
    // Carried into the canonical location...
    assert.equal(read(path.join(host, '.cline', 'docs', 'gaps.md')), gapsMarker);
    assert.equal(read(path.join(host, '.cline', 'docs', 'adr', 'README.md')), adrMarker);
    // ...and the originals are left alone rather than deleted.
    assert.equal(read(path.join(host, '.cline', 'docs', 'gaps.md')), gapsMarker);
    assert.equal(read(path.join(host, '.cline', 'docs', 'adr', 'README.md')), adrMarker);
});

// ── A4: canonical context templates ────────────────────────────────────────

test('A4 all six canonical templates exist with canonical filenames', () => {
    const dir = path.join(ROOT, 'templates', 'context');
    const present = fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.md'))
        .sort();
    assert.deepEqual(present, CANONICAL_TEMPLATES);
});

test('A4 templates carry no absolute paths, host references or technology versions', () => {
    for (const name of CANONICAL_TEMPLATES) {
        const text = read(path.join(ROOT, 'templates', 'context', name));
        assert.equal(ABSOLUTE_PATH.test(text), false, `${name} must not contain an absolute path`);
        assert.equal(
            HOST_SPECIFIC.test(text),
            false,
            `${name} must not reference a specific host or checkout`,
        );
        assert.equal(
            TECH_VERSION.test(text),
            false,
            `${name} must not hardcode a technology version`,
        );
        assert.equal(text.includes('\uFFFD'), false, `${name} must be valid UTF-8`);
    }
});

test('A4 templates distinguish confirmed facts from unknowns', () => {
    for (const name of CANONICAL_TEMPLATES) {
        const text = read(path.join(ROOT, 'templates', 'context', name));
        assert.match(text, /## Confirmed facts/, `${name} must have a Confirmed facts section`);
        assert.match(
            text,
            /## Unknowns|## Constraints/,
            `${name} must state constraints or unknowns`,
        );
        assert.match(
            text,
            /needs human|not verified|unverified|Unknowns/i,
            `${name} must allow unknown values`,
        );
        assert.match(text, /> Sourcing:/, `${name} must carry the sourcing footer`);
    }
});

test('A4 framework references used by the templates resolve', () => {
    for (const ref of [
        'policies/behavior/task-checkpoint.md',
        'policies/context/context-truthfulness.md',
        'policies/dependencies/version-policy.md',
        'policies/production/production-policy.md',
        'rules/general/tech-versions.md',
    ]) {
        assert.equal(fs.existsSync(path.join(ROOT, ref)), true, `missing referenced file: ${ref}`);
    }
    // Every framework-owned context file that is never seeded has a canonical
    // replacement, so no host loses a context file without gaining a neutral one.
    for (const name of FRAMEWORK_OWNED_CONTEXT) {
        assert.equal(
            fs.existsSync(path.join(ROOT, 'templates', 'context', name)),
            true,
            `${name} must have a canonical template`,
        );
    }
});

test('A4 the installation payload ships the canonical templates to the host', () => {
    const tmp = tmpDir('faif-ctx-');
    const host = writeHost(path.join(tmp, 'host-a'));
    assert.equal(installHost(host, path.join(tmp, 'home')).status, 0);
    for (const name of CANONICAL_TEMPLATES) {
        const shipped = path.join(contextDir(host), name);
        assert.equal(
            fs.existsSync(shipped),
            true,
            `${name} must be installed into the host context`,
        );
        assert.equal(read(shipped), read(path.join(ROOT, 'templates', 'context', name)));
    }
});
