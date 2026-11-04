// scripts/test/modules/real-validators.test.js
// Tests extracted from the monolith scripts/test/run-tests.js:
//  - real repo stays green (validator gates on the real repo)
//  - detect-context tests
// Zero-dependency, built on Node's built-in `node:test`.

const {
  assert,
  fs,
  path,
  test,
  ROOT,
  SCRIPTS,
  run,
  runServer,
  httpGet,
  makeTmp,
  fixtureScript,
  spawnSync,
  node,
} = require('./helpers.js');

// ------------------------------------------------- real repo stays green

test('fmcheck passes on the repo', () => {
  const r = run('fmcheck.js');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /bad fm: 0/);
});

test('yamlcheck passes on the repo', () => {
  const r = run('yamlcheck.js');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /missing: 0/);
});

test('refscheck resolves all includes (root layout)', () => {
  const r = run('refscheck.js', ['.', 'root']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: all trigger includes and persona bindings resolve\./);
});

test('refscheck cline layout resolves on the repo root', () => {
  const r = run('refscheck.js', ['.', 'cline']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: all trigger includes and persona bindings resolve\./);
});

test('refscheck validates persona bindings on the real repo', () => {
  const r = run('refscheck.js', ['.', 'root']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /persona bindings checked: 19/);
});

test('simcheck passes on the repo', () => {
  const r = run('simcheck.js');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: no stubs, lazy frontmatter, boilerplate or duplicates/);
});

test('scan-contract passes on the repo', () => {
  const r = run('scan-contract.js');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK: \d+ skills carry every CONTRACT section/);
});

test('scan-contract exits 1 on a skill missing CONTRACT sections', () => {
  const tmp = makeTmp();
  fixtureScript(tmp, 'scan-contract.js');
  fs.mkdirSync(path.join(tmp, 'skills', 'react'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'skills', 'react', 'thin.md'),
    '# Thin\n\nSome body text only.\n',
  );
  const r = spawnSync(node, [path.join(tmp, 'scripts', 'scan-contract.js')], {
    cwd: tmp,
    encoding: 'utf8',
  });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /react\/thin\.md/);
});

test('count.js --check passes on the repo', () => {
  const r = run('count.js', ['--check']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /in sync with disk/);
});

test('count.js --count-only is read-only and succeeds', () => {
  const manifestBefore = fs.readFileSync(path.join(ROOT, 'MANIFEST.json'), 'utf8');
  const readmeBefore = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const r = run('count.js', ['--count-only']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(
    fs.readFileSync(path.join(ROOT, 'MANIFEST.json'), 'utf8'),
    manifestBefore,
    '--count-only must not write MANIFEST.json',
  );
  assert.equal(
    fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8'),
    readmeBefore,
    '--count-only must not write README.md',
  );
});

test('validate-parallel passes on the repo', () => {
  const r = run('validate-parallel.js', ['--check']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /All validators passed/);
});

test('npm run validate is the canonical superset of validate:fast', () => {
  // The release gate and the local gate used to be two hand-kept lists with a
  // parity claim in a comment and no check behind it. `validate` is canonical
  // (decision D1): it must run every validator `validate:fast` runs, and may
  // add only the linters that need node_modules.
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const source = fs.readFileSync(path.join(SCRIPTS, 'validate-parallel.js'), 'utf8');
  const entries = [
    ...source.matchAll(/\{\s*name: '([^']+)',\s*script: '([^']+)',\s*args: (\[[^\]]*\])/g),
  ].map(([, name, script, argsRaw]) => ({
    name,
    script,
    args: [...argsRaw.matchAll(/'([^']*)'/g)].map((m) => m[1]),
  }));
  assert.ok(entries.length >= 16, `expected the full validator set, parsed ${entries.length}`);

  const steps = pkg.scripts.validate.split('&&').map((s) => s.trim());
  const stepOf = (entry) => ['node', `scripts/${entry.script}`, ...entry.args].join(' ');

  for (const entry of entries) {
    assert.ok(
      steps.includes(stepOf(entry)),
      `npm run validate must run ${entry.name}: missing "${stepOf(entry)}"`,
    );
  }

  const linters = new Set([
    'node scripts/lint-eslint.js',
    'node scripts/lint-stylelint.js',
    'node scripts/format-check.js',
    'node scripts/consistency-check.js',
  ]);
  const extra = steps.filter((step) => !entries.some((entry) => stepOf(entry) === step));
  assert.deepEqual(
    extra.slice().sort(),
    [...linters].sort(),
    'validate may only add the linter steps on top of validate:fast',
  );
  assert.equal(new Set(steps).size, steps.length, 'no validator may run twice');
});

test('build-coverage.js generates an HTML dashboard', () => {
  const r = run('build-coverage.js');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /coverage dashboard written/);
  assert.match(r.stdout, /skills: \d+/);
  assert.match(r.stdout, /triggers: 24/);
  assert.match(r.stdout, /0 orphans/);
  const outPath = path.join(ROOT, 'docs', 'coverage-report.html');
  assert.ok(fs.existsSync(outPath), 'dashboard HTML not written');
  const html = fs.readFileSync(outPath, 'utf8');
  assert.match(html, /<title>Frontend AI Framework — Coverage Dashboard<\/title>/);
});

test('dev.js starts an HTTP server and serves the coverage dashboard', async () => {
  const port = 31000 + (process.pid % 20000);
  const server = runServer('dev.js', {
    PORT: String(port),
    FAIF_NO_OPEN_BROWSER: '1',
  });
  try {
    const deadline = Date.now() + 15000;
    let res = null;
    let lastError = null;
    while (Date.now() < deadline) {
      if (server.exitCode !== null) {
        assert.fail(`dev.js exited before listening (exit code ${server.exitCode})`);
      }
      try {
        res = await httpGet(`http://127.0.0.1:${port}/`);
        break;
      } catch (err) {
        lastError = err;
        await new Promise((r) => setTimeout(r, 150));
      }
    }
    assert.ok(res, `dev.js did not start listening within 15000ms: ${lastError && lastError.code}`);
    assert.equal(
      server.exitCode,
      null,
      `dev.js is not the process serving :${port} (exit code ${server.exitCode})`,
    );
    assert.equal(res.status, 200);
    assert.match(res.body, /Coverage Dashboard/);
    assert.match(res.body, /skills/);
  } finally {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch (_) {}
    server.kill('SIGTERM');
  }
});

// ------------------------------------------------------------ detect-context

test('detect-context exits 1 when no context/ directory exists', () => {
  const tmp = makeTmp();
  const r = spawnSync(node, [path.join(SCRIPTS, 'detect-context.js'), tmp], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /No context\/ directory found/);
});

test('detect-context detects stack from a fixture project', () => {
  const tmp = makeTmp();
  const ctxDir = path.join(tmp, 'context');
  fs.mkdirSync(ctxDir, { recursive: true });

  fs.writeFileSync(
    path.join(ctxDir, 'stack.md'),
    [
      '# Stack Context\n',
      '\n',
      '| Area               | Value                                          |\n',
      '| ------------------ | ---------------------------------------------- |\n',
      '| Framework          | e.g. Next.js 15 App Router / Vite + React 19   |\n',
      '| Language           | e.g. TypeScript 5.x (strict)                   |\n',
      '| Styling            | e.g. Tailwind / CSS Modules + SCSS             |\n',
      '| Testing            | e.g. Vitest + Testing Library + Playwright     |\n',
      '| Package manager    | e.g. pnpm                                       |\n',
      '| Runtime / target   | e.g. Node 22, modern browsers                  |\n',
      '\n',
    ].join('\n'),
  );

  fs.writeFileSync(
    path.join(tmp, 'package.json'),
    JSON.stringify(
      {
        name: 'test-project',
        version: '1.0.0',
        dependencies: {
          next: '15.0.0',
          react: '19.0.0',
          zustand: '5.0.0',
          zod: '4.0.0',
        },
        devDependencies: { typescript: '5.7.0', vitest: '4.0.0' },
      },
      null,
      2,
    ),
  );

  fs.writeFileSync(path.join(tmp, 'package-lock.json'), '{}');

  const r = spawnSync(node, [path.join(SCRIPTS, 'detect-context.js'), tmp], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);

  const updated = fs.readFileSync(path.join(ctxDir, 'stack.md'), 'utf8');
  assert.doesNotMatch(
    updated,
    /\| Framework\s*\| e\.g\./,
    'Framework placeholder must be replaced by detection',
  );
  assert.match(updated, /Next\.js/, 'should detect Next.js');
  assert.match(updated, /React 19/, 'should detect React 19');
  assert.match(updated, /TypeScript/, 'should detect TypeScript');
  assert.match(updated, /Vitest/, 'should detect Vitest');
  assert.match(updated, /npm/, 'should detect npm from lockfile');
});

test('detect-context --deep appends idempotent auto-detected sections', () => {
  const tmp = makeTmp();
  const ctxDir = path.join(tmp, 'context');
  fs.mkdirSync(ctxDir, { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'package.json'),
    JSON.stringify(
      {
        name: 'deep-project',
        version: '1.0.0',
        scripts: { test: 'vitest run', lint: 'eslint .' },
        dependencies: { react: '19.0.0' },
      },
      null,
      2,
    ),
  );
  fs.writeFileSync(
    path.join(tmp, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { strict: true, paths: { '@/*': ['./src/*'] } },
    }),
  );
  fs.writeFileSync(path.join(tmp, 'eslint.config.js'), 'export default [];\n');
  fs.mkdirSync(path.join(tmp, 'src', 'components'), { recursive: true });

  // minimal context templates mirroring the framework's structure
  fs.writeFileSync(
    path.join(ctxDir, 'stack.md'),
    '# Stack Context\n\n| Area | Value |\n| --- | --- |\n| Framework | e.g. |\n',
  );
  fs.writeFileSync(
    path.join(ctxDir, 'folder-structure.md'),
    '# Folder Structure Context\n\n## Fill-in template\n\n```txt\n<root>/\n```\n',
  );
  fs.writeFileSync(
    path.join(ctxDir, 'conventions.md'),
    '# Project Conventions\n\n## Fill-in template\n\n- Naming — TBD.\n',
  );

  const r = spawnSync(node, [path.join(SCRIPTS, 'detect-context.js'), tmp, '--deep'], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);

  const folders = fs.readFileSync(path.join(ctxDir, 'folder-structure.md'), 'utf8');
  assert.match(folders, /## Auto-detected/, 'folder-structure should gain the section');
  assert.match(folders, /src\/components\//, 'should list src subdirectories');

  const conventions = fs.readFileSync(path.join(ctxDir, 'conventions.md'), 'utf8');
  assert.match(conventions, /## Auto-detected/, 'conventions should gain the section');
  assert.match(conventions, /strict mode.*on/, 'should detect tsconfig strict');
  assert.match(conventions, /@\/\*/, 'should detect path aliases');
  assert.match(conventions, /ESLint/, 'should detect eslint config');
  assert.match(conventions, /npm run lint/, 'should list quality scripts');

  // idempotency: a second --deep run must not duplicate the section
  const r2 = spawnSync(node, [path.join(SCRIPTS, 'detect-context.js'), tmp, '--deep'], {
    encoding: 'utf8',
  });
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  const folders2 = fs.readFileSync(path.join(ctxDir, 'folder-structure.md'), 'utf8');
  assert.equal(
    folders2.match(/## Auto-detected/g).length,
    1,
    'section must not be duplicated on re-run',
  );
  // human content above the section must survive
  assert.match(folders2, /## Fill-in template/, 'original content preserved');
});

test('detect-context --deep flags stale stack facts as CONFLICTS (P3 bad-data guard)', () => {
  const tmp = makeTmp();
  const ctxDir = path.join(tmp, 'context');
  fs.mkdirSync(ctxDir, { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'package.json'),
    JSON.stringify({ name: 't', version: '1.0.0', dependencies: { vue: '3.4.0' } }, null, 2),
  );
  fs.writeFileSync(
    path.join(ctxDir, 'stack.md'),
    '| Framework | React 18 | confirmed from: user |\n| Language | TypeScript | confirmed from: user |\n',
  );

  const r = spawnSync(node, [path.join(SCRIPTS, 'detect-context.js'), tmp, '--deep'], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const after = fs.readFileSync(path.join(ctxDir, 'stack.md'), 'utf8');
  assert.match(after, /CONFLICTS with package\.json/, 'stale framework fact should be flagged');
  assert.match(r.stdout, /stale — claims/, 'conflict detail should be printed');
  // the human source note is preserved, the flag is appended to it
  assert.match(after, /confirmed from: user/, 'original source cell preserved');
});
