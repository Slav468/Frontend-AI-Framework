// scripts/test/modules/evals-ci.test.js
// Guards evals-ci.js and the eval result contract it enforces.
//
// The score threshold is computed from parseScore(). Twenty results wrote
// their score as a bold ratio under "## Итог" while only the list-item form
// was read, so the gate saw no score for them — and "no score" was a note,
// not a failure. Both halves are covered here: the parser reads the second
// form (and not a bold ratio quoted earlier in the file), and the gate fails
// a verified result that carries no readable score.
// Zero-dependency, built on Node's built-in `node:test`.
const {
  assert,
  fs,
  path,
  test,
  SCRIPTS,
  spawnSync,
  makeTmp,
  fixtureScript,
  run,
} = require('./helpers.js');
const { parseScore } = require(path.join(SCRIPTS, 'shared', 'eval-provenance.js'));

test('evals-ci.js parses without errors', () => {
  const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, 'evals-ci.js')], {
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `parse failed: ${r.stderr}`);
});

test('evals-ci.js has expected exports', () => {
  const mod = require(path.join(SCRIPTS, 'evals-ci.js'));
  assert.ok(mod.run, 'must export run function');
});

// --- parseScore ---------------------------------------------------------------

test('parseScore reads the list-item form and tolerates a trailing annotation', () => {
  assert.deepEqual(parseScore('text\n- **Счёт**: 4/5 — один пункт не проверен\n'), {
    have: 4,
    total: 5,
  });
});

test('parseScore reads the bold ratio under "## Итог", not one quoted earlier', () => {
  // EVAL-30 quotes "аудит **29/40 = strong**" two sections before its score.
  const text = [
    '## Что сделано',
    '',
    'аудит **29/40 = strong**, инструмент выбран',
    '',
    '## Итог',
    '',
    '**7/7 (100%)** — выше порога 80%.',
    '',
    '## Заметки',
    '',
    '- **1/2** of something else',
    '',
  ].join('\n');
  assert.deepEqual(parseScore(text), { have: 7, total: 7 });
});

test('parseScore returns null when neither form is present', () => {
  assert.equal(parseScore('# Результат\n\n## Итог\n\nВсе пункты выполнены.\n'), null);
  assert.equal(parseScore('**3/3** with no "## Итог" heading\n'), null);
});

// --- evals-ci end to end, on a fixture repository -----------------------------

function write(tmp, rel, text) {
  const file = path.join(tmp, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

/** A one-eval repository whose newest result body is `summary`. */
function evalRepo(summary) {
  const tmp = makeTmp();
  for (const script of ['evals-check.js', 'evals-staleness.js']) fixtureScript(tmp, script);
  write(tmp, 'CHANGELOG.md', '# Changelog\n\n## 1.0.0 (2026-01-15)\n');
  write(tmp, 'docs/evals/README.md', '# Evals\n');
  write(
    tmp,
    'docs/evals/EVAL-01-form.md',
    [
      '# EVAL-01: form',
      '',
      '- **Скиллы**: `forms/form`',
      '',
      '## Задача',
      '',
      'Build the form.',
      '',
      '## Ожидаемый результат',
      '',
      'A form.',
      '',
      '## Чек-лист проверки',
      '',
      '- [ ] works',
      '',
    ].join('\n'),
  );
  write(tmp, 'skills/forms/form.md', '# form\n');
  write(
    tmp,
    'docs/evals/results/EVAL-01-2026-01-05.md',
    [
      '---',
      'eval: EVAL-01',
      'date: 2026-01-05',
      'commit: 0123456789abcdef0123456789abcdef01234567',
      'agent: "fixture-agent"',
      'model: "fixture-model"',
      'validated_by: "fixture-human"',
      '---',
      '# Результат EVAL-01 — 2026-01-05',
      '',
      summary,
      '',
    ].join('\n'),
  );
  return tmp;
}

test('evals-ci fails when a verified result carries no readable score', () => {
  const r = run('evals-ci.js', [evalRepo('## Итог\n\nВсе пункты выполнены.')]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /EVAL-01\/EVAL-01-2026-01-05\.md/);
  assert.match(r.stderr, /no readable score/);
});

test('evals-ci passes when the result opens "## Итог" with a bold ratio', () => {
  const r = run('evals-ci.js', [evalRepo('## Итог\n\n**2/2 (100%)** — выше порога 80%.')]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /EVAL-01: 2\/2 above 80%/);
});

test('evals-ci applies the threshold to the bold-ratio form', () => {
  const r = run('evals-ci.js', [evalRepo('## Итог\n\n**1/2 (50%)** — ниже порога 80%.')]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /score: 1\/2 below threshold 80%/);
});
