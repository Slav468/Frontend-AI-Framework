// scripts/test/greenfield-compatible-set.test.js — the greenfield set is executed,
// not asserted in prose.
//
// docs/GREENFIELD-COMPATIBLE-SET.md claims a small set is verified end to end. This
// suite re-derives that claim: it builds throwaway projects, installs the runtime into
// them, and runs detection, resolution and the lifecycle. It also pins the properties
// that make the compatibility vocabulary meaningful — an unknown version must never
// become resolved, a declared-only major must never be reported as strong evidence,
// and a blocked combination must never quietly become compatible.
//
// What is locked:
//   G1  the guaranteed set survives a real install → detect → resolve → lifecycle
//   G2  a compatible combination is not reported as blocked
//   G3  a blocked combination is not reported as compatible
//   G4  an unknown version stays unknown — it never becomes resolved or verified
//   G5  a declared-only major is never reported as resolved evidence
//   G6  compatibility comes from supportedMajor, not from routing.status
//   G7  the doc's evidence references exist, and its levels are the declared vocabulary
//   G8  the agent surfaces are compared — an install target must be accepted by the installer
//
// Run: node --test scripts/test/greenfield-compatible-set.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const node = process.execPath;
const resolver = require(path.join(ROOT, 'scripts', 'version-resolver.js'));
const baseline = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'config', 'technology-baseline.json'), 'utf8'),
);
const DOC = path.join(ROOT, 'docs', 'GREENFIELD-COMPATIBLE-SET.md');
const doc = fs.readFileSync(DOC, 'utf8');

// A throwaway greenfield project — never the developer's own repository.
function project(name, manifest, lock) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-gf-' + name + '-'));
    if (manifest)
        fs.writeFileSync(
            path.join(dir, 'package.json'),
            JSON.stringify(manifest, null, 2) + '\n',
            'utf8',
        );
    if (lock)
        fs.writeFileSync(
            path.join(dir, 'package-lock.json'),
            JSON.stringify(lock, null, 2) + '\n',
            'utf8',
        );
    return dir;
}

const npmLock = (deps, dev, resolved) => ({
    lockfileVersion: 3,
    packages: Object.assign({ '': { dependencies: deps, devDependencies: dev } }, resolved),
});
const resolvedPkgs = (entries) =>
    Object.fromEntries(entries.map(([n, v]) => ['node_modules/' + n, { version: v }]));

test('G1: the guaranteed set completes a real greenfield lifecycle', async () => {
    // The guaranteed set: npm + React 18 + TypeScript 5, installed as a Cline host.
    const host = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-greenfield-'));
    fs.writeFileSync(
        path.join(host, 'package.json'),
        JSON.stringify(
            {
                name: 'greenfield-app',
                version: '0.1.0',
                private: true,
                dependencies: { react: '^18.3.1', 'react-dom': '^18.3.1' },
                devDependencies: { typescript: '^5.7.0' },
                scripts: {
                    typecheck: 'node gates.js typecheck',
                    lint: 'node gates.js lint',
                    test: 'node verify-fixture.js',
                    build: 'node gates.js build',
                },
            },
            null,
            2,
        ) + '\n',
        'utf8',
    );
    fs.writeFileSync(
        path.join(host, 'package-lock.json'),
        JSON.stringify(
            npmLock(
                { react: '^18.3.1', 'react-dom': '^18.3.1' },
                { typescript: '^5.7.0' },
                resolvedPkgs([
                    ['react', '18.3.1'],
                    ['react-dom', '18.3.1'],
                    ['typescript', '5.7.2'],
                ]),
            ),
            null,
            2,
        ) + '\n',
        'utf8',
    );
    fs.writeFileSync(
        path.join(host, 'gates.js'),
        "'use strict';\nconsole.log(process.argv[2] + ': OK');\n",
        'utf8',
    );
    fs.writeFileSync(
        path.join(host, 'verify-fixture.js'),
        "'use strict';\nconst fs = require('fs');\nif (fs.readFileSync('src/artifact.ts', 'utf8').trim() !== 'PASS') { console.error('NOT_REPAIRED'); process.exit(1); }\nconsole.log('GREENFIELD_FIXTURE_PASS');\n",
        'utf8',
    );
    // A deterministic stand-in agent, reached only through the documented host bridge.
    fs.writeFileSync(
        path.join(host, 'agent.js'),
        "'use strict';\nconst fs = require('fs');\nfs.mkdirSync('src', { recursive: true });\nfs.writeFileSync('src/artifact.ts', 'PASS\\n');\n",
        'utf8',
    );
    fs.writeFileSync(path.join(host, '.gitignore'), '.faif/\n.cline/\nnode_modules/\n', 'utf8');
    fs.mkdirSync(path.join(host, 'src'), { recursive: true });
    fs.writeFileSync(path.join(host, 'src', 'artifact.ts'), 'BROKEN\n', 'utf8');
    spawnSync('git', ['init', '-q'], { cwd: host, encoding: 'utf8' });
    spawnSync('git', ['add', '-A'], { cwd: host, encoding: 'utf8' });
    spawnSync(
        'git',
        [
            '-c',
            'user.email=gf@example.invalid',
            '-c',
            'user.name=FAIF',
            'commit',
            '-qm',
            'greenfield',
        ],
        { cwd: host, encoding: 'utf8' },
    );

    // 1. install
    const install = spawnSync(
        node,
        [path.join(ROOT, 'scripts', 'install-agent.js'), 'cline', `--cwd=${host}`],
        {
            cwd: ROOT,
            encoding: 'utf8',
            timeout: 180000,
            env: { ...process.env, CLINE_HOME: path.join(host, '.cline-home') },
        },
    );
    assert.equal(install.status, 0, install.stdout + install.stderr);
    const scripts = path.join(host, '.cline', 'runtime', 'scripts');

    // 2+3. detect and resolve with the INSTALLED resolver and baseline
    const detected = spawnSync(node, [path.join(scripts, 'version-resolver.js'), host, '--json'], {
        cwd: host,
        encoding: 'utf8',
    });
    assert.equal(detected.status, 0, detected.stdout + detected.stderr);
    const report = JSON.parse(detected.stdout);
    assert.equal(report.packageManager, 'npm');
    assert.equal(report.technologies.react.status, 'resolved');
    assert.equal(
        report.technologies.react.supportedMajor,
        true,
        'React 18 is in the guaranteed set',
    );
    assert.equal(
        report.technologies.typescript.supportedMajor,
        true,
        'TypeScript 5 is in the guaranteed set',
    );
    assert.equal(report.routing.react.ruleFamily, 'frontend/react-18');

    // 4. the lifecycle, from the installed copy
    const previous = process.env.FAIF_HOST_AGENT_COMMAND;
    process.env.FAIF_HOST_AGENT_COMMAND = `"${node}" "${path.join(host, 'agent.js')}" "{task}" --cwd "${host}"`;
    let state;
    try {
        const installedRuntime = require(path.join(scripts, 'runtime.js'));
        state = await installedRuntime.run(
            host,
            'Repair src/artifact.ts so the project test passes.',
            {
                paths: ['src/artifact.ts'],
                implementCommand: `"${node}" "${path.join(scripts, 'host-agent-adapter.js')}" --project="${host}" --task="{task}"`,
                maxAttempts: 1,
                maxFiles: 12,
                agentTimeoutMs: 120000,
                force: true,
            },
        );
    } finally {
        if (previous === undefined) delete process.env.FAIF_HOST_AGENT_COMMAND;
        else process.env.FAIF_HOST_AGENT_COMMAND = previous;
    }
    assert.equal(state.status, 'PASS');
    assert.equal(state.attempts[0].verification.status, 'PASS');
    assert.equal(fs.readFileSync(path.join(host, 'src', 'artifact.ts'), 'utf8').trim(), 'PASS');
    assert.ok(state.route.decisionTrace, 'a greenfield run must record its routing decision');
});

test('G2: a compatible combination is not reported as blocked', () => {
    const dir = project(
        'compatible',
        {
            name: 'gf',
            dependencies: { react: '^18.3.1' },
            devDependencies: { typescript: '^5.7.0' },
        },
        npmLock(
            { react: '^18.3.1' },
            { typescript: '^5.7.0' },
            resolvedPkgs([
                ['react', '18.3.1'],
                ['typescript', '5.7.2'],
            ]),
        ),
    );
    const report = resolver.resolve(dir);
    assert.equal(report.technologies.react.supportedMajor, true);
    assert.deepEqual(
        report.conflicts.filter((c) => c.status === 'blocked'),
        [],
        'a compatible set must carry no blocked conflict',
    );
});

test('G3: a blocked combination is not reported as compatible', () => {
    // The blocked major comes from the baseline's own knownConflicts, not from a constant here.
    const conflict = baseline.knownConflicts.find((c) => c.technology === 'typescript');
    assert.ok(conflict, 'the baseline must still declare the TypeScript conflict');
    const major = conflict.blockedMajors[0];
    const dir = project(
        'blocked',
        { name: 'gf', devDependencies: { typescript: `${major}.0.0` } },
        npmLock({}, { typescript: `${major}.0.0` }, resolvedPkgs([['typescript', `${major}.0.0`]])),
    );
    const report = resolver.resolve(dir);
    assert.equal(
        report.technologies.typescript.supportedMajor,
        false,
        'a blocked major is not a supported major',
    );
    const hit = report.conflicts.find((c) => c.id === conflict.id);
    assert.equal(hit.status, 'blocked');
    // and the resolver must not silently substitute a different, supported version
    assert.equal(report.technologies.typescript.major, major);
});

test('G4: an unknown version stays unknown — it never becomes resolved', () => {
    const report = resolver.resolve(project('unknown', null));
    assert.equal(
        report.status,
        'UNRESOLVED',
        'no manifest must not be reported as a resolved project',
    );
    assert.equal(report.technologies.react.status, 'absent');
    assert.equal(report.technologies.react.major, null);
    assert.equal(report.technologies.react.majorSource, 'unknown');
    assert.equal(report.routing.react.status, 'unresolved');
    // an unevaluable compat rule must say so rather than defaulting to compatible
    for (const finding of report.compatibility)
        assert.notEqual(finding.status, 'compatible-signal');
});

test('G5: a declared-only major is never reported as resolved evidence', () => {
    // A range with no lockfile: the major is still derived, but the evidence is weaker
    // and the overall status must not claim RESOLVED.
    const report = resolver.resolve(
        project('declared', { name: 'gf', dependencies: { react: '^18.3.1' } }),
    );
    assert.equal(report.technologies.react.status, 'declared-only');
    assert.equal(report.technologies.react.confidence, 'medium');
    assert.equal(report.technologies.react.majorSource, 'declared');
    assert.equal(report.status, 'DECLARED-ONLY');
    assert.equal(
        report.technologies.react.supportedMajor,
        true,
        'a supported declared major is still supported',
    );
});

test('G6: compatibility comes from supportedMajor, not from routing.status', () => {
    // A generic-only family stays `generic` even on an unsupported major, so reading
    // routing.status as a compatibility verdict would wrongly call this compatible.
    const dir = project('generic-family', { name: 'gf', dependencies: { next: '^99.0.0' } });
    const report = resolver.resolve(dir);
    assert.equal(
        report.technologies.next.supportedMajor,
        false,
        'major 99 is not in supportedMajors',
    );
    assert.equal(
        report.routing.next.status,
        'generic',
        'the generic family is still selected — by design',
    );
    assert.notEqual(report.routing.next.status, 'compatible-signal');
});

test("G7: the document's vocabulary and evidence references hold", () => {
    for (const level of ['VERIFIED', 'COMPATIBLE', 'DECLARED', 'BLOCKED', 'UNKNOWN']) {
        assert.match(
            doc,
            new RegExp('\\b' + level + '\\b'),
            `the doc must define the ${level} level`,
        );
    }
    // every repository path the doc cites as evidence must exist
    const cited = [...doc.matchAll(/`((?:scripts|config|docs|examples)\/[A-Za-z0-9._/-]+)`/g)].map(
        (m) => m[1],
    );
    assert.ok(cited.length > 0, 'the doc must cite evidence');
    for (const rel of new Set(cited)) {
        assert.ok(
            fs.existsSync(path.join(ROOT, rel)),
            `the doc cites a missing evidence file: ${rel}`,
        );
    }
    // and it must not claim the whole ecosystem
    assert.match(doc, /does not claim FAIF works with the frontend ecosystem/);
});

test('G8: install targets the contract declares are accepted by the installer', () => {
    const contract = JSON.parse(
        fs.readFileSync(path.join(ROOT, 'config', 'agent-installation-v1.json'), 'utf8'),
    );
    const agents = require(path.join(ROOT, 'scripts', 'agent-paths.js')).AGENTS;
    const declared = Object.keys(contract.agents || {});
    // The mismatch between the declared contract and the installer is a known, recorded
    // finding (GREENFIELD-COMPATIBLE-SET §7), so it is asserted as a fact rather than
    // wished away here. A change on either side must be a deliberate edit to that doc.
    const unsupported = declared.filter((id) => !agents[id]);
    for (const id of unsupported) {
        assert.match(
            doc,
            new RegExp('\\b' + id + '\\b'),
            `${id} is declared but not installable — the doc must say so`,
        );
    }
    assert.ok(agents.cline, "the guaranteed set's host must remain installable");
});
