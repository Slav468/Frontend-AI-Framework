// scripts/test/dependency-guardrail.test.js — the dependency guardrail really runs,
// and it is not a runtime dependency.
//
// The guardrail is a *dependency version policy gate*: it compares the versions
// declared in package.json against a recorded baseline and fails when a version
// changed without authorisation. It is operator/validation tooling, so this suite
// locks two separate things:
//
//   1. it is genuinely executed on the validation path (not a dead script), and
//      it passes on a valid project and fails on an unauthorised one;
//   2. it is absent from every shipped runtime profile — core, full and lite.
//
// What is locked:
//   DG1  a canonical command exists, and the validation path runs the guardrail
//   DG2  valid dependency graph → exit 0
//   DG3  unauthorised version change → non-zero exit, violation reported
//   DG4  the violation names the package and both versions (source → target)
//   DG5  an authorised change passes — a legitimate change is not a violation
//   DG6  the guardrail ships to no runtime profile (core / full / lite)
//   DG7  the command `validate` actually runs is the guardrail, and it gates
//   DG8  the policy classification matrix
//   DG9  a project with no manifest is not guarded, and does not crash the gate
//
// Run: node --test scripts/test/dependency-guardrail.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const GUARDRAIL = path.join(ROOT, 'scripts', 'dependency-guardrail.js');
const node = process.execPath;
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const guardrail = require(GUARDRAIL);
const payload = require(path.join(ROOT, 'scripts', 'runtime-payload.js'));
const plan = payload.plan(ROOT);

// A throwaway project. Never the developer's own repository.
function project(manifest, baseline, options = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-guardrail-'));
    if (manifest) {
        fs.writeFileSync(
            path.join(dir, 'package.json'),
            JSON.stringify(manifest, null, 2) + '\n',
            'utf8',
        );
    }
    if (baseline) {
        const file = path.join(dir, '.faif', 'dependency-baseline.json');
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(
            file,
            JSON.stringify(
                {
                    schemaVersion: 1,
                    recordedAt: '2024-01-01T00:00:00.000Z',
                    dependencies: baseline,
                },
                null,
                2,
            ) + '\n',
            'utf8',
        );
    }
    if (options.gitBaseline) {
        // The repository's own mode: no snapshot, baseline taken from git HEAD.
        spawnSync('git', ['init', '-q'], { cwd: dir, encoding: 'utf8' });
        spawnSync('git', ['add', '-A'], { cwd: dir, encoding: 'utf8' });
        spawnSync(
            'git',
            [
                '-c',
                'user.email=faif@example.invalid',
                '-c',
                'user.name=FAIF',
                'commit',
                '-qm',
                'fixture',
            ],
            { cwd: dir, encoding: 'utf8' },
        );
    }
    return dir;
}

const runGuard = (dir, extra = [], env = {}) => {
    const r = spawnSync(node, [GUARDRAIL, dir, '--json', ...extra], {
        encoding: 'utf8',
        timeout: 60000,
        env: { ...process.env, ...env },
    });
    return {
        status: r.status,
        stdout: r.stdout || '',
        stderr: r.stderr || '',
        report: JSON.parse(r.stdout || '{}'),
    };
};

const VALID = {
    name: 'fixture',
    version: '1.0.0',
    dependencies: { react: '18.2.0', 'react-dom': '18.2.0' },
};
const bumped = () => ({ ...VALID, dependencies: { ...VALID.dependencies, react: '19.0.0' } });

test('DG1: a canonical guardrail command exists and the validation path runs it', () => {
    assert.ok(fs.existsSync(GUARDRAIL), 'the guardrail script must exist');
    assert.equal(pkg.scripts['verify:dependencies'], 'node scripts/dependency-guardrail.js');
    // Not just reachable by hand: the canonical validation command must run it, so
    // both `npm run validate` locally and the CI step that calls it execute the gate.
    assert.match(
        pkg.scripts.validate,
        /scripts\/dependency-guardrail\.js/,
        'npm run validate must run the dependency guardrail',
    );
    // It is a CLI with a programmatic surface, not a side-effecting script.
    for (const fn of ['classify', 'audit', 'diffManifests', 'readManifest', 'writeSnapshot']) {
        assert.equal(typeof guardrail[fn], 'function', `guardrail must export ${fn}`);
    }
});

test('DG2: a valid dependency graph passes', () => {
    const dir = project(VALID, VALID.dependencies);
    const r = runGuard(dir);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(r.report.status, 'CLEAN');
    assert.deepEqual(r.report.changes, []);
    // the snapshot, not git, is the baseline here — an explicit, reproducible source
    assert.match(r.report.baselineSource, /dependency-baseline\.json/);
});

test('DG3: an unauthorised version change fails the gate', () => {
    const r = runGuard(project(bumped(), VALID.dependencies));
    assert.equal(r.status, 1, 'an unauthorised major bump must fail');
    assert.equal(r.report.status, 'UNAUTHORIZED');
    assert.equal(r.report.unauthorized.length, 1);
    // a minor bump without authorisation is still a change needing one
    const minor = runGuard(
        project(
            { ...VALID, dependencies: { ...VALID.dependencies, react: '18.3.0' } },
            VALID.dependencies,
        ),
    );
    assert.equal(minor.status, 1, 'an unauthorised in-major bump must also fail');
    assert.equal(minor.report.status, 'UNAUTHORIZED');
});

test('DG4: the violation names the package and both versions', () => {
    const change = runGuard(project(bumped(), VALID.dependencies)).report.changes[0];
    assert.equal(change.package, 'react');
    assert.equal(change.from, '18.2.0');
    assert.equal(change.to, '19.0.0');
    assert.equal(change.kind, 'changed');
    assert.equal(change.majorChange, true);
});

test('DG5: an authorised change passes — a legitimate change is not a violation', () => {
    // via the environment
    const viaEnv = runGuard(project(bumped(), VALID.dependencies), [], {
        FAIF_ALLOW_DEPENDENCY_CHANGE: '1',
    });
    assert.equal(viaEnv.status, 0, viaEnv.stdout + viaEnv.stderr);
    assert.equal(viaEnv.report.status, 'ALLOWED');
    assert.equal(viaEnv.report.authorization.via, 'FAIF_ALLOW_DEPENDENCY_CHANGE=1');
    // via the explicit flag
    const viaFlag = runGuard(project(bumped(), VALID.dependencies), ['--allow']);
    assert.equal(viaFlag.status, 0);
    assert.equal(viaFlag.report.status, 'ALLOWED');
    // a plain addition is guarded the same way, and authorisable the same way
    const added = { ...VALID, dependencies: { ...VALID.dependencies, zod: '3.23.8' } };
    assert.equal(
        runGuard(project(added, VALID.dependencies)).status,
        1,
        'an unapproved new dependency is a violation',
    );
    assert.equal(runGuard(project(added, VALID.dependencies), ['--allow']).status, 0);
});

test('DG6: the guardrail ships to no runtime profile', () => {
    // The same invariant is also asserted from the host side by host-layer T8c and
    // lite-host L4/L5; this is the guardrail's own statement of where it lives.
    for (const [label, scripts] of [
        ['core', plan.core.scripts],
        ['full', plan.scripts],
        ['lite', plan.core.scripts],
    ]) {
        assert.equal(
            scripts.includes('dependency-guardrail.js'),
            false,
            `the guardrail must not ship to a ${label} host`,
        );
    }
    assert.equal(
        plan.optional.scripts.includes('dependency-guardrail.js'),
        false,
        'it is operator tooling, not an optional host capability',
    );
    // and the core still resolves without it
    assert.deepEqual(plan.core.missingScripts, []);
    assert.equal(fs.existsSync(GUARDRAIL), true, 'it must remain in the repository');
});

test('DG7: the command validate runs is the guardrail, and it really gates', () => {
    // Extract the guardrail step exactly as the validation pipeline invokes it, so
    // this asserts the shipped command rather than a hand-written equivalent.
    const step = pkg.scripts.validate
        .split('&&')
        .map((s) => s.trim())
        .filter((s) => s.includes('dependency-guardrail.js'));
    assert.equal(step.length, 1, 'validate must run the guardrail exactly once');
    const args = step[0].split(/\s+/).slice(1);
    // positive: the real repository, unchanged dependencies
    const repo = spawnSync(node, args, { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
    assert.equal(repo.status, 0, repo.stdout + repo.stderr);
    assert.match(repo.stdout, /CLEAN|ALLOWED/);
    // negative: the same command against a project with an unauthorised change
    const broken = project(bumped(), VALID.dependencies);
    const failed = spawnSync(node, [...args, broken], {
        cwd: ROOT,
        encoding: 'utf8',
        timeout: 60000,
    });
    assert.equal(failed.status, 1, 'the validation step must fail on an unauthorised change');
    assert.match(failed.stdout, /UNAUTHORIZED/);
});

test('DG8: the policy classification matrix', () => {
    assert.equal(guardrail.classify('react', '18', null).status, 'preserve');
    assert.equal(guardrail.classify('react', '18', '18').status, 'minor-within-major');
    assert.equal(guardrail.classify('react', '18', '19').status, 'explicit-upgrade-required');
    assert.equal(guardrail.classify('react', null, 19).status, 'unknown-current');
    // an unknown-current request must never be treated as a silent "latest"
    assert.deepEqual(guardrail.classify('react', null, 19).requires, [
        'detect-current-version',
        'compatibility-check',
    ]);
    // a major change always demands the explicit route
    assert.ok(guardrail.classify('react', '18', '19').requires.includes('user-approval'));

    // Recorded finding, deliberately NOT changed here: `majorOf` returns the stored
    // value verbatim and `classify` compares with `!==`, so a string current version
    // against a Number() requested version never compares equal. The --classify CLI
    // passes exactly that pair, so it always reports explicit-upgrade-required.
    // The direction is conservative — that status demands MORE (compatibility-check,
    // re-detect-and-route), never less — so it cannot authorise anything the policy
    // forbids. Pinned here so changing it later is a deliberate decision.
    assert.equal(guardrail.classify('react', '18', 18).status, 'explicit-upgrade-required');
    assert.ok(
        guardrail.classify('react', '18', 18).requires.length >
            guardrail.classify('react', '18', '18').requires.length,
        'the mismatch must stay conservative',
    );
});

test('DG9: a project with no manifest is not guarded, and does not crash the gate', () => {
    const r = runGuard(project(null, null));
    assert.equal(r.status, 0, 'nothing to guard must not fail the pipeline');
    assert.equal(r.report.status, 'NO-MANIFEST');
});

test('DG9b: the git baseline is used when no snapshot is recorded', () => {
    const dir = project(VALID, null, { gitBaseline: true });
    const clean = runGuard(dir);
    assert.equal(clean.status, 0, clean.stdout + clean.stderr);
    assert.equal(clean.report.status, 'CLEAN');
    assert.match(clean.report.baselineSource, /git:HEAD:package\.json/);
    // and a change after that commit is caught through the git baseline too
    fs.writeFileSync(
        path.join(dir, 'package.json'),
        JSON.stringify(bumped(), null, 2) + '\n',
        'utf8',
    );
    const changed = runGuard(dir);
    assert.equal(changed.status, 1);
    assert.equal(changed.report.status, 'UNAUTHORIZED');
});

// ── Runtime verification of the guardrail's real limits ─────────────────────
//
// The suite above proves the version-policy gate. These lock the parts a
// version-diff-only reading of the guardrail would miss: a dependency that is
// ADDED rather than bumped, one that is REMOVED, devDependencies, and — the
// important one — the fact that the gate is manifest-only, so the thing that
// actually keeps the framework dependency-free is asserted separately.

test('DG10: adding a dependency is a change needing authorisation', () => {
    // A new external package is the case that matters most for a zero-dependency
    // framework, and it is not a "version change" of anything the baseline knew.
    const addedRoot = project(
        { ...VALID, dependencies: { ...VALID.dependencies, lodash: '4.17.21' } },
        VALID.dependencies,
    );
    const added = runGuard(addedRoot);
    assert.equal(added.status, 1, 'an added dependency must fail the gate');
    assert.equal(added.report.status, 'UNAUTHORIZED');
    assert.deepEqual(added.report.changes[0], {
        package: 'lodash',
        from: null,
        to: '4.17.21',
        kind: 'added',
        majorChange: true,
    });
    // devDependencies are guarded on the same footing — a dev-only package is
    // still a package.
    const dev = runGuard(
        project({ ...VALID, devDependencies: { vitest: '9.0.0' } }, VALID.dependencies),
    );
    assert.equal(dev.status, 1, 'an added devDependency must fail the gate too');
    assert.equal(dev.report.changes[0].package, 'vitest');
    // The human-readable failure must name the package, the transition and the
    // policy to read — an exit code alone is not a diagnosable failure.
    const human = spawnSync(node, [GUARDRAIL, addedRoot], { encoding: 'utf8' });
    assert.equal(human.status, 1);
    assert.match(human.stdout, /UNAUTHORIZED/);
    assert.match(human.stdout, /lodash/);
    assert.match(human.stdout, /\(absent\)\s*->\s*4\.17\.21/);
    assert.match(human.stdout, /policies\/dependencies\/version-policy\.md/);
});

test('DG11: removing a dependency is also a change needing authorisation', () => {
    const r = runGuard(
        project(
            { ...VALID, dependencies: { react: '18.2.0' } },
            { ...VALID.dependencies, lodash: '4.17.21' },
        ),
    );
    assert.equal(r.status, 1, 'a removed dependency must fail the gate');
    assert.equal(r.report.status, 'UNAUTHORIZED');
    assert.deepEqual(r.report.changes[0], {
        package: 'lodash',
        from: '4.17.21',
        to: null,
        kind: 'removed',
        majorChange: true,
    });
});

test('DG12: the guardrail is manifest-only, so an undeclared require is invisible', () => {
    // Documented limit, asserted so nobody later mistakes the gate for a
    // transitive-dependency scanner: a package that no manifest declares — the
    // classic indirect bypass — passes. The guardrail reads package.json and the
    // baseline, and nothing else; it never resolves a require() to a module.
    const dir = project(VALID, VALID.dependencies);
    fs.writeFileSync(
        path.join(dir, 'sneaky.js'),
        'const x = require("left-pad");\nmodule.exports = x;\n',
    );
    const r = runGuard(dir);
    assert.equal(r.status, 0, 'the gate reads the manifest only');
    assert.equal(r.report.status, 'CLEAN', "an undeclared require is outside the gate's reach");
    // Therefore the guarantee has to come from somewhere else — see DG13.
});

test('DG13: the framework itself is dependency-free, so the bypass has nothing to reach', () => {
    // The compensating control for DG12. If the guardrail cannot see a transitive
    // dependency, then nothing in the repository may depend on anything, in any
    // runtime profile, or the bypass would be live.
    assert.deepEqual(
        pkg.dependencies || {},
        {},
        'the framework root must declare no runtime dependencies',
    );
    assert.deepEqual(
        pkg.devDependencies || {},
        {},
        'the framework root must declare no dev dependencies either',
    );

    const builtins = new Set(require('module').builtinModules);
    // Static require() and dynamic import() are both external dependencies if the
    // specifier is not relative and not a Node builtin.
    const external = (source) => {
        const found = [];
        for (const m of source.matchAll(/(?:require|import)\(\s*['"]([^'"]+)['"]\s*\)/g)) {
            const spec = m[1];
            if (spec.startsWith('.')) continue;
            if (spec.startsWith('node:') || builtins.has(spec)) continue;
            found.push(spec);
        }
        return found;
    };
    for (const [label, scripts] of [
        ['full', plan.scripts],
        ['core', plan.core.scripts],
        ['optional', plan.optional.scripts],
    ]) {
        const offenders = [];
        for (const name of scripts) {
            const source = fs.readFileSync(path.join(ROOT, 'scripts', name), 'utf8');
            for (const spec of external(source)) offenders.push(`${name} -> ${spec}`);
        }
        assert.deepEqual(
            offenders,
            [],
            `${label} profile must require nothing outside the repository`,
        );
    }
});
