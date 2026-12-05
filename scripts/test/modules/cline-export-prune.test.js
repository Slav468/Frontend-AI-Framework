// scripts/test/modules/cline-export-prune.test.js
// The Cline exporter's --prune used to delete ANY directory in the target that
// the current export set did not contain — including the user's own skills in
// ~/.cline/skills. Now it deletes only directories whose SKILL.md carries the
// faif-export marker, and every export writes that marker. Zero-dependency,
// built on Node's built-in `node:test`.
const { assert, fs, fixtureScript, makeTmp, path, spawnSync, test } = require('./helpers.js');

const EXPORTER = 'export-to-cline.js';

function runExport(tmp, env) {
  return spawnSync(process.execPath, [path.join(tmp, 'scripts', EXPORTER), '--global', '--prune'], {
    cwd: tmp,
    encoding: 'utf8',
    env: { ...process.env, CLINE_HOME: path.join(tmp, 'cline-home'), ...env },
  });
}

function fixtureRepo(tmp) {
  // The exporter reads skills/ from the repo it runs in, so run it against a
  // minimal fixture repository: fixtureScript copies the script plus its local
  // requires into <tmp>/scripts, and one fixture skill sits in <tmp>/skills/.
  fs.mkdirSync(path.join(tmp, 'skills', 'demo'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'skills', 'demo', 'demo-skill.md'),
    '---\nname: Demo Skill\ndescription: "A fixture skill used by tests."\ntier: core\n---\n\n# Demo\n\nBody.\n',
  );
  fixtureScript(tmp, EXPORTER);
}

test('the cline export writes the faif-export marker into every SKILL.md', () => {
  const tmp = makeTmp();
  fixtureRepo(tmp);
  const r = runExport(tmp);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const skill = path.join(tmp, 'cline-home', 'skills', 'demo-skill', 'SKILL.md');
  assert.ok(fs.existsSync(skill), 'the fixture skill was not exported');
  assert.match(fs.readFileSync(skill, 'utf8'), /faif-export:/);
});

test('prune deletes a stale marked dir and keeps the user unmarked one', () => {
  const tmp = makeTmp();
  fixtureRepo(tmp);
  const skills = path.join(tmp, 'cline-home', 'skills');
  fs.mkdirSync(path.join(skills, 'stale-faif'), { recursive: true });
  fs.writeFileSync(
    path.join(skills, 'stale-faif', 'SKILL.md'),
    '---\nname: stale\ndescription: "old export"\n---\n\n<!-- faif-export: frontend-ai-framework -->\n# stale\n',
  );
  fs.mkdirSync(path.join(skills, 'my-own-skill'), { recursive: true });
  fs.writeFileSync(path.join(skills, 'my-own-skill', 'SKILL.md'), '# mine\n');

  const r = runExport(tmp);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(!fs.existsSync(path.join(skills, 'stale-faif')), 'a marked stale dir must be pruned');
  assert.ok(fs.existsSync(path.join(skills, 'my-own-skill')), 'the user skill must survive prune');
  assert.match(r.stdout, /kept 1 dir\(s\) without the faif-export marker/);
  assert.match(r.stdout, /pruned 1 stale FAIF skill dirs/);
  // and the fresh export of the fixture skill sits next to what survived
  assert.ok(fs.existsSync(path.join(skills, 'demo-skill', 'SKILL.md')));
});
