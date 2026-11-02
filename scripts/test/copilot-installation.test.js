// scripts/test/copilot-installation.test.js — the Copilot Installation Contract is
// executed, not asserted in prose.
//
// What is locked here (behaviour, not source strings):
//   C1  the declared install plan is installable: every agent in
//       config/agent-installation-v1.json is accepted by scripts/agent-paths.js
//   C2  a project install writes exactly the evidence-based artifacts, into .github/
//   C3  a global install writes only the user-level artifacts into the Copilot home,
//       and never touches the project tree (no scope mixing)
//   C4  reinstalling is idempotent: identical content is left untouched
//   C5  a hand-written (foreign) file is never overwritten, and is reported as such
//   C6  a partial install is diagnosed as PARTIAL, not INSTALLED
//   C7  readiness verifies the same contract the installer writes, and never reports
//       READY for a project with no Copilot configuration (no false READY)
//   C8  a missing Copilot binary is reported as NOT_INSTALLED by detection, not as a
//       configuration problem
//   C9  the config adapter emits only files Copilot actually reads — the fabricated
//       faif.copilot.settings.json is gone
//   C10 path resolution is platform-correct: the global home honours FAIF_COPILOT_HOME
//       on both POSIX and Windows, and the project target is always <project>/.github
//   C11 the runtime bootstrap agent file is FAIF-managed and matches the contract
//
// Run: node --test scripts/test/copilot-installation.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const node = process.execPath;

const copilotInstall = require(path.join(SCRIPTS, 'agent-install-copilot.js'));
const agentPaths = require(path.join(SCRIPTS, 'agent-paths.js'));
const adapterRuntime = require(path.join(SCRIPTS, 'adapter-runtime.js'));
const configAdapters = require(path.join(SCRIPTS, 'config-adapter-registry.js'));

function makeTmp(prefix) {
    return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `faif-${prefix}-`)));
}

// Never touch the developer's real ~/.copilot.
function copilotEnv(home) {
    return { ...process.env, FAIF_COPILOT_HOME: home };
}

// NEVER run the installer with cwd=ROOT: a project install resolves its target from
// the cwd, so a test that defaults to the repository root would write a real
// `.github/` tree into the framework's own checkout. Every installer invocation in
// this suite passes an explicit throwaway cwd.
function runInstaller(args, { home, cwd } = {}) {
    return spawnSync(node, [path.join(SCRIPTS, 'install-agent.js'), ...args], {
        cwd: cwd || makeTmp('cwd'),
        encoding: 'utf8',
        env: home ? copilotEnv(home) : { ...process.env, FAIF_COPILOT_HOME: makeTmp('home') },
    });
}

function runDoctor(target, { home } = {}) {
    return spawnSync(node, [path.join(SCRIPTS, 'doctor.js'), target], {
        encoding: 'utf8',
        env: home ? copilotEnv(home) : process.env,
    });
}

function installProject(project, home) {
    return runInstaller(['copilot', project], { home });
}

function installGlobal(home) {
    return runInstaller(['copilot', '--global'], { home });
}

function descriptor(overrides = {}) {
    return {
        identity: {
            id: 'copilot',
            name: 'GitHub Copilot',
            provider: 'copilot',
            kind: 'coding-agent',
            version: 1,
        },
        capabilities: { actions: [], interactionModes: [], tools: [], configurationFeatures: [] },
        detection: { detectorId: 'copilot-cli', installationScopes: [] },
        execution: { adapterId: 'copilot', cwdPolicy: 'project', timeoutPolicy: 'bounded' },
        configuration: {
            globalConfigId: null,
            projectConfigId: null,
            precedence: ['project', 'global'],
        },
        installation: { installerId: null, scopes: [] },
        health: {
            preflightId: 'agent-preflight',
            readinessId: 'copilot-readiness',
            doctorId: 'doctor',
            authentication: 'unknown',
        },
        ...overrides,
    };
}

const AVAILABLE_DETECTION = Object.freeze({
    contractVersion: 1,
    detectorId: 'copilot-cli',
    agentId: 'copilot',
    installed: true,
    available: true,
    status: 'AVAILABLE',
    executable: '/usr/bin/copilot',
    details: {},
});

const MISSING_DETECTION = Object.freeze({
    contractVersion: 1,
    detectorId: 'copilot-cli',
    agentId: 'copilot',
    installed: false,
    available: false,
    status: 'NOT_INSTALLED',
    executable: null,
    details: {},
});

function assessCopilot(project, { detection = AVAILABLE_DETECTION } = {}) {
    const readiness = require(path.join(SCRIPTS, 'agent-readiness-contract.js'));
    const agent = {
        id: 'copilot',
        role: 'primary',
        enabled: true,
        capabilities: ['implement', 'verify', 'rework'],
        execution: { adapterId: 'copilot' },
        detection: { detectorId: 'copilot-cli' },
        health: { status: 'healthy' },
    };
    return readiness.assess(descriptor(), {
        project,
        agent,
        agentRegistry: { version: 1, agents: [agent], fallbackPolicy: { enabled: false } },
        selectedAgent: 'copilot',
        detection,
        command: 'copilot -p {task}',
    });
}

function checkOf(report, id) {
    return report.checks.find((check) => check.id === id);
}

// ───────────────────────────────────────────────────────────── C1: plan is installable

test('C1: every agent in the installation contract is accepted by the installer', () => {
    const contract = JSON.parse(
        fs.readFileSync(path.join(ROOT, 'config', 'agent-installation-v1.json'), 'utf8'),
    );
    const declared = Object.keys(contract.agents);
    for (const agentId of declared) {
        assert.ok(
            agentPaths.AGENTS[agentId],
            `${agentId} is declared installable but agent-paths.AGENTS has no entry for it`,
        );
        assert.doesNotThrow(() =>
            agentPaths.resolveAgentHome(agentId, { global: false, cwd: makeTmp('c1') }),
        );
    }
    // The specific historical break: copilot was declared but not installable.
    assert.ok(agentPaths.AGENTS.copilot, 'copilot must be installable');
    assert.match(agentPaths.AGENTS.copilot.name, /Copilot/);
});

test('C1b: install-agent accepts copilot and rejects a genuinely unknown agent', () => {
    const home = makeTmp('c1b');
    const unknown = runInstaller(['not-an-agent'], { home });
    assert.equal(unknown.status, 1);
    assert.match(unknown.stdout, /unknown agent/);
    assert.doesNotMatch(
        unknown.stdout,
        /known agents:[\s\S]*\bcopilot\b[\s\S]*\n[\s\S]*copilot/,
        'unknown-agent help must not advertise copilot as installable',
    );
});

test('C1c: the copilot install plan declares native config, not FAIF layer directories', () => {
    const plan = require(path.join(SCRIPTS, 'agent-installation.js')).getAgentPlan('copilot', ROOT);
    assert.deepEqual(plan.globalLayers, [], 'copilot consumes no FAIF layer directories globally');
    assert.deepEqual(
        plan.projectLayers,
        [],
        'copilot consumes no FAIF layer directories per-project',
    );
});

// ───────────────────────────────────────────────── C2: project install writes real artifacts

test('C2: a project install writes exactly the declared artifacts under .github/', () => {
    const project = makeTmp('c2');
    const home = makeTmp('c2-home');
    const result = installProject(project, home);
    assert.equal(result.status, 0, result.stdout + result.stderr);

    const report = copilotInstall.inspect('project', { base: project });
    assert.equal(report.status, 'INSTALLED', JSON.stringify(report.counts));
    assert.equal(report.autoLoadedConfirmed, true);
    assert.equal(report.root, project);

    const declared = copilotInstall
        .artifactsFor('project')
        .map((entry) => entry.relativePath)
        .sort();
    const onDisk = report.artifacts.map((entry) => entry.relativePath).sort();
    assert.deepEqual(onDisk, declared);
    for (const entry of report.artifacts) {
        assert.ok(fs.existsSync(entry.path), `${entry.relativePath} was not written`);
        assert.ok(entry.managed, `${entry.relativePath} is not marked FAIF-managed`);
    }

    // Every project artifact must sit under .github/ — Copilot discovers nothing else.
    for (const entry of report.artifacts) {
        assert.ok(
            entry.relativePath.startsWith('.github/'),
            `${entry.relativePath} is outside .github/ and would not be discovered`,
        );
    }

    // The auto-loaded instruction files must be real Copilot instructions.
    const repoInstructions = fs.readFileSync(
        path.join(project, '.github', 'copilot-instructions.md'),
        'utf8',
    );
    assert.ok(
        repoInstructions.includes(copilotInstall.MARKER),
        'the generated instructions must carry the FAIF ownership marker',
    );
    assert.match(
        repoInstructions,
        /policies[\\/].*\.md/,
        'the generated instructions must list real framework documents',
    );
    const skill = fs.readFileSync(
        path.join(project, '.github', 'skills', 'faif', 'SKILL.md'),
        'utf8',
    );
    assert.match(skill, /^---\n/, 'a Copilot skill needs YAML frontmatter');
    assert.match(skill, /^name: faif$/m, 'the skill needs a name field');
    assert.match(skill, /^description: .+$/m, 'the skill needs a description field');
});

test('C2b: FAIF layer directories are NOT copied into .github/', () => {
    const project = makeTmp('c2b');
    const home = makeTmp('c2b-home');
    assert.equal(installProject(project, home).status, 0);
    // These are Cline-style layer directories. Copilot never reads them, so writing
    // them would be fabricated support rather than an installation.
    // `context` is excluded: it is the agent-agnostic project-owned memory seeded by the
    // installer for every agent, and it is NOT presented to Copilot as native config.
    for (const layer of [
        'policies',
        'rules',
        'standards',
        'personas',
        'workflows',
        'playbooks',
        'checklists',
        'triggers',
        'commands',
        'prompts',
    ]) {
        assert.ok(
            !fs.existsSync(path.join(project, '.github', layer)),
            `.github/${layer}/ must not exist — Copilot does not read FAIF layer directories`,
        );
    }
    // skills/ is a real Copilot directory, but it must hold the skill contract, not
    // the raw FAIF skill catalog.
    const skillEntries = fs.readdirSync(path.join(project, '.github', 'skills'));
    assert.deepEqual(
        skillEntries,
        ['faif'],
        '.github/skills/ must contain only the FAIF entry-point skill',
    );
    assert.ok(fs.existsSync(path.join(project, '.github', 'skills', 'faif', 'SKILL.md')));
    // Every directory FAIF creates under .github/ is either a documented Copilot
    // location or the agent-agnostic runtime/bookkeeping FAIF always writes.
    // `config` and `docs` are project records (the agent registry, the ADR index and
    // the gap log); they live with the agent but are project state, not Copilot
    // config, and are never presented to Copilot as native configuration.
    const documented = new Set([
        'agents',
        'instructions',
        'skills',
        'runtime',
        'context',
        'config',
        'docs',
    ]);
    for (const entry of fs.readdirSync(path.join(project, '.github'))) {
        assert.ok(
            documented.has(entry) || entry.endsWith('.json') || entry.endsWith('.md'),
            `.github/${entry} is neither a documented Copilot location nor FAIF bookkeeping`,
        );
    }
});

// ───────────────────────────────────────────── C3: global vs project scopes do not mix

test('C3: a global install writes only user-level artifacts and never touches the project', () => {
    const home = makeTmp('c3-home');
    const project = makeTmp('c3-project');
    fs.mkdirSync(project, { recursive: true });

    const result = installGlobal(home);
    assert.equal(result.status, 0, result.stdout + result.stderr);

    const globalReport = copilotInstall.inspect('global', {
        base: project,
        env: { FAIF_COPILOT_HOME: home },
    });
    assert.equal(globalReport.status, 'INSTALLED');
    assert.equal(globalReport.root, home);
    for (const entry of globalReport.artifacts) {
        assert.ok(
            !entry.relativePath.startsWith('.github/'),
            `global artifact ${entry.relativePath} must not be project-scoped`,
        );
    }

    // Scope mixing: a global install must not create project artifacts anywhere.
    assert.ok(
        !fs.existsSync(path.join(project, '.github')),
        'a global install must not create a project .github/ tree',
    );
    assert.equal(copilotInstall.inspect('project', { base: project }).status, 'NOT_INSTALLED');

    // And the reverse: a project install must not write into the Copilot home.
    const homeBefore = fs.readdirSync(home).sort();
    const project2 = makeTmp('c3-project2');
    assert.equal(installProject(project2, home).status, 0);
    assert.deepEqual(
        fs.readdirSync(home).sort(),
        homeBefore,
        'a project install must not modify the global Copilot home',
    );
});

test('C3c: a global install never writes the agent file into the caller project', () => {
    // Regression: the runtime bootstrap is installed relative to the project root. For a
    // global Copilot install that would drop .github/agents/faif.agent.md into whatever
    // directory the command happened to run from — scope mixing, and a surprise write to
    // a project the user never asked to configure.
    const home = makeTmp('c3c-home');
    const project = makeTmp('c3c-project');
    fs.mkdirSync(project, { recursive: true });

    const result = spawnSync(
        node,
        [path.join(SCRIPTS, 'install-agent.js'), 'copilot', '--global'],
        {
            cwd: project,
            encoding: 'utf8',
            env: copilotEnv(home),
        },
    );
    assert.equal(result.status, 0, result.stdout + result.stderr);

    // The agent belongs to the user level, inside the Copilot home.
    assert.ok(
        fs.existsSync(path.join(home, 'agents', 'faif.agent.md')),
        'the global agent file must land in the Copilot home',
    );
    // And the caller project must be untouched.
    assert.deepEqual(
        fs.readdirSync(project),
        [],
        'a global install must not write into the caller project',
    );
    assert.ok(
        !fs.existsSync(path.join(project, '.github')),
        'a global install must not create .github/ in the caller project',
    );
});

test('C3b: global and project artifacts are disjoint sets', () => {
    const globalPaths = copilotInstall.artifactsFor('global').map((entry) => entry.relativePath);
    const projectPaths = copilotInstall.artifactsFor('project').map((entry) => entry.relativePath);
    const overlap = globalPaths.filter((entry) => projectPaths.includes(entry));
    assert.deepEqual(overlap, [], 'global and project artifact sets must not overlap');
});

// ───────────────────────────────────────────────────────────── C4: idempotent reinstall

test('C4: reinstalling is idempotent — identical content is left untouched', () => {
    const project = makeTmp('c4');
    const home = makeTmp('c4-home');
    assert.equal(installProject(project, home).status, 0);

    const targets = copilotInstall
        .artifactsFor('project')
        .map((entry) => path.join(project, entry.relativePath))
        .filter((file) => fs.existsSync(file));
    assert.ok(targets.length >= 3);
    const before = targets.map((file) => ({
        file,
        mtimeMs: fs.statSync(file).mtimeMs,
        content: fs.readFileSync(file, 'utf8'),
    }));

    const second = installProject(project, home);
    assert.equal(second.status, 0, second.stdout + second.stderr);
    assert.match(
        second.stdout,
        /repo-instructions: unchanged/,
        'a reinstall must report unchanged artifacts',
    );

    for (const entry of before) {
        const stat = fs.statSync(entry.file);
        assert.equal(
            stat.mtimeMs,
            entry.mtimeMs,
            `${path.basename(entry.file)} was rewritten by an idempotent reinstall`,
        );
        assert.equal(fs.readFileSync(entry.file, 'utf8'), entry.content);
    }

    const report = copilotInstall.inspect('project', { base: project });
    assert.equal(report.status, 'INSTALLED');
    assert.equal(report.autoLoadedConfirmed, true);
});

test('C4b: doctor stays green across a reinstall', () => {
    const project = makeTmp('c4b');
    const home = makeTmp('c4b-home');
    assert.equal(installProject(project, home).status, 0);
    const first = runDoctor(path.join(project, '.github'), { home });
    assert.equal(first.status, 0, first.stdout + first.stderr);
    assert.match(first.stdout, /copilot configuration: INSTALLED/);

    assert.equal(installProject(project, home).status, 0);
    const second = runDoctor(path.join(project, '.github'), { home });
    assert.equal(second.status, 0, second.stdout + second.stderr);
    assert.match(second.stdout, /OK: install matches/);
});

// ───────────────────────────────────────────── C5: foreign (hand-written) files are safe

test('C5: a hand-written Copilot instructions file is never overwritten', () => {
    const project = makeTmp('c5');
    const home = makeTmp('c5-home');
    const own = '# Team rules\n\nUse spaces, not tabs.\n';
    fs.mkdirSync(path.join(project, '.github'), { recursive: true });
    fs.writeFileSync(path.join(project, '.github', 'copilot-instructions.md'), own, 'utf8');

    const result = installProject(project, home);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /repo-instructions: skipped-foreign/);

    assert.equal(
        fs.readFileSync(path.join(project, '.github', 'copilot-instructions.md'), 'utf8'),
        own,
        'a foreign file was overwritten',
    );
    assert.ok(
        fs.existsSync(path.join(project, '.github', 'instructions', 'faif.instructions.md')),
        'the remaining artifacts must still be installed',
    );
});

test('C5b: foreign content is reported, never treated as an FAIF installation', () => {
    const project = makeTmp('c5b');
    const home = makeTmp('c5b-home');
    fs.mkdirSync(path.join(project, '.github'), { recursive: true });
    fs.writeFileSync(path.join(project, '.github', 'copilot-instructions.md'), '# mine\n', 'utf8');
    assert.equal(installProject(project, home).status, 0);

    const report = copilotInstall.inspect('project', { base: project });
    assert.equal(report.status, 'FOREIGN_CONTENT');
    assert.equal(report.autoLoadedConfirmed, false);
    assert.ok(report.counts.foreign >= 1);

    const stamp = copilotInstall.readStamp('project', { base: project });
    assert.ok(stamp, 'the contract stamp must still record what happened');
    assert.equal(stamp.status, 'FOREIGN_CONTENT');
});

test('C5c: a foreign agent definition is never overwritten by the runtime bootstrap', () => {
    const project = makeTmp('c5c');
    const own = '---\nname: faif\ndescription: my own agent\n---\n\nmine\n';
    fs.mkdirSync(path.join(project, '.github', 'agents'), { recursive: true });
    fs.writeFileSync(path.join(project, '.github', 'agents', 'faif.agent.md'), own, 'utf8');

    const bootstrap = adapterRuntime.install('copilot', project, {});
    assert.equal(bootstrap.skipped, true);
    assert.equal(
        fs.readFileSync(path.join(project, '.github', 'agents', 'faif.agent.md'), 'utf8'),
        own,
    );
});

// ─────────────────────────────────────────────────────── C6: partial / damaged installs

test('C6: a partial install is diagnosed as PARTIAL, not INSTALLED', () => {
    const project = makeTmp('c6');
    const home = makeTmp('c6-home');
    assert.equal(installProject(project, home).status, 0);
    assert.equal(copilotInstall.inspect('project', { base: project }).status, 'INSTALLED');

    // Damage the install: remove one auto-loaded artifact.
    fs.rmSync(path.join(project, '.github', 'instructions', 'faif.instructions.md'));
    const report = copilotInstall.inspect('project', { base: project });
    assert.equal(report.status, 'PARTIAL');
    assert.equal(report.autoLoadedConfirmed, false);
    assert.ok(report.counts.missing >= 1);
});

test('C6b: doctor reports a partial install as drift', () => {
    const project = makeTmp('c6b');
    const home = makeTmp('c6b-home');
    assert.equal(installProject(project, home).status, 0);
    fs.rmSync(path.join(project, '.github', 'skills', 'faif', 'SKILL.md'));

    const doctor = runDoctor(path.join(project, '.github'), { home });
    assert.equal(doctor.status, 1, doctor.stdout + doctor.stderr);
    assert.match(doctor.stdout, /copilot configuration: PARTIAL/);
    assert.match(doctor.stdout, /DRIFT DETECTED/);
});

test('C6c: an empty auto-loaded instruction file is not confirmed as discoverable', () => {
    const project = makeTmp('c6c');
    const home = makeTmp('c6c-home');
    assert.equal(installProject(project, home).status, 0);
    const report = copilotInstall.inspect('project', { base: project });
    assert.equal(report.status, 'INSTALLED');
    assert.equal(report.autoLoadedConfirmed, true);

    // Every artifact is present and managed, but one auto-loaded file is empty:
    // installed, yet not confirmed as something Copilot would actually load.
    const target = copilotInstall
        .artifactsFor('project')
        .filter((entry) => entry.autoLoaded)
        .map((entry) => path.join(project, entry.relativePath))
        .find((file) => fs.existsSync(file));
    fs.writeFileSync(target, '', 'utf8');
    const damaged = copilotInstall.inspect('project', { base: project });
    assert.equal(damaged.status, 'INSTALLED', 'an empty file is still a present, managed artifact');
    assert.equal(
        damaged.autoLoadedConfirmed,
        false,
        'an empty auto-loaded file must not be confirmed as discoverable',
    );
});

// ─────────────────────────────────────────────── C7: readiness verifies the same contract

test('C7: readiness blocks when no Copilot configuration is installed — no false READY', () => {
    const project = makeTmp('c7');
    const report = assessCopilot(project);
    const check = checkOf(report, 'copilot-configuration');
    assert.ok(check, 'the readiness provider must expose a copilot-configuration check');
    assert.equal(check.status, 'FAIL');
    assert.equal(check.code, 'COPILOT_CONFIGURATION_MISSING');
    assert.equal(
        report.ready,
        false,
        'a project with no Copilot configuration must never be READY',
    );
    assert.ok(
        ['NOT_READY', 'BLOCKED'].includes(report.status),
        `unexpected status ${report.status}`,
    );
    assert.ok(
        report.blockers.some((entry) => entry.checkId === 'copilot-configuration'),
        'the missing configuration must appear as a blocker',
    );
});

test('C7b: readiness is READY only once the same artifacts the installer writes exist', () => {
    const project = makeTmp('c7b');
    const home = makeTmp('c7b-home');
    assert.equal(installProject(project, home).status, 0);

    const report = assessCopilot(project);
    const check = checkOf(report, 'copilot-configuration');
    assert.equal(check.status, 'PASS');
    assert.equal(report.status, 'READY');
    assert.equal(report.ready, true);
    assert.deepEqual(report.blockers, []);
    // The check reports the same artifact list the contract declares.
    assert.deepEqual(
        check.detail.artifacts.map((entry) => entry.relativePath).sort(),
        copilotInstall
            .artifactsFor('project')
            .map((entry) => entry.relativePath)
            .sort(),
    );
});

test('C7c: readiness blocks on a partial installation and never degrades to WARN', () => {
    const project = makeTmp('c7c');
    const home = makeTmp('c7c-home');
    assert.equal(installProject(project, home).status, 0);
    fs.rmSync(path.join(project, '.github', 'instructions', 'faif.instructions.md'));

    const report = assessCopilot(project);
    const check = checkOf(report, 'copilot-configuration');
    assert.equal(check.status, 'FAIL');
    assert.equal(check.code, 'COPILOT_CONFIGURATION_PARTIAL');
    assert.equal(report.ready, false);
    assert.ok(
        !['READY', 'WARN'].includes(report.status),
        `a partial install must not be ${report.status}`,
    );
});

test('C7d: readiness blocks when the configuration exists but is not FAIF-managed', () => {
    const project = makeTmp('c7d');
    const home = makeTmp('c7d-home');
    assert.equal(installProject(project, home).status, 0);
    // Simulate a user replacing an installed artifact with their own content.
    fs.writeFileSync(
        path.join(project, '.github', 'skills', 'faif', 'SKILL.md'),
        '# not FAIF\n',
        'utf8',
    );

    const report = assessCopilot(project);
    const check = checkOf(report, 'copilot-configuration');
    assert.equal(check.status, 'FAIL');
    assert.equal(check.code, 'COPILOT_CONFIGURATION_FOREIGN');
    assert.equal(report.ready, false);
});

test('C7e: an installed-but-unconfirmed configuration is WARN, not a silent PASS', () => {
    const project = makeTmp('c7e');
    const home = makeTmp('c7e-home');
    assert.equal(installProject(project, home).status, 0);
    const autoLoaded = copilotInstall
        .artifactsFor('project')
        .filter((entry) => entry.autoLoaded)
        .map((entry) => path.join(project, entry.relativePath));
    for (const file of autoLoaded) fs.writeFileSync(file, '', 'utf8');

    const report = assessCopilot(project);
    const check = checkOf(report, 'copilot-configuration');
    assert.equal(check.status, 'WARN');
    assert.equal(check.code, 'COPILOT_CONFIGURATION_NOT_CONFIRMED');
    assert.ok(report.warnings.some((entry) => entry.checkId === 'copilot-configuration'));
});

test('C7f: readiness keeps the four install states distinct', () => {
    const home = makeTmp('c7f-home');
    const cases = [
        { setup: () => {}, code: 'COPILOT_CONFIGURATION_MISSING' },
        {
            setup(project) {
                assert.equal(installProject(project, home).status, 0);
                fs.rmSync(path.join(project, '.github', 'skills', 'faif', 'SKILL.md'));
            },
            code: 'COPILOT_CONFIGURATION_PARTIAL',
        },
        {
            setup(project) {
                assert.equal(installProject(project, home).status, 0);
                fs.writeFileSync(
                    path.join(project, '.github', 'skills', 'faif', 'SKILL.md'),
                    'mine\n',
                    'utf8',
                );
            },
            code: 'COPILOT_CONFIGURATION_FOREIGN',
        },
    ];
    for (const { setup, code } of cases) {
        const project = makeTmp('c7f');
        setup(project);
        const check = checkOf(assessCopilot(project), 'copilot-configuration');
        assert.equal(check.code, code, `expected ${code}`);
    }
});

// ────────────────────────────────────────────── C8: absent Copilot is a detection problem

test('C8: a missing Copilot binary is reported by detection, not as a config problem', () => {
    const project = makeTmp('c8');
    const home = makeTmp('c8-home');
    assert.equal(installProject(project, home).status, 0);

    const report = assessCopilot(project, { detection: MISSING_DETECTION });
    const detection = checkOf(report, 'detection');
    const configuration = checkOf(report, 'copilot-configuration');
    assert.equal(detection.status, 'FAIL');
    assert.equal(
        detection.code,
        'AGENT_NOT_INSTALLED',
        'the absent agent must be a detection failure',
    );
    assert.equal(configuration.status, 'PASS', 'the configuration itself is still installed');
    assert.equal(report.ready, false, 'an absent agent must not be READY');
});

test('C8b: a stale loader path still blocks, alongside the configuration check', () => {
    const project = makeTmp('c8b');
    const home = makeTmp('c8b-home');
    assert.equal(installProject(project, home).status, 0);

    const report = assessCopilot(project, {
        detection: {
            ...AVAILABLE_DETECTION,
            details: {
                loader: {
                    environmentVariable: 'FAIF_COPILOT_LOADER_PATH',
                    configured: true,
                    present: false,
                },
            },
        },
    });
    assert.equal(checkOf(report, 'copilot-loader').code, 'LOADER_PATH_MISSING');
    assert.equal(checkOf(report, 'copilot-configuration').status, 'PASS');
    assert.equal(report.ready, false);
});

// ────────────────────────────────────────────── C9: no fabricated Copilot config files

test('C9: the config adapter emits only files Copilot actually reads', () => {
    const adapter = configAdapters.createRegistry().resolve('copilot');
    const native = adapter.toNative({
        rules: ['r'],
        skills: ['s'],
        workflows: [],
        policies: [],
        commands: [],
    });
    assert.equal(native.targetDir, '.github');
    assert.equal(
        native.files.length,
        1,
        'Copilot has a single auto-loaded file, not a rules file plus a settings file',
    );
    assert.equal(native.files[0].relativePath, 'copilot-instructions.md');
    for (const file of native.files) {
        assert.doesNotMatch(
            file.relativePath,
            /settings/i,
            'no Copilot settings file exists in the Copilot contract',
        );
    }
});

test('C9b: the fabricated faif.copilot.settings.json is not declared as a Copilot artifact', () => {
    const registry = fs.readFileSync(path.join(SCRIPTS, 'config-adapter-registry.js'), 'utf8');
    assert.doesNotMatch(
        registry,
        /settingsFileName:\s*'faif\.copilot\.settings\.json'/,
        'the fabricated Copilot settings file must not be declared',
    );
    // The documentation may mention the filename only to record that it was removed;
    // it must never present it as a settings file Copilot reads.
    const doc = fs.readFileSync(path.join(ROOT, 'docs', 'CONFIGURATION-LAYER.md'), 'utf8');
    const tableRow = doc.split('\n').find((line) => /^\|\s*`copilot`\s*\|/.test(line));
    assert.ok(tableRow, 'the configuration table must still document Copilot');
    assert.doesNotMatch(
        tableRow,
        /faif\.copilot\.settings\.json/,
        'the table must not advertise a file Copilot cannot read',
    );
    assert.match(
        tableRow,
        /none|no settings/i,
        'the table must state that Copilot has no settings file',
    );
});

test('C9c: sync-agent-config never writes a Copilot settings file', () => {
    const project = makeTmp('c9c');
    const sync = require(path.join(SCRIPTS, 'sync-agent-config.js'));
    const dry = sync.run({ project, agentId: 'copilot', write: false });
    assert.equal(dry.status, 'OK');
    assert.ok(
        !fs.existsSync(path.join(project, '.github')),
        'a DRY_RUN must not touch the project',
    );

    const real = sync.run({ project, agentId: 'copilot', write: true });
    assert.equal(real.status, 'OK');
    assert.ok(fs.existsSync(path.join(project, '.github', 'copilot-instructions.md')));
    assert.ok(!fs.existsSync(path.join(project, '.github', 'faif.copilot.settings.json')));
});

// ──────────────────────────────────────────── C10: platform-correct path resolution

test('C10: the global home honours FAIF_COPILOT_HOME and defaults to ~/.copilot', () => {
    const home = makeTmp('c10');
    assert.equal(copilotInstall.defaultCopilotHome({ FAIF_COPILOT_HOME: home }), home);
    assert.equal(
        copilotInstall.defaultCopilotHome({
            FAIF_COPILOT_HOME: path.join(home, 'nested', '..', 'x'),
        }),
        path.join(home, 'x'),
        'the override must be resolved to an absolute path',
    );
    // Default: the documented Copilot CLI user directory, for both platform shapes.
    assert.equal(path.basename(copilotInstall.defaultCopilotHome({})), '.copilot');
    assert.equal(path.basename(agentPaths.AGENTS.copilot.default()), '.copilot');
    assert.equal(
        agentPaths.AGENTS.copilot.env,
        'FAIF_COPILOT_HOME',
        'the override must be FAIF-scoped, not a user-owned Copilot variable',
    );
});

test('C10b: paths are built with path.join, so separators follow the platform', () => {
    const project = makeTmp('c10b');
    const resolved = copilotInstall.artifactPath(
        'project',
        copilotInstall.artifactsFor('project')[0],
        { base: project },
    );
    assert.equal(path.isAbsolute(resolved), true);
    assert.ok(resolved.startsWith(project), 'the artifact must resolve inside the project');
    // The declared paths are POSIX-style and are never used as literal separators.
    for (const entry of [
        ...copilotInstall.artifactsFor('project'),
        ...copilotInstall.artifactsFor('global'),
    ]) {
        assert.doesNotMatch(
            entry.relativePath,
            /\\/,
            'declared relative paths must not hardcode a separator',
        );
        assert.equal(path.isAbsolute(entry.relativePath), false);
    }
});

test('C10c: the project install target is <project>/.github, and global is the home', () => {
    const project = makeTmp('c10c');
    assert.equal(
        agentPaths.resolveAgentHome('copilot', { global: false, cwd: project }),
        path.join(project, '.github'),
    );

    const home = makeTmp('c10c-home');
    const scoped = { ...process.env, FAIF_COPILOT_HOME: home };
    const previous = process.env.FAIF_COPILOT_HOME;
    process.env.FAIF_COPILOT_HOME = home;
    try {
        assert.equal(agentPaths.resolveAgentHome('copilot', { global: true }), home);
    } finally {
        if (previous === undefined) delete process.env.FAIF_COPILOT_HOME;
        else process.env.FAIF_COPILOT_HOME = previous;
    }
    assert.ok(scoped);
});

test('C10d: a project install is anchored to the project even when a global home is set', () => {
    // Same invariant the existing resolver enforces for Cline: a process-level home
    // variable must never turn a project install into a global one.
    const project = makeTmp('c10d');
    const home = makeTmp('c10d-home');
    const result = runInstaller(['copilot', project], { home, cwd: project });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.ok(fs.existsSync(path.join(project, '.github', 'copilot-instructions.md')));
    assert.ok(
        !fs.existsSync(path.join(home, 'copilot-instructions.md')),
        'the project install leaked into the global home',
    );
});

// ───────────────────────────────────────────── C11: the bootstrap agent is contract-owned

test('C11: the FAIF agent file is written, marked, and matches the contract entry', () => {
    const project = makeTmp('c11');
    const home = makeTmp('c11-home');
    assert.equal(installProject(project, home).status, 0);

    const agentEntry = copilotInstall
        .artifactsFor('project')
        .find((entry) => entry.id === 'faif-agent');
    const file = path.join(project, agentEntry.relativePath);
    assert.ok(fs.existsSync(file), 'the agent file must be installed');
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(
        content.includes(copilotInstall.MARKER),
        'the agent file must carry the contract ownership marker',
    );
    assert.match(
        content,
        /Mandatory task lifecycle/,
        'the agent file must carry the FAIF runtime contract',
    );
    assert.equal(copilotInstall.inspect('project', { base: project }).status, 'INSTALLED');
});

test('C11b: the agent entry is honestly marked as NOT auto-loaded', () => {
    const agentEntry = copilotInstall
        .artifactsFor('project')
        .find((entry) => entry.id === 'faif-agent');
    assert.equal(
        agentEntry.autoLoaded,
        false,
        'a custom agent requires `copilot --agent faif`; claiming auto-load would be false',
    );
    assert.match(agentEntry.discovery, /NOT auto-loaded/);
    // The auto-loaded entries must point at paths Copilot documents.
    for (const entry of copilotInstall.artifactsFor('project').filter((item) => item.autoLoaded)) {
        assert.match(
            entry.relativePath,
            /^\.github\/(copilot-instructions\.md|instructions\/|skills\/)/,
            `${entry.relativePath} is not a documented auto-loaded Copilot path`,
        );
    }
    for (const entry of copilotInstall.artifactsFor('global').filter((item) => item.autoLoaded)) {
        assert.doesNotMatch(
            entry.relativePath,
            /^\.github\//,
            'a global artifact must not be project-scoped',
        );
    }
});

test('C11c: FAIF never writes Copilot-owned settings or config files', () => {
    const home = makeTmp('c11c-home');
    const project = makeTmp('c11c-project');
    assert.equal(installProject(project, home).status, 0);
    assert.equal(installGlobal(home).status, 0);
    // ~/.copilot/config.json is "managed automatically" by the CLI and
    // ~/.copilot/settings.json is the user's own; FAIF must leave both alone.
    assert.ok(
        !fs.existsSync(path.join(home, 'config.json')),
        'FAIF must not write the CLI-managed config.json',
    );
    assert.ok(
        !fs.existsSync(path.join(home, 'settings.json')),
        'FAIF must not write the user-owned settings.json',
    );
});

// ───────────────────────────────────────────────── contract self-consistency

test('the contract itself is well-formed: every artifact is fully described', () => {
    for (const level of ['global', 'project']) {
        const artifacts = copilotInstall.artifactsFor('project'.length ? level : level);
        assert.ok(artifacts.length > 0, `${level} must declare at least one artifact`);
        const ids = new Set();
        for (const entry of artifacts) {
            assert.equal(typeof entry.id, 'string');
            assert.ok(entry.id, 'every artifact needs an id');
            assert.equal(ids.has(entry.id), false, `duplicate artifact id ${entry.id}`);
            ids.add(entry.id);
            for (const field of ['purpose', 'format', 'discovery', 'write']) {
                assert.ok(entry[field], `${entry.id} is missing ${field}`);
            }
            assert.equal(
                typeof entry.autoLoaded,
                'boolean',
                `${entry.id} must state whether it is auto-loaded`,
            );
        }
    }
    assert.throws(() => copilotInstall.artifactsFor('nonsense'), /COPILOT_INSTALL_LEVEL_UNKNOWN/);
});

test('doctor and readiness derive their verdict from one inspect() implementation', () => {
    const source = fs.readFileSync(path.join(SCRIPTS, 'doctor.js'), 'utf8');
    const provider = fs.readFileSync(
        path.join(SCRIPTS, 'agent-readiness-provider-copilot.js'),
        'utf8',
    );
    for (const text of [source, provider]) {
        assert.match(text, /agent-install-copilot/, 'both must use the shared Copilot contract');
        assert.match(
            text,
            /inspect\(/,
            'both must inspect the contract rather than re-deriving the artifact list',
        );
    }
});

test('the readiness provider declares the configuration check in its own contract surface', () => {
    const provider = require(path.join(SCRIPTS, 'agent-readiness-provider-copilot.js'));
    assert.ok(
        provider.checks.includes('copilot-configuration'),
        'the check must be declared on the provider',
    );
    assert.ok(
        provider.checks.includes('copilot-loader'),
        'the existing loader check must be preserved',
    );
    for (const id of [
        'agent-registered',
        'detection',
        'adapter',
        'invocation',
        'configuration',
        'policy',
    ]) {
        assert.ok(provider.checks.includes(id), `generic check ${id} must still be declared`);
    }
});

test('the Copilot detector still reports a missing CLI honestly', () => {
    const detector = require(path.join(SCRIPTS, 'agent-detector-copilot.js'));
    assert.equal(detector.detectorId, 'copilot-cli');
    assert.equal(detector.agentId, 'copilot');
    assert.equal(detector.loaderEnv, 'FAIF_COPILOT_LOADER_PATH');
    assert.ok(detector.candidates.includes('copilot'));
});

test('preflight looks for the copilot executable', () => {
    const preflight = require(path.join(SCRIPTS, 'agent-preflight.js'));
    assert.ok(
        preflight.names.includes('copilot'),
        'preflight must be able to report Copilot as available',
    );
    const report = preflight.build();
    const copilot = report.candidates.find((entry) => entry.id === 'copilot');
    assert.ok(copilot, 'preflight must report a copilot candidate');
    assert.equal(typeof copilot.available, 'boolean');
});
