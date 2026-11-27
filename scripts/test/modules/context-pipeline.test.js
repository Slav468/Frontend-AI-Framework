// scripts/test/modules/context-pipeline.test.js
// Guards the two behaviors found by EVAL-17 (GAP-20261127-001):
// 1. a keyword inside a NEGATED task phrase is not a routing signal
//    («Не меняй … документацию …» must not load the context trigger);
// 2. when the assembled context is over the SOFT budget, the optimizer
//    trims the include deterministically instead of retaining everything.
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, test, SCRIPTS, path } = require('./helpers.js');

const rt = require(path.join(SCRIPTS, 'route-task.js'));
const contextQuality = require(path.join(SCRIPTS, 'context-quality.js'));

const CONTEXT_TRIGGER = rt.parseTrigger('context.yaml');
const NEGATED_TASK =
  'Добавь небольшой React-компонент в существующий проект. Не меняй конфигурацию, документацию, зависимости или несвязанные feature-модули.';
const POSITIVE_TASK = 'Проанализируй документацию проекта и предложи улучшения.';

test('route-task: keyword in a negated phrase is not a trigger signal', () => {
  const scored = rt.scoreTrigger(CONTEXT_TRIGGER, NEGATED_TASK, []);
  const keywordHits = scored.reasons.filter((r) => r.startsWith('keyword:'));
  assert.equal(
    keywordHits.length,
    0,
    `negated «документацию» must not fire keyword signals: ${keywordHits.join(', ')}`,
  );
});

test('route-task: the same keyword in a positive phrase still routes', () => {
  const scored = rt.scoreTrigger(CONTEXT_TRIGGER, POSITIVE_TASK, []);
  assert.ok(
    scored.reasons.some((r) => r.startsWith('keyword:')),
    `positive «документацию» must fire keyword signals: ${scored.reasons.join(', ')}`,
  );
});

test('route-task: imperative after a negation cue ends the negated span', () => {
  // «…не хочу переписывать тесты, добавь компонент» — the cue governs the
  // enumeration, the imperative starts a new instruction; «компонент»
  // (and the react trigger keywords) must stay matchable.
  const reactTrigger = rt.parseTrigger('react.yaml');
  const scored = rt.scoreTrigger(
    reactTrigger,
    'Я не хочу переписывать тесты, добавь компонент карточки.',
    [],
  );
  assert.ok(
    scored.reasons.some((r) => r.startsWith('keyword:')),
    'a positive imperative after the cue must keep later keywords matchable',
  );
});

test('route-task: golden task #37 keeps routing to context (cue after keyword)', () => {
  // «Обновите документацию README без изменений в коде» — the keyword sits
  // BEFORE the «без» cue, so the match survives.
  const scored = rt.scoreTrigger(
    CONTEXT_TRIGGER,
    'Обновите документацию README без изменений в коде.',
    [],
  );
  assert.ok(
    scored.reasons.some((r) => r.startsWith('keyword:')),
    'keyword before the cue must stay matchable',
  );
});

const SOFT_OVER_METRICS = {
  schemaVersion: 1,
  size: {
    estimatedTokens: 19228,
    preferredTokens: 18000,
    hardTokens: 35000,
    selectedItems: 28,
    utilization: 0.5494,
    status: 'within-hard',
  },
  coverage: {
    taskTerms: 12,
    matchedTaskTerms: 0,
    taskTermCoverage: 0,
    taskSignals: [],
    coveredSignals: [],
    signalCoverage: 1,
  },
  relevance: { score: 0.1 },
  redundancy: { score: 0.1 },
};

const BIG_INCLUDE = {
  persona: ['react-engineer', 'accessibility-expert'],
  rules: ['frontend/react', 'frontend/hooks', 'ui/accessibility'],
  standards: ['react/react', 'typescript/typescript'],
  skills: Array.from({ length: 16 }, (_, i) => `react/skill-${i + 1}`),
  policies: ['policies/behavior/verification-before-completion'],
};

test('context-quality: over the soft budget the optimizer trims the include', () => {
  const result = contextQuality.optimize(BIG_INCLUDE, SOFT_OVER_METRICS);
  assert.equal(result.changed, true, 'optimizer must act when over the soft budget');
  assert.ok(
    result.actions.some((a) => a.id === 'trim-to-soft-budget'),
    `expected a trim-to-soft-budget action: ${JSON.stringify(result.actions)}`,
  );
  const totalItems = Object.values(result.include).reduce(
    (n, refs) => n + (Array.isArray(refs) ? refs.length : 0),
    0,
  );
  assert.ok(totalItems < 28, `include must shrink: 28 -> ${totalItems}`);
  // Behavioral guarantees are preserved.
  assert.deepEqual(result.include.persona, BIG_INCLUDE.persona);
  assert.deepEqual(result.include.policies, BIG_INCLUDE.policies);
  // The most relevant skills (router order) survive the trim.
  assert.ok(result.include.skills.length >= 4, 'the preserved skill core must survive');
  assert.deepEqual(result.include.skills.slice(0, 4), BIG_INCLUDE.skills.slice(0, 4));
});

test('context-quality: within the soft budget the optimizer is a no-op', () => {
  const under = {
    ...SOFT_OVER_METRICS,
    size: { ...SOFT_OVER_METRICS.size, estimatedTokens: 12000, selectedItems: 20 },
  };
  const result = contextQuality.optimize(BIG_INCLUDE, under);
  assert.equal(result.changed, false, 'no trim when within the soft budget');
  assert.deepEqual(result.include.skills, BIG_INCLUDE.skills);
});
