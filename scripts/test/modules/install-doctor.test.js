// scripts/test/modules/install-doctor.test.js
// Tests extracted from the monolith scripts/test/run-tests.js:
//  - install/doctor: install-agent for cline and cursor, doctor verification
// Zero-dependency, built on Node's built-in `node:test`.

const {
  assert,
  fs,
  path,
  test,
  ROOT,
  SCRIPTS,
  makeTmp,
  run,
  spawnSync,
  node,
} = require('./helpers.js');

function isolatedHomeEnv(tmp) {
  const home = path.join(tmp, 'home');
  return { ...process.env, HOME: home, USERPROFILE: home };
}

// ---------------------------------------------------------------- install/doctor

test('install-agent installs a cline copy with a stamp, doctor passes on it', () => {
  const tmp = makeTmp();
  const r = run('install-agent.js', ['cline', tmp], {
    env: isolatedHomeEnv(tmp),
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /installed \d+ files/);
  const stamp = path.join(tmp, '.cline', 'agent-version.json');
  assert.ok(fs.existsSync(stamp), 'stamp not written');
  const doctor = run('doctor.js', [path.join(tmp, '.cline')]);
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /OK: install matches/);
});

test('install-agent installs a zcode copy with a stamp, doctor passes on it', () => {
  const tmp = makeTmp();
  const r = run('install-agent.js', ['zcode', tmp], {
    env: isolatedHomeEnv(tmp),
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /installed \d+ files/);
  const stamp = path.join(tmp, '.zcode', 'agent-version.json');
  assert.ok(fs.existsSync(stamp), 'stamp not written');
  const stampJson = JSON.parse(fs.readFileSync(stamp, 'utf8'));
  assert.equal(stampJson.adapter, 'zcode');
  assert.equal(stampJson.installationScope, 'project');
  // Skills are delivered as a native export, not a raw layer copy. The stamp
  // used to say `skillsInstalled: false` here — next to a full skills
  // directory — because it only asked whether the raw layer was skipped.
  const skillsDir = path.join(tmp, '.zcode', 'skills');
  assert.equal(stampJson.skillsInstalled, true);
  assert.equal(stampJson.skillsMarked, true);
  // Relative to the stamp: a project stamp may be committed with the project.
  assert.equal(stampJson.skillsTarget, 'skills');
  assert.ok(stampJson.skillsExported > 0, 'the stamp must count the exported skills');
  assert.ok(fs.existsSync(skillsDir), '.zcode/skills not exported');
  const skillDirs = fs
    .readdirSync(skillsDir)
    .filter((d) => fs.existsSync(path.join(skillsDir, d, 'SKILL.md')));
  assert.ok(skillDirs.length > 0, 'expected exported skills');
  // The bootstrap lands at the project root and is created when absent.
  assert.ok(fs.existsSync(path.join(tmp, 'AGENTS.md')), 'AGENTS.md bootstrap not written');
  const doctor = run('doctor.js', [path.join(tmp, '.zcode')], { env: isolatedHomeEnv(tmp) });
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /OK: install matches/);
  assert.match(
    doctor.stdout,
    /skills export: \d+ unit\(s\) in .*\.zcode[\\/]skills \(tier: all\) — 0 missing, 0 stale/,
  );
});

// --- the skills export against the catalog --------------------------------

function installZcodeProject(tmp) {
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const r = run('install-agent.js', ['zcode', project], { env: isolatedHomeEnv(tmp) });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return { project, adapterDir: path.join(project, '.zcode') };
}

function addMarkedSkill(skillsDir, name) {
  fs.mkdirSync(path.join(skillsDir, name), { recursive: true });
  fs.writeFileSync(
    path.join(skillsDir, name, 'SKILL.md'),
    '---\nname: ' +
      name +
      '\ndescription: "fixture"\n---\n\n<!-- faif-export: fixture -->\n# fixture\n',
  );
}

test('doctor reports a catalog skill that the export is missing', () => {
  const tmp = makeTmp();
  const { adapterDir } = installZcodeProject(tmp);
  // error-handling is a core skill of the catalog; its export unit is a plain directory.
  fs.rmSync(path.join(adapterDir, 'skills', 'error-handling'), { recursive: true, force: true });
  const doctor = run('doctor.js', [adapterDir], { env: isolatedHomeEnv(tmp) });
  assert.equal(doctor.status, 1, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /— 1 missing, 0 stale/);
  assert.match(
    doctor.stdout,
    /skills export: 1 skill\(s\) of the catalog are not exported \(javascript\/error-handling\) — reinstall/,
  );
});

test('doctor reports an exported skill the framework no longer has', () => {
  const tmp = makeTmp();
  const { adapterDir } = installZcodeProject(tmp);
  addMarkedSkill(path.join(adapterDir, 'skills'), 'zzz-removed-skill');
  const doctor = run('doctor.js', [adapterDir], { env: isolatedHomeEnv(tmp) });
  assert.equal(doctor.status, 1, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /— 0 missing, 1 stale/);
  assert.match(
    doctor.stdout,
    /1 exported skill\(s\) are no longer in the framework \(zzz-removed-skill\)/,
  );
});

test('doctor leaves a user-authored skill in the export root out of the comparison', () => {
  const tmp = makeTmp();
  const { adapterDir } = installZcodeProject(tmp);
  // Same shape as an exported skill, but not marked: the user's own.
  fs.mkdirSync(path.join(adapterDir, 'skills', 'my-own-skill'), { recursive: true });
  fs.writeFileSync(path.join(adapterDir, 'skills', 'my-own-skill', 'SKILL.md'), '# mine\n');
  const doctor = run('doctor.js', [adapterDir], { env: isolatedHomeEnv(tmp) });
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /0 missing, 0 stale/);
});

test('doctor names the skills a global export of the same adapter shadows', () => {
  const tmp = makeTmp();
  const global = run('install-agent.js', ['zcode', '--global'], { env: isolatedHomeEnv(tmp) });
  assert.equal(global.status, 0, global.stdout + global.stderr);
  const { adapterDir } = installZcodeProject(tmp);
  const doctor = run('doctor.js', [adapterDir], { env: isolatedHomeEnv(tmp) });
  // Informational: two valid installs, one of them simply repeated.
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /skills also installed globally: \d+ skill\(s\) exist in both/);
});

test('a Cline global export is stamped but not compared — it carries no marker', () => {
  const tmp = makeTmp();
  const r = spawnSync(node, [path.join(SCRIPTS, 'install-agent.js'), 'cline', '--global'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, CLINE_HOME: tmp },
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const stamp = JSON.parse(fs.readFileSync(path.join(tmp, 'agent-version.json'), 'utf8'));
  assert.equal(stamp.skillsInstalled, true);
  assert.equal(stamp.skillsMarked, false);
  const doctor = run('doctor.js', [tmp]);
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /this exporter writes no marker, the catalog is not compared/);
});

test('zcode install never overwrites a pre-existing AGENTS.md', () => {
  const tmp = makeTmp();
  const rules = '# AGENTS.md\n\nПрод-деплой только после явного «да».\n';
  fs.writeFileSync(path.join(tmp, 'AGENTS.md'), rules);
  const r = run('install-agent.js', ['zcode', tmp], {
    env: isolatedHomeEnv(tmp),
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(
    fs.readFileSync(path.join(tmp, 'AGENTS.md'), 'utf8'),
    rules,
    'existing AGENTS.md must stay byte-identical',
  );
});

test('global cline install copies only Cline-native layers (rules, workflows)', () => {
  const tmp = makeTmp();
  const r = spawnSync(node, [path.join(SCRIPTS, 'install-agent.js'), 'cline', '--global'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, CLINE_HOME: tmp },
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(fs.existsSync(path.join(tmp, 'rules')), 'rules/ not installed');
  assert.ok(fs.existsSync(path.join(tmp, 'workflows')), 'workflows/ not installed');
  assert.ok(fs.existsSync(path.join(tmp, 'skills')), 'skills/ not exported');
  assert.ok(fs.existsSync(path.join(tmp, 'agent-version.json')), 'stamp not written');
  // layers Cline does not consume globally must stay out
  for (const absent of [
    'context',
    'triggers',
    'personas',
    'standards',
    'playbooks',
    'checklists',
    'prompts',
  ]) {
    assert.ok(
      !fs.existsSync(path.join(tmp, absent)),
      `${absent}/ should not be installed globally`,
    );
  }
  // regression: global bootstrap must land in <home>/rules/, not in the cwd
  const bootstrapFile = path.join(tmp, 'rules', '00-faif-runtime.md');
  assert.ok(fs.existsSync(bootstrapFile), 'global runtime bootstrap missing from rules/');
  assert.match(
    fs.readFileSync(bootstrapFile, 'utf8'),
    /runtime\/scripts\/context-engine\.js/,
    'global bootstrap must reference the copied runtime/',
  );
  const doctor = run('doctor.js', [tmp]);
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /OK: install matches/);
  // regression: reinstall over an existing home must not drift — a bootstrap
  // already present at copy time used to inflate the stamped rules count
  const r2 = spawnSync(node, [path.join(SCRIPTS, 'install-agent.js'), 'cline', '--global'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, CLINE_HOME: tmp },
  });
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  const doctor2 = run('doctor.js', [tmp]);
  assert.equal(doctor2.status, 0, doctor2.stdout + doctor2.stderr);
  assert.match(doctor2.stdout, /OK: install matches/);
});

test('install-agent installs a cursor copy with native skills, doctor passes on it', () => {
  const tmp = makeTmp();
  const r = run('install-agent.js', ['cursor', tmp], {
    env: isolatedHomeEnv(tmp),
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /installed \d+ files/);
  assert.ok(fs.existsSync(path.join(tmp, '.cursor', 'agent-version.json')), 'stamp not written');
  assert.ok(
    fs.existsSync(path.join(tmp, '.cursor', 'rules', '00-faif-runtime.mdc')),
    'runtime bootstrap missing',
  );
  // Cursor never reads raw .md skills: the layer is not copied, the native
  // Agent Skills export is (<category>/<slug>/SKILL.md with name == folder).
  // Use an existing skill: ui-review under ui/ category.
  const skillFile = path.join(tmp, '.cursor', 'skills', 'ui', 'ui-review', 'SKILL.md');
  assert.ok(fs.existsSync(skillFile), 'native cursor skill missing');
  const doctor = run('doctor.js', [path.join(tmp, '.cursor')]);
  assert.equal(doctor.status, 0, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /OK: install matches/);
});

test('doctor exits 1 when an installed file is deleted after install', () => {
  const tmp = makeTmp();
  const r = run('install-agent.js', ['cline', tmp], {
    env: isolatedHomeEnv(tmp),
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  // remove a file from a scanned directory to cause drift
  const rulesDir = path.join(tmp, '.cline', 'rules');
  let files = [];
  if (fs.existsSync(rulesDir)) {
    files = fs.readdirSync(rulesDir).filter((f) => f.endsWith('.md'));
  }
  if (files.length >= 2) {
    const candidate = files.find((f) => f !== '00-faif-runtime.md') || files[0];
    fs.unlinkSync(path.join(rulesDir, candidate));
  } else {
    // fall back to any other layer
    const layers = [
      'policies',
      'triggers',
      'context',
      'commands',
      'standards',
      'personas',
      'playbooks',
      'templates',
      'snippets',
      'checklists',
      'examples',
      'prompts',
      'docs',
      'adapters',
    ];
    for (const layer of layers) {
      const dir = path.join(tmp, '.cline', layer);
      if (fs.existsSync(dir)) {
        files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
        if (files.length >= 1) {
          fs.unlinkSync(path.join(dir, files[0]));
          break;
        }
      }
    }
  }
  const doctor = run('doctor.js', [path.join(tmp, '.cline')]);
  assert.equal(doctor.status, 1, doctor.stdout + doctor.stderr);
  assert.match(doctor.stdout, /DRIFT DETECTED/);
});

test('install-agent rejects an unknown agent', () => {
  const r = run('install-agent.js', ['not-an-agent']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /unknown agent/);
});

test('install-agent --help prints usage without installing', () => {
  const tmp = makeTmp();
  const r = run('install-agent.js', ['--help'], { env: isolatedHomeEnv(tmp) });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Usage: node install-agent\.js/);
  assert.ok(
    !fs.existsSync(path.join(tmp, '.cline', 'agent-version.json')),
    'help must not write a stamp',
  );
});

test('doctor exits 1 when no stamp exists', () => {
  const tmp = makeTmp();
  const r = run('doctor.js', [tmp]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /no agent-version\.json found/);
});

test('doctor notes a stale install when stamp.framework is behind the repo version', () => {
  const tmp = makeTmp();
  fs.mkdirSync(path.join(tmp, 'rules'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'rules', 'a.md'), '# A\n');
  fs.writeFileSync(
    path.join(tmp, 'agent-version.json'),
    JSON.stringify({
      framework: '0.0.1',
      adapter: 'cline',
      installedAt: '2026-01-01',
      layers: { rules: 1 },
    }),
  );
  const r = run('doctor.js', [tmp]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /NOTE: installed framework 0\.0\.1/);
});
