// scripts/test/version-resolver.test.js — Version Resolver (baseline →
// detection → resolution → version-aware routing → policy guardrail).
//
// Guarantees locked here:
//   1. declared + resolved 18  → React 18 rule family
//   2. React 19 existing in the baseline never overrides a React 18 project
//   3. a newer available major never triggers an upgrade
//   4. the resolved major wins over the declared range
//   5. declared 18 + resolved 19 → routing uses 19
//   6. unknown version → generic family, no guessed major
//   7. dependency change without authorisation → guardrail fails
//   8. dependency change with authorisation → guardrail passes
//   9. the resolver is agent-agnostic
//  10. a clean host install detects versions and routes correctly
//
// Plus: example versions may not silently become the framework baseline, and the
// legacy declared-based routing still works when no baseline is installed.
//
// Run: node --test scripts/test/version-resolver.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const node = process.execPath;
const resolver = require(path.join(SCRIPTS, 'version-resolver.js'));
const guardrail = require(path.join(SCRIPTS, 'dependency-guardrail.js'));
const router = require(path.join(SCRIPTS, 'route-task.js'));
const baseline = resolver.loadBaseline();

function tmpDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// A project fixture: manifest ranges plus an npm lockfile that resolves them.
function fixture({ dependencies = {}, resolved = {}, name = 'fixture' } = {}) {
    const dir = tmpDir('faif-vr-');
    fs.writeFileSync(
        path.join(dir, 'package.json'),
        JSON.stringify(
            { name: name, version: '1.0.0', private: true, dependencies: dependencies },
            null,
            2,
        ) + '\n',
        'utf8',
    );
    const packages = { '': { dependencies: dependencies } };
    for (const [pkg, version] of Object.entries(resolved))
        packages[`node_modules/${pkg}`] = { version: version };
    fs.writeFileSync(
        path.join(dir, 'package-lock.json'),
        JSON.stringify({ name: name, lockfileVersion: 3, packages: packages }, null, 2) + '\n',
        'utf8',
    );
    return dir;
}

const BOTH_REACT_FAMILIES = ['frontend/react-18', 'frontend/react-19'];

test('VR 1: declared and resolved React 18 route to the React 18 family', () => {
    const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
    const result = resolver.resolve(project);
    assert.equal(result.technologies.react.major, 18);
    assert.equal(result.technologies.react.majorSource, 'resolved');
    assert.equal(result.routing.react.ruleFamily, 'frontend/react-18');
    assert.equal(result.routing.react.status, 'version-routed');
    const includes = router.resolveVersionRulesFromBaseline(project, [...BOTH_REACT_FAMILIES]);
    assert.ok(includes.includes('frontend/react-18'));
    assert.equal(includes.includes('frontend/react-19'), false);
});

test('VR 2: React 19 existing in the baseline does not override a React 18 project', () => {
    assert.ok(
        baseline.technologies.react.supportedMajors.includes(19),
        'baseline must know React 19',
    );
    const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
    const result = resolver.resolve(project);
    assert.equal(result.routing.react.ruleFamily, 'frontend/react-18');
    const includes = router.resolveVersionRulesFromBaseline(project, [...BOTH_REACT_FAMILIES]);
    assert.deepEqual(
        includes.filter((r) => r.startsWith('frontend/react-')),
        ['frontend/react-18'],
    );
});

test('VR 3: a newer available major never triggers an upgrade', () => {
    const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
    // Nothing requested → the policy preserves what is installed.
    const preserved = guardrail.classify('react', 18, null);
    assert.equal(preserved.status, 'preserve');
    assert.deepEqual(preserved.requires, []);
    // And the resolver never proposes a version on its own.
    const result = resolver.resolve(project);
    assert.equal(result.technologies.react.declared, '^18.3.1');
    assert.equal(
        'recommended' in result.technologies.react,
        false,
        'the resolver must not recommend an upgrade',
    );
    const written = JSON.parse(fs.readFileSync(path.join(project, 'package.json'), 'utf8'));
    assert.equal(written.dependencies.react, '^18.3.1', 'resolution must not mutate the manifest');
});

test('VR 4: the resolved major wins over the declared range', () => {
    const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.2.0' } });
    const result = resolver.resolve(project);
    assert.equal(result.technologies.react.declared, '^18.3.1');
    assert.equal(result.technologies.react.resolved, '18.2.0');
    assert.equal(result.technologies.react.major, 18);
    assert.equal(result.technologies.react.majorSource, 'resolved');
    assert.equal(
        result.technologies.react.source,
        'npm',
        'resolved version must be attributed to the lockfile',
    );
});

test('VR 5: declared 18 with resolved 19 routes by the resolved major', () => {
    const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '19.2.8' } });
    const result = resolver.resolve(project);
    assert.equal(result.technologies.react.major, 19);
    assert.equal(result.technologies.react.majorSource, 'resolved');
    assert.equal(result.routing.react.ruleFamily, 'frontend/react-19');
    const includes = router.resolveVersionRulesFromBaseline(project, [...BOTH_REACT_FAMILIES]);
    assert.deepEqual(
        includes.filter((r) => r.startsWith('frontend/react-')),
        ['frontend/react-19'],
    );
    // declared-vs-resolved divergence must be visible, not smoothed over
    assert.ok(
        result.technologies.react.declared !== result.technologies.react.resolved,
        'the divergence must remain inspectable',
    );
});

test('VR 6: an unknown version routes to generic guidance without guessing a major', () => {
    const project = fixture({ name: 'no-deps' });
    const result = resolver.resolve(project);
    assert.equal(result.technologies.react.status, 'absent');
    assert.equal(result.technologies.react.major, null);
    assert.equal(result.technologies.react.majorSource, 'unknown');
    assert.equal(result.routing.react.status, 'unresolved');
    assert.equal(result.routing.react.ruleFamily, 'frontend/react');
    const includes = router.resolveVersionRulesFromBaseline(project, [...BOTH_REACT_FAMILIES]);
    assert.deepEqual(
        includes.filter((r) => r.startsWith('frontend/react-') || r === 'frontend/react'),
        ['frontend/react'],
        'only the generic family may survive an unknown version',
    );
});

test('VR 7: a dependency change without authorisation fails the guardrail', () => {
    const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
    guardrail.writeSnapshot(project, guardrail.readManifest(project));
    // The agent "helpfully" bumps the range.
    fs.writeFileSync(
        path.join(project, 'package.json'),
        JSON.stringify(
            {
                name: 'fixture',
                version: '1.0.0',
                private: true,
                dependencies: { react: '^19.0.0' },
            },
            null,
            2,
        ) + '\n',
        'utf8',
    );
    const result = guardrail.audit(project, { env: {} });
    assert.equal(result.status, 'UNAUTHORIZED');
    assert.equal(result.changes.length, 1);
    assert.equal(result.changes[0].package, 'react');
    assert.equal(result.changes[0].majorChange, true);
    assert.equal(result.unauthorized.length, 1);

    const cli = spawnSync(
        node,
        [path.join(SCRIPTS, 'dependency-guardrail.js'), project, '--json'],
        {
            encoding: 'utf8',
        },
    );
    assert.equal(cli.status, 1, 'the gate must fail on an unauthorised dependency change');
    assert.match(cli.stdout, /UNAUTHORIZED/);
});

test('VR 8: the same change with explicit authorisation passes the gate', () => {
    const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
    guardrail.writeSnapshot(project, guardrail.readManifest(project));
    fs.writeFileSync(
        path.join(project, 'package.json'),
        JSON.stringify(
            {
                name: 'fixture',
                version: '1.0.0',
                private: true,
                dependencies: { react: '^19.0.0' },
            },
            null,
            2,
        ) + '\n',
        'utf8',
    );
    const result = guardrail.audit(project, { allow: true, env: {} });
    assert.equal(result.status, 'ALLOWED');
    assert.equal(result.changes.length, 1);
    assert.deepEqual(result.unauthorized, []);
    const cli = spawnSync(
        node,
        [path.join(SCRIPTS, 'dependency-guardrail.js'), project, '--allow', '--json'],
        { encoding: 'utf8' },
    );
    assert.equal(cli.status, 0, cli.stdout + cli.stderr);
    // An explicit major upgrade is classified, never performed.
    const classification = guardrail.classify('react', 18, 19);
    assert.equal(classification.status, 'explicit-upgrade-required');
    assert.deepEqual(classification.requires, [
        'user-approval',
        'compatibility-check',
        're-detect-and-route',
    ]);
});

test('VR 9: the resolver is agent-agnostic', () => {
    // Scan the code, not the prose: the file documents its own agent-agnostic
    // contract in a comment, which must not be mistaken for a coupling.
    const source = fs
        .readFileSync(path.join(SCRIPTS, 'version-resolver.js'), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '');
    for (const adapter of ['cline', 'copilot', 'claude', 'cursor', 'gemini', 'codex']) {
        assert.equal(
            source.toLowerCase().includes(adapter),
            false,
            `resolver must not know about ${adapter}`,
        );
    }
    // Same project → same result, regardless of who asks.
    const project = fixture({ dependencies: { react: '^19.0.0' }, resolved: { react: '19.2.8' } });
    const first = resolver.resolve(project);
    const second = resolver.resolve(project);
    assert.deepEqual(first.technologies.react, second.technologies.react);
    assert.equal(first.routing.react.ruleFamily, 'frontend/react-19');
});

test('VR 10: a clean host install detects versions and routes correctly', () => {
    const tmp = tmpDir('faif-vr-host-');
    const host = path.join(tmp, 'host');
    fs.mkdirSync(host, { recursive: true });
    fs.writeFileSync(
        path.join(host, 'package.json'),
        JSON.stringify(
            {
                name: 'host-fixture',
                version: '0.1.0',
                private: true,
                dependencies: { react: '^18.3.1', next: '^15.0.0' },
            },
            null,
            2,
        ) + '\n',
        'utf8',
    );
    const packages = {
        '': { dependencies: { react: '^18.3.1', next: '^15.0.0' } },
        'node_modules/react': { version: '18.3.1' },
        'node_modules/next': { version: '15.1.0' },
    };
    fs.writeFileSync(
        path.join(host, 'package-lock.json'),
        JSON.stringify({ name: 'host-fixture', lockfileVersion: 3, packages: packages }, null, 2) +
            '\n',
        'utf8',
    );

    const env = { ...process.env, CLINE_HOME: path.join(tmp, 'cline-home') };
    delete env.FAIF_ROOT;
    delete env.FAIF_HOME;
    const install = spawnSync(
        node,
        [path.join(SCRIPTS, 'install-agent.js'), 'cline', `--cwd=${host}`],
        {
            cwd: ROOT,
            encoding: 'utf8',
            env: env,
        },
    );
    assert.equal(install.status, 0, install.stdout + install.stderr);
    // The host received the resolver and the baseline as part of the runtime payload.
    assert.equal(
        fs.existsSync(path.join(host, '.cline', 'runtime', 'scripts', 'version-resolver.js')),
        true,
    );
    assert.equal(
        fs.existsSync(path.join(host, '.cline', 'runtime', 'config', 'technology-baseline.json')),
        true,
    );

    // The installed copy resolves the host's own versions — no framework checkout involved.
    const installed = spawnSync(
        node,
        [path.join(host, '.cline', 'runtime', 'scripts', 'version-resolver.js'), host, '--json'],
        {
            cwd: host,
            encoding: 'utf8',
        },
    );
    assert.equal(installed.status, 0, installed.stdout + installed.stderr);
    const report = JSON.parse(installed.stdout);
    assert.equal(report.technologies.react.major, 18);
    assert.equal(report.routing.react.ruleFamily, 'frontend/react-18');
    assert.equal(report.packageManager, 'npm');
});

test('VR: example versions may not silently become the framework baseline', () => {
    const examples = JSON.parse(
        fs.readFileSync(path.join(ROOT, 'examples', 'package.json'), 'utf8'),
    );
    const declared = { ...(examples.dependencies || {}), ...(examples.devDependencies || {}) };
    const conflicts = (baseline.knownConflicts || []).flatMap((c) =>
        (c.blockedMajors || []).map((m) => `${c.technology}@${m}`),
    );
    for (const [pkg, range] of Object.entries(declared)) {
        const tech = Object.values(baseline.technologies).find((t) => t.package === pkg);
        if (!tech) continue;
        const major = require(path.join(SCRIPTS, 'dependency-intel.js')).major(range);
        if (tech.supportedMajors.includes(major)) continue;
        // Outside the supported majors it must be an explicitly recorded conflict,
        // so a fixture version can never read as an endorsed baseline.
        assert.ok(
            conflicts.includes(`${tech.package}@${major}`),
            `examples pin ${pkg}@${range} (major ${major}) which is neither supported nor declared in knownConflicts`,
        );
    }
    assert.equal(baseline.exampleFixture.role, 'fixture-only');
});

test('VR: hosts without a baseline keep the previous declared-based routing', () => {
    const project = fixture({ dependencies: { react: '^18.3.1' }, resolved: { react: '18.3.1' } });
    // No baseline discoverable → the resolver refuses to guess and the router
    // falls back to the legacy declared-based behaviour.
    const routed = resolver.routeIncludes(project, [...BOTH_REACT_FAMILIES], {
        path: path.join(project, 'does-not-exist.json'),
    });
    assert.equal(routed, null);
    const legacy = router.resolveVersionRules(project, [...BOTH_REACT_FAMILIES]);
    assert.deepEqual(
        legacy,
        ['frontend/react-18'],
        'declared-based routing must keep working unchanged',
    );
});
