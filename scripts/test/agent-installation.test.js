// Agent Installation Contract v1 tests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const INSTALL = path.join(ROOT, 'scripts', 'install-agent.js');
const contract = require(path.join(ROOT, 'scripts', 'agent-installation.js'));

function envFor(home) {
  return {
    ...process.env,
    CLINE_HOME: path.join(home, '.cline'),
    CLAUDE_HOME: path.join(home, '.claude'),
    CURSOR_HOME: path.join(home, '.cursor'),
    CODEX_HOME: path.join(home, '.agents', 'codex'),
    GEMINI_HOME: path.join(home, '.gemini'),
  };
}

test('installation contract is valid and requires core globally / all project skills', () => {
  const result = contract.validateManifest(ROOT);
  assert.equal(result.valid, true, result.errors.join('\n'));
  assert.equal(result.manifest.skillTiers.global, 'core');
  assert.equal(result.manifest.skillTiers.project, 'all');
  assert.deepEqual(contract.getAgentPlan('cline').globalLayers, ['policies', 'rules', 'workflows']);
});

test('global Cline install exports only core skills and stamps global scope', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-global-'));
  const r = spawnSync(process.execPath, [INSTALL, 'cline', '--global'], {
    cwd: ROOT,
    env: envFor(tmp),
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  const skills = path.join(tmp, '.cline', 'skills');
  // A core skill is the positive fixture and an extended one the negative.
  // `format-markdown` used to be core; the tier lives in frontmatter and can
  // change, so the test reads the canonical core file instead of naming one.
  const core = fs.readFileSync(
    path.join(ROOT, 'skills', 'javascript', 'error-handling.md'),
    'utf8',
  );
  assert.match(core, /^tier: core$/m, 'the positive fixture must stay tier: core');
  assert.ok(fs.existsSync(path.join(skills, 'error-handling', 'SKILL.md')));
  assert.equal(fs.existsSync(path.join(skills, 'format-markdown', 'SKILL.md')), false);
  const stamp = JSON.parse(fs.readFileSync(path.join(tmp, '.cline', 'agent-version.json'), 'utf8'));
  assert.equal(stamp.installationScope, 'global');
  assert.equal(stamp.globalSkillTier, 'core');
  // The skills arrived by export, not as a layer: the stamp says so and
  // records the directory relative to the stamp (it sits under the Cline
  // home), and marks the export as unmarked (see doctor).
  assert.equal(stamp.skillsInstalled, true);
  assert.equal(stamp.skillsMarked, false);
  assert.equal(stamp.skillsTarget, 'skills');
  assert.equal(stamp.skillsExported, null);
});

test('project Cline install never mutates the global skill catalog', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-project-'));
  const home = path.join(tmp, 'home');
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const env = envFor(home);
  const seed = path.join(home, '.cline', 'skills', 'user-skill', 'SKILL.md');
  fs.mkdirSync(path.dirname(seed), { recursive: true });
  fs.writeFileSync(seed, '# user skill\n');
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
    cwd: ROOT,
    env,
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.equal(fs.readFileSync(seed, 'utf8'), '# user skill\n');
  assert.equal(fs.existsSync(path.join(project, '.cline', 'skills')), false);
  assert.match(r.stdout, /native global skills unchanged/);
});
test('project install writes every declared layer to the host', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-layers-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
    cwd: ROOT,
    env: envFor(tmp),
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);

  const stamp = JSON.parse(
    fs.readFileSync(path.join(project, '.cline', 'agent-version.json'), 'utf8'),
  );
  // The regression this locks: a cleanup removed the writer and the install
  // still "succeeded" with an empty agent directory, stamping counts for files
  // that were never copied. Every declared layer must have a non-zero count.
  const counts = Object.values(stamp.layers);
  assert.ok(counts.length >= 9, `expected every layer in the stamp, got ${counts.length}`);
  for (const [layer, count] of Object.entries(stamp.layers)) {
    assert.ok(count > 0, `${layer} must be copied, got ${count}`);
  }
  assert.ok(fs.existsSync(path.join(project, '.cline', 'rules', 'general', 'code-quality.md')));
  assert.ok(fs.existsSync(path.join(project, '.cline', 'standards')));
  assert.ok(fs.existsSync(path.join(project, '.cline', 'commands')));
  assert.ok(fs.existsSync(path.join(project, '.cline', 'triggers')));
});

test('reinstall preserves a locally edited layer file', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-edit-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const install = () =>
    spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
      cwd: ROOT,
      env: envFor(tmp),
      encoding: 'utf8',
    });

  assert.equal(install().status, 0);
  const edited = path.join(project, '.cline', 'rules', 'general', 'code-quality.md');
  fs.appendFileSync(edited, '\nLOCAL EDIT\n');

  const again = install();
  assert.equal(again.status, 0, `${again.stdout}\n${again.stderr}`);
  assert.match(again.stdout, /content: kept \d+ locally modified file/);
  assert.match(again.stdout, /code-quality\.md/);
  // One physical file must be reported ONCE: the installer used to count the
  // same edit under two path spellings (.cline/rules/… and rules\…).
  const mentions = (again.stdout.match(/code-quality\.md/g) || []).length;
  assert.equal(mentions, 1, `the preserved file must be reported once: ${mentions}`);
  assert.match(fs.readFileSync(edited, 'utf8'), /LOCAL EDIT/);
});

test('reinstall restores a layer directory that was removed by hand', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-restore-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const install = () =>
    spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
      cwd: ROOT,
      env: envFor(tmp),
      encoding: 'utf8',
    });

  assert.equal(install().status, 0);
  fs.rmSync(path.join(project, '.cline', 'checklists'), { recursive: true, force: true });

  const again = install();
  assert.equal(again.status, 0, `${again.stdout}\n${again.stderr}`);
  assert.ok(fs.existsSync(path.join(project, '.cline', 'checklists')));
});

test('both scope performs global baseline then project integration', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-both-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`, '--both'], {
    cwd: ROOT,
    env: envFor(tmp),
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.ok(fs.existsSync(path.join(tmp, '.cline', 'agent-version.json')));
  assert.ok(fs.existsSync(path.join(project, '.cline', 'agent-version.json')));
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(tmp, '.cline', 'agent-version.json'))).installationScope,
    'global',
  );
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(project, '.cline', 'agent-version.json')))
      .installationScope,
    'project',
  );
});

test('project install provisions the project agent registry for the installed agent', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-registry-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
    cwd: ROOT,
    env: envFor(tmp),
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  // The registry is a project record, kept with the agent that registered it.
  const registryFile = path.join(project, '.cline', 'config', 'agent-registry-v1.json');
  const registry = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
  assert.equal(registry.version, 1);
  assert.deepEqual(
    registry.agents.map((agent) => agent.id),
    ['cline'],
  );
  assert.equal(registry.agents[0].execution.adapterId, 'cline');
  assert.equal(registry.agents[0].detection.detectorId, 'executable:cline');
  assert.equal(registry.agents[0].readinessId, 'cline-readiness');
  assert.equal(registry.fallbackPolicy.enabled, false);
  assert.match(r.stdout, /agent "cline" registered for this project: \.cline\/config/);
  // The entry the installer writes must satisfy the Agent Contract that reads it.
  const agentContract = require(path.join(ROOT, 'scripts', 'agent-contract.js'));
  const descriptor = agentContract.createDescriptor(registry.agents[0]);
  assert.equal(agentContract.validateDescriptor(descriptor).status, 'PASS');
  assert.deepEqual(descriptor.capabilities.actions, ['implement', 'verify', 'rework']);
});

test('project install appends only a missing agent and preserves the rest of the registry', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-registry-merge-'));
  const project = path.join(tmp, 'project');
  // Seeded at the PRE-migration path on purpose: this is the case that proves an
  // existing host's registry is adopted, not replaced by an empty one.
  fs.mkdirSync(path.join(project, '.cline', 'config'), { recursive: true });
  const existing = {
    version: 1,
    agents: [
      {
        id: 'primary',
        role: 'primary',
        enabled: true,
        capabilities: ['implement'],
        health: { status: 'unknown' },
      },
    ],
    fallbackPolicy: { enabled: true, statusesAllowed: ['unknown'] },
  };
  const legacyFile = path.join(project, '.cline', 'config', 'agent-registry-v1.json');
  const file = path.join(project, '.cline', 'config', 'agent-registry-v1.json');
  fs.writeFileSync(legacyFile, JSON.stringify(existing, null, 2) + '\n');
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
    cwd: ROOT,
    env: envFor(tmp),
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  // The legacy file is left on disk; the canonical copy is what the install writes.
  assert.equal(fs.existsSync(legacyFile), true, 'the pre-migration file must not be deleted');
  const registry = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(
    registry.agents.map((agent) => agent.id),
    ['primary', 'cline'],
  );
  assert.deepEqual(registry.agents[0], existing.agents[0]);
  assert.deepEqual(registry.fallbackPolicy, existing.fallbackPolicy);
  assert.match(r.stdout, /agent "cline" appended to \.cline\/config/);
  // Idempotent: a second install recognises the entry and rewrites nothing.
  const again = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
    cwd: ROOT,
    env: envFor(tmp),
    encoding: 'utf8',
  });
  assert.equal(again.status, 0, `${again.stdout}\n${again.stderr}`);
  assert.match(again.stdout, /agent "cline" is already registered in \.cline\/config/);
  assert.equal(fs.readFileSync(file, 'utf8'), JSON.stringify(registry, null, 2) + '\n');
});

test('project install leaves a file that is not an agent registry untouched', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-registry-invalid-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(path.join(project, '.cline', 'config'), { recursive: true });
  const file = path.join(project, '.cline', 'config', 'agent-registry-v1.json');
  const untouched = JSON.stringify({ version: 1, agents: { primary: true } }, null, 2) + '\n';
  fs.writeFileSync(file, untouched);
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
    cwd: ROOT,
    env: envFor(tmp),
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.equal(fs.readFileSync(file, 'utf8'), untouched);
  assert.match(r.stdout, /is not a FAIF agent registry/);
});

test('global install never writes project state', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-global-clean-'));
  const r = spawnSync(process.execPath, [INSTALL, 'cline', '--global'], {
    cwd: ROOT,
    env: envFor(tmp),
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.equal(fs.existsSync(path.join(tmp, '.cline', 'config', 'agent-registry-v1.json')), false);
  assert.equal(/registered for this project/.test(r.stdout), false);
});

// ── Ownership: a human edit is never silently overwritten ──────────────────
//
// Each case is asserted from the FILE, not from the installer's log, so an
// install that reports the right thing while writing the wrong thing still fails.

test('stateOf separates an absent file from a present but unstamped one', () => {
  const pc = require(path.join(ROOT, 'scripts', 'project-content.js'));
  const own = require(path.join(ROOT, 'scripts', 'ownership.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-stateof-'));
  const file = path.join(dir, 'x.md');
  assert.equal(
    pc.stateOf(file, undefined),
    'MISSING',
    'an absent file must be MISSING so an install writes it',
  );
  fs.writeFileSync(file, 'x');
  assert.equal(
    pc.stateOf(file, undefined),
    'UNKNOWN',
    'a present, unstamped file belongs to a human',
  );
  const hash = own.hashFile(file);
  assert.equal(pc.stateOf(file, hash), 'UNCHANGED');
  fs.writeFileSync(file, 'edited');
  assert.equal(pc.stateOf(file, hash), 'MODIFIED');
  fs.rmSync(dir, { recursive: true, force: true });
});

// The three subtests go through `await t.test`: a parent that returns before its
// subtests finish has them cancelled ("test did not finish before its parent"),
// which Node 22 did — Node 24 only let them win the race against this body.
test('faif install and faif agent commands form the documented project flow', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-cli-'));
  const project = path.join(tmp, 'project');

  // ── Ownership, one directory ────────────────────────────────────────────────
  // The agent's directory is the only copy. What must survive a reinstall is the
  // EDIT, not a second tree: these cover that the install never overwrites a file
  // the project changed, and that it keeps noticing across repeated runs.

  const RUNTIME_RULE = (host) => path.join(host, '.cline', 'rules', 'general', 'general.md');

  await t.test('an edit inside the agent directory survives repeated reinstalls', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-own-keep-'));
    const project = path.join(tmp, 'project');
    fs.mkdirSync(project, { recursive: true });
    const env = { ...process.env, CLINE_HOME: path.join(tmp, '.cline') };
    const run = () =>
      spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
        cwd: ROOT,
        env,
        encoding: 'utf8',
      });
    assert.equal(run().status, 0);

    // The agent edits the file it actually reads.
    fs.appendFileSync(RUNTIME_RULE(project), '\n<!-- house rule -->\n');
    for (let i = 0; i < 3; i++) {
      const r = run();
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.ok(
        fs.readFileSync(RUNTIME_RULE(project), 'utf8').includes('house rule'),
        `reinstall ${i + 1} must not overwrite a project edit`,
      );
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  await t.test('the manifest records the FRAMEWORK hash, so a project edit stays visible', () => {
    // Regression: stamping the hash of whatever is ON DISK makes a preserved edit
    // look unchanged on the very next run, and the protection goes blind exactly
    // one reinstall after it first saved the file.
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-own-hash-'));
    const project = path.join(tmp, 'project');
    fs.mkdirSync(project, { recursive: true });
    const env = { ...process.env, CLINE_HOME: path.join(tmp, '.cline') };
    const run = () =>
      spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
        cwd: ROOT,
        env,
        encoding: 'utf8',
      });
    assert.equal(run().status, 0);
    fs.appendFileSync(RUNTIME_RULE(project), '\n<!-- edit -->\n');
    assert.equal(run().status, 0);

    const own = require(path.join(ROOT, 'scripts', 'ownership.js'));
    const manifest = JSON.parse(
      fs.readFileSync(path.join(project, '.cline', 'agent-ownership.json'), 'utf8'),
    );
    const recorded = manifest.layers.rules['general/general.md'];
    assert.equal(
      recorded,
      own.hashFile(path.join(ROOT, 'rules', 'general', 'general.md')),
      'the manifest must describe the framework copy',
    );
    assert.notEqual(
      recorded,
      own.hashFile(RUNTIME_RULE(project)),
      'and must NOT describe the edited file on disk',
    );
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  await t.test('doctor names the project edits and still passes', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-own-doc-'));
    const project = path.join(tmp, 'project');
    fs.mkdirSync(project, { recursive: true });
    const env = { ...process.env, CLINE_HOME: path.join(tmp, '.cline') };
    const run = () =>
      spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], {
        cwd: ROOT,
        env,
        encoding: 'utf8',
      });
    assert.equal(run().status, 0);

    const clean = spawnSync(
      process.execPath,
      [path.join(ROOT, 'scripts', 'doctor.js'), path.join(project, '.cline')],
      { encoding: 'utf8' },
    );
    assert.match(clean.stdout, /local edits: none/);

    fs.appendFileSync(RUNTIME_RULE(project), '\n<!-- edit -->\n');
    assert.equal(run().status, 0);
    const dirty = spawnSync(
      process.execPath,
      [path.join(ROOT, 'scripts', 'doctor.js'), path.join(project, '.cline')],
      { encoding: 'utf8' },
    );
    assert.match(dirty.stdout, /local edits: 1 file\(s\)/);
    assert.match(dirty.stdout, /rules\/general\/general\.md/);
    // A project edit is a supported state, not a damaged install.
    assert.equal(dirty.status, 0, dirty.stdout);
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  fs.mkdirSync(project, { recursive: true });
  const cli = path.join(ROOT, 'scripts', 'faif-cli.js');
  const spawn = (args, env = {}) =>
    spawnSync(process.execPath, [cli, ...args], {
      cwd: ROOT,
      env: { ...process.env, ...env },
      encoding: 'utf8',
    });
  const install = spawn(['install', 'cline', `--cwd=${project}`], envFor(tmp));
  assert.equal(install.status, 0, `${install.stdout}\n${install.stderr}`);
  assert.match(install.stdout, /agent "cline" registered for this project/);
  assert.match(spawn(['agent', 'list', `--project=${project}`]).stdout, /^cline\t/m);
  const use = spawn(['agent', 'use', 'cline', `--project=${project}`]);
  assert.equal(use.status, 0, use.stderr);
  assert.match(use.stdout, /Active agent: cline/);
  assert.match(spawn(['agent', 'current', `--project=${project}`]).stdout, /Active agent: cline/);
  // Readiness is scoped to the requested agent; Cline is handoff-first, so no
  // host-owned command is required for it to be usable in the IDE.
  const report = JSON.parse(
    spawn(['agent-readiness', `--project=${project}`, '--agent', 'cline'], {
      FAIF_HOST_AGENT_COMMAND: '',
    }).stdout,
  );
  assert.equal(report.requestedAgent, 'cline');
  assert.equal(report.agent.executionMode, 'handoff');
  assert.equal(report.hostCommandRequired, false);
  assert.equal(report.invokesAgent, false);
});
