#!/usr/bin/env node
// route-task.js — deterministic FAIF v2 routing diagnostic.
// Usage:
//   node scripts/route-task.js "Fix the React form validation" --path src/features/form.tsx
//   node scripts/route-task.js "Implement a Next.js dashboard" --path app/dashboard/page.tsx
//   node scripts/route-task.js --stdin

const fs = require('fs');
const path = require('path');
const versionResolver = require('./version-resolver');
const { resolveLayerRoot } = require('./agent-paths');

const ROOT = path.resolve(__dirname, '..');
// Two independent roots: runtime content (scripts/, config/) and framework
// layers (triggers/, rules/, personas/, skills/). They are the same directory
// in a checkout and different directories in an installed host.
const LAYER_ROOT = resolveLayerRoot() || ROOT;
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'routing-v2.json'), 'utf8'));
const TRIGGER_DIR = path.join(LAYER_ROOT, 'triggers');
const MEMORY_ROOT = path.join(LAYER_ROOT, 'memory');
const MEMORY_CONFIG = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'config', 'memory-v2.json'), 'utf8'),
);

function walkMemory(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const p = path.join(dir, entry.name);
    return entry.isDirectory() ? walkMemory(p) : p.endsWith('.md') ? [p] : [];
  });
}

function retrieveMemory(task) {
  const words = task
    .toLowerCase()
    .split(/[^a-zа-я0-9_-]+/i)
    .filter((w) => w.length >= 3);
  if (!words.length) return [];
  const records = [];
  for (const file of walkMemory(MEMORY_ROOT)) {
    const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const end = text.indexOf('\n---', 4);
    if (!text.startsWith('---\n') || end === -1) continue;
    const body = text.slice(end + 4);
    const hay = text.toLowerCase();
    let score = 0;
    for (const word of words) if (hay.includes(word)) score += 4;
    if (hay.includes('scope: project')) score += 2;
    if (hay.includes('confidence: high')) score += 2;
    if (hay.includes('priority: critical')) score += 3;
    else if (hay.includes('priority: high')) score += 2;
    if (score >= MEMORY_CONFIG.minimumScore)
      records.push({
        ref: path.relative(LAYER_ROOT, file).replace(/\\/g, '/'),
        score,
        excerpt: body.replace(/\s+/g, ' ').trim().slice(0, 180),
      });
  }
  return records
    .sort((a, b) => b.score - a.score || a.ref.localeCompare(b.ref))
    .slice(0, MEMORY_CONFIG.defaultLimit);
}

function parseTrigger(file) {
  const text = fs.readFileSync(path.join(TRIGGER_DIR, file), 'utf8').replace(/\r\n/g, '\n');
  const out = { name: null, paths: [], keywords: [], include: {} };
  let section = null;
  let subsection = null;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+$/, '');
    let m = line.match(/^name:\s*["']?(.+?)["']?\s*$/);
    if (m) {
      out.name = m[1];
      continue;
    }
    m = line.match(/^\s{2}(paths|keywords):\s*$/);
    if (m) {
      section = m[1];
      subsection = null;
      continue;
    }
    m = line.match(
      /^\s{2}(persona|personas|policies|rules|skills|standards|workflows|commands|playbooks|context):\s*$/,
    );
    if (m) {
      subsection = m[1];
      section = 'include';
      out.include[subsection] ||= [];
      continue;
    }
    m = line.match(/^\s{4}-\s*["']?(.+?)["']?\s*$/);
    if (m && section === 'include') {
      out.include[subsection].push(m[1]);
      continue;
    }
    m = line.match(/^\s{4}-\s*["']?(.+?)["']?\s*$/);
    if (m && (section === 'paths' || section === 'keywords')) {
      out[section].push(m[1]);
    }
  }
  return out;
}

function globToRegex(glob) {
  let s = glob.replace(/\\/g, '/');

  s = s.replace(/\{([^}]+)\}/g, (_, body) => {
    const alts = body.split(',').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return `(${alts.join('|')})`;
  });
  s = s.replace(/\*\*/g, '__DOUBLE_STAR__');
  s = s.replace(/\*/g, '__STAR__');
  s = s.replace(/\?/g, '__Q__');
  s = s.replace(/[.*+^${}()|[\]\\]/g, '\\$&');
  s = s.replace(/__DOUBLE_STAR__/g, '.*');
  s = s.replace(/__STAR__/g, '[^/]*');
  s = s.replace(/__Q__/g, '[^/]');
  return new RegExp(`^${s}$`, 'i');
}

function pathMatches(pattern, candidate) {
  const p = candidate.replace(/\\/g, '/').replace(/^\.\//, '');
  const r = globToRegex(pattern);
  return r.test(p) || r.test('src/' + p);
}

function classifyTask(task) {
  const lower = task.toLowerCase();
  const scores = {};
  for (const [type, words] of Object.entries(CONFIG.taskTypes)) {
    scores[type] = words.reduce(
      (n, w) =>
        n + (lower.includes(w.toLowerCase()) ? (w.includes(' ') || w.length > 8 ? 2 : 1) : 0),
      0,
    );
  }
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  return sorted[0] && sorted[0][1] > 0 ? sorted[0][0] : 'edit';
}

// Word-boundary match so that a generic keyword like "тест" does not fire
// inside "контекст", and "быстро" does not fire inside any longer word.
// Uses (?:^|[^a-zа-я0-9]) ... (?:[^a-zа-я0-9]|$) so the keyword is bounded by
// non-word characters on both sides. Escapes regex metacharacters in the keyword.
//
// Cyrillic keyword tokens of five or more letters ending in an open vowel /
// ь / й are stemmed by dropping that final letter before matching: Russian
// triggers store keywords in mixed word forms («утечку памяти» — accusative,
// «размонтир» — a hand-truncated stem), but a task text produces its own
// inflection («утечка памяти», «утечки памяти»). The Cyrillic prefix match
// below already tolerates trailing inflection when the keyword IS a stem;
// stemming the keyword makes that same tolerance cover keyword tokens that
// were written as full word forms. Deterministic, no NLP — only the keyword
// is stemmed, never the task text; tokens shorter than five letters («не»,
// «баг») and consonant-final stems («размонтир», «оптимизац») are kept as
// written. Latin tokens are never stemmed, so "api" still cannot fire
// inside "apiary".
function stemKeywordToken(token) {
  return /^[а-яё]{4,}[аеёиоуыэюяьй]$/i.test(token) ? token.slice(0, -1) : token;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function wordMatch(haystack, needle) {
  const tokens = needle.trim().split(/\s+/);
  const inPrefixBand = (token) => /[а-яё]/i.test(token) && token.length >= 3 && token.length <= 14;
  const parts = tokens.map((token) => {
    if (tokens.length === 1) {
      // Single Cyrillic token in the 3..14 band: exactly the prefix semantics
      // this matcher has always had (needle + trailing word chars), plus the
      // stem so a keyword stored as a word form meets every other inflection.
      if (inPrefixBand(token)) return escapeRe(stemKeywordToken(token)) + '[a-zа-яё0-9]*';
      return escapeRe(token) + '(?![a-zа-яё0-9])';
    }
    // Multi-token phrase: a stemmed token (≥5 letters) allows trailing
    // inflection; short tokens stay whole words — "не" must not fire
    // inside "неважно работает".
    const stem = inPrefixBand(token) ? stemKeywordToken(token) : token;
    return /[а-яё]/i.test(stem) && stem.length >= 5
      ? escapeRe(stem) + '[a-zа-яё0-9]*'
      : escapeRe(token) + '(?![a-zа-яё0-9])';
  });
  const re = new RegExp(
    '(?:^|[^a-zа-я0-9])' + parts.join('(?:[^a-zа-яё0-9]+)') + '(?:[^a-zа-яё0-9]|$)',
    'i',
  );
  return re.test(haystack);
}
// Negation-aware matching: a keyword inside a NEGATED phrase is not a task
// signal. «Не меняй конфигурацию, документацию, зависимости …» is an
// instruction NOT to touch documentation — routing a React-component task to
// the `context` trigger because the negated enumeration mentions
// «документацию» is the defect EVAL-17 measured (GAP-20261127-001).
//
// Scope rules (deterministic, no NLP):
// - a negation cue opens a negated span;
// - the span runs to the end of the sentence, ended early by a contrast
//   marker or a positive imperative — «…не хочу переписывать тесты, добавь
//   компонент» keeps «компонент» matchable, because the imperative starts a
//   new instruction the cue does not govern.
const NEGATION_CUE = /(?:^|[.;!?,\s])(не|нельзя|без|кроме|избегай|избегайте|запрещено|нет)\s/i;
const SPAN_END =
  /(?:^|[.;!?,\s])(но|однако|зато|вместо|добавь|добавьте|создай|создайте|сделай|напиши|напишите|реализуй|реализуйте|исправь|исправьте|обнови|обновите|перепиши|перенеси|удали|замени|отрефактори)\s/i;

function nonNegatedTask(lower) {
  let out = '';
  for (const sentence of lower.split(/(?<=[.!?])\s*/)) {
    const cue = sentence.match(NEGATION_CUE);
    if (!cue) {
      out += sentence + ' ';
      continue;
    }
    const cueStart = cue.index + cue[1].length;
    const rest = sentence.slice(cueStart);
    const imperative = rest.match(SPAN_END);
    const spanEnd = imperative
      ? cueStart + imperative.index + imperative[1].length
      : sentence.length;
    out +=
      sentence.slice(0, cueStart) + ' '.repeat(spanEnd - cueStart) + sentence.slice(spanEnd) + ' ';
  }
  return out;
}

function scoreTrigger(trigger, task, filePaths) {
  const lower = nonNegatedTask(task.toLowerCase());
  let score = CONFIG.triggerPriority[trigger.name] || 0;
  const reasons = [];
  let pathHits = 0;
  const pathWeight = CONFIG.pathWeight[trigger.name] ?? 40;
  for (const candidate of filePaths) {
    for (const pattern of trigger.paths) {
      if (pathMatches(pattern, candidate)) {
        pathHits++;
        score += pathWeight;
        reasons.push(`path:${pattern}`);
      }
    }
  }
  for (const kw of trigger.keywords) {
    const k = kw.toLowerCase();
    if (!wordMatch(lower, k)) continue;
    const strong = k.includes(' ') || k.length >= 8;
    score += strong ? 35 : 12;
    reasons.push(`keyword:${kw}`);
  }
  // A trigger with neither path nor keyword evidence should not win merely due to priority.
  if (!pathHits && !reasons.some((r) => r.startsWith('keyword:'))) score = 0;
  return { trigger, score, reasons };
}

function extractVersion(projectDir, pkgName) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, 'package.json'), 'utf8'));
    const raw = pkg.dependencies?.[pkgName] || pkg.devDependencies?.[pkgName] || '';
    const m = raw.match(/(\d+)(?:\.(\d+))?/);
    return m ? { raw, major: Number(m[1]) } : { raw, major: null };
  } catch (_) {
    return { raw: '', major: null };
  }
}

function resolveVersionRules(projectDir, includes) {
  const out = [...includes];
  for (const cfg of Object.values(CONFIG.versionRules)) {
    const v = extractVersion(projectDir, cfg.package);
    if (!v.major) continue;
    const map = cfg.rules || {};
    for (const key of Object.keys(map)) {
      const ref = map[key];
      if (String(v.major) === key) {
        // Remove all sibling version rules from this family, then add the resolved one.
        for (const sibling of Object.values(map)) {
          const i = out.indexOf(sibling);
          if (i !== -1) out.splice(i, 1);
        }
        if (!out.includes(ref)) out.push(ref);
      }
    }
  }
  return out;
}

// Version-aware rule routing. `config/technology-baseline.json` is canonical:
// the project's *resolved* major (lockfile) wins over the declared range, and an
// unknown version keeps only the generic family — a major is never inferred.
// Hosts without an installed baseline keep the previous declared-based behaviour
// above, so older installations route exactly as before.
//
// The resolver already produces the per-technology decision (rule family, major,
// major source, status, reason) as part of this very call. Returning it — instead
// of only the include list — is what lets the decision trace explain a
// version-aware choice without recomputing anything: the trace reports the
// resolver's actual result, never a second opinion.
function resolveVersionRouting(projectDir, includes) {
  const routed = versionResolver.routeIncludes(projectDir, includes);
  if (routed) return { includes: routed.includes, decisions: routed.decisions || {} };
  return { includes: resolveVersionRules(projectDir, includes), decisions: {} };
}

function resolveVersionRulesFromBaseline(projectDir, includes) {
  return resolveVersionRouting(projectDir, includes).includes;
}

function refPath(ref, type) {
  const roots = {
    policies: 'policies',
    rules: 'rules',
    skills: 'skills',
    standards: 'standards',
    workflows: 'workflows',
    behavior: 'workflows',
    commands: 'commands',
    playbooks: 'playbooks',
    personas: 'personas',
  };
  let p = ref;
  if (type === 'persona' || type === 'personas') p = p.replace(/\.md$/, '');
  else p = p.replace(/\.md$/, '');
  return path.join(
    LAYER_ROOT,
    roots[type === 'persona' || type === 'personas' ? 'personas' : type],
    p + '.md',
  );
}

function tokensForRefs(refs) {
  let chars = 0;
  for (const [type, arr] of Object.entries(refs)) {
    for (const ref of arr || []) {
      const p = refPath(ref, type);
      if (fs.existsSync(p)) chars += fs.readFileSync(p, 'utf8').length;
    }
  }
  return Math.ceil(chars / 4);
}

function parseFrontmatterFile(p) {
  if (!fs.existsSync(p)) return {};
  const text = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const end = text.indexOf('---', 3);
  if (!text.startsWith('---') || end === -1) return {};
  const fm = {};
  let section = null;
  for (const line of text.slice(4, end).split('\n')) {
    const m = line.match(/^(\w+):\s*(.*)$/);
    if (m) {
      let val = m[2].trim().replace(/^["']|["']$/g, '');
      // Handle inline YAML array: tags: [tag1, tag2, tag3]
      if (val.startsWith('[') && val.endsWith(']')) {
        val = val
          .slice(1, -1)
          .split(',')
          .map((s) => s.trim().replace(/^["']|["']$/g, ''))
          .filter(Boolean);
      }
      fm[m[1]] = val;
      section = m[1];
      continue;
    }
    const item = line.match(/^\s+-\s+(.+?)\s*$/);
    if (item && section) {
      fm[section] ||= [];
      if (!Array.isArray(fm[section])) fm[section] = [];
      fm[section].push(item[1].replace(/^["']|["']$/g, ''));
    }
  }
  return fm;
}

function skillTier(ref) {
  const p = path.join(LAYER_ROOT, 'skills', ref + '.md');
  if (!fs.existsSync(p)) return CONFIG.tiering?.defaultMissingTier || 'extended';
  const fm = parseFrontmatterFile(p);
  return fm.tier || CONFIG.tiering?.defaultMissingTier || 'extended';
}

function activeSkillGroup(triggerName, task, taskType) {
  const groups = CONFIG.tiering?.skillGroups?.[triggerName];
  if (!groups) return null;
  const lower = task.toLowerCase();
  const rules = {
    create: /create|add|build|implement|make|созда|добав|реализ/,
    optimize: /optimiz|performance|render|perf|производ|оптимиз/,
    debug: /debug|fix|error|bug|ошиб|исправ|broken/,
    data: /data-fetch|fetch|query|api|данн|запрос/,
    review: /review|audit|проверь|аудит|ревью/,
    figma: /figma|макет|design handoff|pixel-perfect/,
    ux: /ux|usability|форма|form|interaction/,
    refactor: /refactor|cleanup|restructure|рефактор|вынеси|перепиши/,
    theme: /theme|token|design system|тема|токен/,
    responsive: /responsive|mobile|breakpoint|адаптив|мобиль/,
  };
  for (const [name, pattern] of Object.entries(rules))
    if (groups[name] && pattern.test(lower)) return name;
  if (groups[taskType]) return taskType;
  return null;
}

function complexityForTask(task) {
  const lower = task.toLowerCase();
  return task.split(/\s+/).length >= 9 ||
    (CONFIG.tiering?.complexityKeywords || []).some((k) => lower.includes(k))
    ? 'high'
    : 'normal';
}

function selectTaskSkills(trigger, task, alreadyLoaded, taskType) {
  const candidates = trigger.include.skills || [];
  const lower = task.toLowerCase();
  const group = activeSkillGroup(trigger.name, task, taskType);
  const groupRefs = new Set(
    (CONFIG.tiering?.skillGroups?.[trigger.name]?.[group] || []).map((x) => x.replace(/\.md$/, '')),
  );
  const scored = candidates
    .map((ref) => {
      const clean = ref.replace(/\.md$/, '');
      if (alreadyLoaded.has(clean)) return null;
      const p = path.join(LAYER_ROOT, 'skills', clean + '.md');
      const fm = parseFrontmatterFile(p);
      const hay = `${clean} ${fm.description || ''} ${(fm.tags || []).join(' ')}`.toLowerCase();
      const tier = skillTier(clean);
      let score = 0;
      if (groupRefs.has(clean)) score += 30;
      for (const word of lower.split(/[^a-zа-я0-9_-]+/i).filter((w) => w.length >= 4))
        if (hay.includes(word)) score += 8;
      for (const tag of fm.tags || []) if (lower.includes(String(tag).toLowerCase())) score += 15;
      if (
        /create|add|build|implement|созда|добав|реализ/.test(lower) &&
        /create|build|implement/.test(clean)
      )
        score += 8;
      if (/fix|debug|error|ошиб|исправ/.test(lower) && /debug|error|fix|review|style/.test(clean))
        score += 8;
      if (/review|audit|проверь|аудит/.test(lower) && /review|audit/.test(clean)) score += 8;
      if (tier === 'core') score += 6;
      if (tier === 'extended' && groupRefs.has(clean)) score += 4;
      return { ref: clean, score, tier };
    })
    .filter(Boolean)
    .sort(
      (a, b) => b.score - a.score || (a.tier === 'core' ? -1 : 1) || a.ref.localeCompare(b.ref),
    );
  const positive = scored.filter((x) => x.score > 0);
  const pool = positive.length ? positive : scored;
  const core = pool.filter((x) => x.tier === 'core');
  // An extended skill is pulled when the task reads as complex OR when it sits
  // in the active skill group for this trigger. Group membership is the real
  // specificity signal — a short but unambiguous task ("Create a React
  // component" + src/Button.tsx) still names its domain — whereas word count is
  // only a proxy and must not gate a grouped skill out.
  const high = complexityForTask(task) === 'high';
  const extended = pool
    .filter((x) => x.tier !== 'core' && (high || groupRefs.has(x.ref)))
    .slice(0, CONFIG.tiering?.maxExtendedSkillsPerTrigger || 3);
  const maxTotal = 8;
  let result = [...core, ...extended]
    .sort((a, b) => b.score - a.score || a.tier - b.tier)
    .slice(0, maxTotal);
  // Fallback via stack detection: if less than maxTotal skills found,
  // try to include skills from lower tiers or with different group membership
  if (result.length < maxTotal) {
    let additional = [];
    additional = additional
      .sort((a, b) => b.score - a.score)
      .slice(maxTotal)
      .filter((skill) => !result.some((s) => s.ref === skill.ref));
    result = result.concat(additional.slice(0, maxTotal - result.length));
  }
  return result.map((x) => x.ref);
}

function selectPersonaSkills(persona, task, taskType, complexity) {
  const p = path.join(LAYER_ROOT, 'personas', persona + '.md');
  if (!fs.existsSync(p)) return [];
  const fm = parseFrontmatterFile(p);
  const candidates = (fm.skills || []).map((x) => x.replace(/\.md$/, ''));
  const lower = task.toLowerCase();
  const scored = candidates.map((ref) => {
    const tier = skillTier(ref);
    const sfm = parseFrontmatterFile(path.join(LAYER_ROOT, 'skills', ref + '.md'));
    const hay = `${ref} ${sfm.description || ''} ${(sfm.tags || []).join(' ')}`.toLowerCase();
    let score = tier === 'core' ? 20 : 0;
    for (const word of lower.split(/[^a-zа-я0-9_-]+/i).filter((w) => w.length >= 4))
      if (hay.includes(word)) score += 5;
    if (taskType === 'create' && /create|build|component|hook|context/.test(ref)) score += 15;
    if (taskType === 'debug' && /debug|style|error|security/.test(ref)) score += 15;
    if (taskType === 'refactor' && /refactor|architecture|style/.test(ref)) score += 15;
    if (taskType === 'review' && /review|audit/.test(ref)) score += 15;
    if (taskType === 'test' && /test|testing/.test(ref)) score += 15;
    if (
      complexity === 'high' &&
      /performance|optimization|architecture|data-fetch|theme|security/.test(ref)
    )
      score += 12;
    return { ref, tier, score };
  });
  const core = scored.filter((x) => x.tier === 'core');
  const extended =
    complexity === 'high'
      ? scored
          .filter((x) => x.tier !== 'core')
          .sort((a, b) => b.score - a.score)
          .slice(0, CONFIG.tiering?.maxExtendedSkillsPerTrigger || 3)
      : [];
  return [...core, ...extended].map((x) => x.ref);
}

function buildDecisionTrace({
  task,
  paths,
  taskType,
  complexity,
  scored,
  selected,
  selectedForLoad,
  primary,
  personas,
  include,
  memory,
  tokens,
  budget,
  versionDecisions,
}) {
  const candidateTriggers = scored.slice(0, 8).map((x) => ({
    name: x.trigger.name,
    score: x.score,
    reasons: [...x.reasons],
  }));
  const selectedTriggers = selected.map((x) => ({
    name: x.trigger.name,
    score: x.score,
    reasons: [...x.reasons],
  }));
  const loadedTriggers = selectedForLoad.map((x) => ({
    name: x.trigger.name,
    score: x.score,
    reasons: [...x.reasons],
  }));
  // Version decisions are the resolver's own output, passed through unchanged, so
  // the trace shows what actually drove rule selection — declared vs resolved
  // major, where the major came from, and the resulting rule family. Keys are
  // sorted so two runs over the same baseline produce byte-identical traces.
  const versionEntries = Object.entries(versionDecisions || {})
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([technology, d]) => ({ technology, ...d }));

  const rationale = [
    {
      stage: 'version-routing',
      decision: versionEntries.map((x) => `${x.technology}->${x.ruleFamily || 'none'}`),
      evidence: versionEntries.map(
        (x) =>
          `${x.technology}: major=${x.major ?? 'unknown'} source=${x.majorSource ?? 'unknown'} status=${x.status ?? 'unknown'}`,
      ),
      rule: 'resolved major (lockfile) wins over the declared range; an unknown major keeps the generic family and never guesses',
    },
    {
      stage: 'classification',
      decision: taskType,
      evidence: [`task-type-score:${taskType}`],
      rule: 'highest positive task-type score; fallback=edit',
    },
    {
      stage: 'trigger-selection',
      decision: primary,
      evidence: selected.length ? selected[0].reasons : [],
      rule: `top ${CONFIG.maxTriggers} scored triggers; zero-evidence triggers are excluded`,
    },
    {
      stage: 'secondary-triggers',
      decision: loadedTriggers.map((x) => x.name),
      evidence: loadedTriggers.flatMap((x) => x.reasons),
      rule: `score >= primary*${CONFIG.secondaryTriggerRatio} plus keyword or strong-path evidence`,
    },
    {
      stage: 'persona-selection',
      decision: [...personas],
      evidence: selectedForLoad
        .filter((x) => (x.trigger.include.persona || x.trigger.include.personas || []).length)
        .flatMap((x) =>
          (x.trigger.include.persona || x.trigger.include.personas).map(
            (r) => `trigger:${x.trigger.name}->${r.replace(/\.md$/, '')}`,
          ),
        ),
      rule: 'primary trigger persona plus qualifying secondary personas; fallback=defaultPersona',
    },
    {
      stage: 'skill-selection',
      decision: include.skills || [],
      evidence: (include.skills || []).map((skill) => `selected:${skill}`),
      rule: 'persona kit + trigger candidates scored by task/group/tags/tier',
    },
    {
      stage: 'context-selection',
      decision: Object.fromEntries(Object.entries(include).map(([k, v]) => [k, v.length])),
      evidence: [`estimatedTokens:${tokens}`, `budgetStatus:${budget.status}`],
      rule: 'relevant includes + always-on policies + resolved version rules + bounded memory',
    },
  ];

  return {
    schemaVersion: 1,
    routerVersion: CONFIG.version,
    deterministic: true,
    input: { task, paths: [...paths] },
    classification: { taskType, complexity },
    versions: {
      decisions: versionEntries,
      appliedRules: [...(include.rules || [])],
    },
    signals: {
      candidateTriggers,
      taskPaths: [...paths],
      memoryMatches: memory.map((x) => ({ ref: x.ref, score: x.score })),
    },
    decisions: {
      primaryTrigger: primary,
      selectedTriggers,
      loadedTriggers,
      personas: [...personas],
      skills: [...(include.skills || [])],
      context: Object.fromEntries(Object.entries(include).map(([k, v]) => [k, [...v]])),
    },
    context: {
      estimatedTokens: tokens,
      budget: { ...budget },
      memory: memory.map((x) => ({ ref: x.ref, score: x.score })),
    },
    rationale,
  };
}

function main() {
  const args = process.argv.slice(2);
  let task = '';
  if (args.includes('--stdin')) task = fs.readFileSync(0, 'utf8').trim();
  const paths = [];
  const taskParts = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--path' && args[i + 1]) {
      paths.push(args[++i]);
      continue;
    }
    if (args[i] === '--stdin' || args[i] === '--json') continue;
    if (!args[i].startsWith('--')) taskParts.push(args[i]);
  }
  if (!task) task = taskParts.join(' ').trim();
  if (!task) {
    console.error('Usage: node scripts/route-task.js "task" [--path file] [--json]');
    process.exit(1);
  }
  const json = args.includes('--json');
  const triggers = fs
    .readdirSync(TRIGGER_DIR)
    .filter((f) => f.endsWith('.yaml'))
    .map(parseTrigger);
  const scored = triggers
    .map((t) => scoreTrigger(t, task, paths))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  const selected = scored.slice(0, CONFIG.maxTriggers);
  const taskType = classifyTask(task);
  const primary = selected[0]?.trigger.name || 'default';
  const complexity = complexityForTask(task);
  const primaryPersonaTrigger = selected.find(
    (x) => (x.trigger.include.persona || x.trigger.include.personas || []).length,
  );
  const primaryPersonaName = primaryPersonaTrigger
    ? (primaryPersonaTrigger.trigger.include.persona ||
        primaryPersonaTrigger.trigger.include.personas)[0].replace(/\.md$/, '')
    : CONFIG.defaultPersona;

  const include = {};
  const personas = new Set([primaryPersonaName]);
  const selectedForLoad = selected.filter((item) => {
    if (item === selected[0]) return true;
    const hasKeywordEvidence = item.reasons.some((r) => r.startsWith('keyword:'));
    const strongPath = item.reasons.some(
      (r) => r.startsWith('path:') && (CONFIG.pathWeight[item.trigger.name] || 40) >= 50,
    );
    return (
      item.score >= (selected[0]?.score || 1) * CONFIG.secondaryTriggerRatio &&
      (hasKeywordEvidence || strongPath)
    );
  });
  const personaSkillSet = new Set();
  for (const persona of personas) {
    for (const r of selectPersonaSkills(persona, task, taskType, complexity))
      personaSkillSet.add(r);
  }
  for (const item of selectedForLoad) {
    for (const [type, refs] of Object.entries(item.trigger.include)) {
      if (type === 'skills' || type === 'playbooks' || type === 'workflows' || type === 'commands')
        continue;
      include[type] ||= [];
      refs.forEach((r) => include[type].push(r.replace(/\.md$/, '')));
      if (type === 'persona' || type === 'personas') {
        if (
          item === primaryPersonaTrigger ||
          item.score >=
            (primaryPersonaTrigger?.score || selected[0]?.score || 1) * CONFIG.secondaryPersonaRatio
        )
          refs.forEach((r) => personas.add(r.replace(/\.md$/, '')));
      }
    }
    include.skills ||= [];
    for (const skill of selectTaskSkills(
      item.trigger,
      task,
      new Set([...personaSkillSet, ...include.skills]),
      taskType,
    ))
      include.skills.push(skill);
  }
  if (!personas.size) personas.add(CONFIG.defaultPersona);
  // Load persona rules/standards plus a tier-aware skill slice. Core skills are
  // eligible by default; extended skills enter for high-complexity tasks.
  for (const persona of personas) {
    const p = path.join(LAYER_ROOT, 'personas', persona + '.md');
    if (!fs.existsSync(p)) continue;
    const fm = parseFrontmatterFile(p);
    include.skills ||= [];
    include.skills.push(...selectPersonaSkills(persona, task, taskType, complexity));
    for (const key of ['rules', 'standards', 'behavior']) {
      if (!fm[key]) continue;
      const outKey = key === 'behavior' ? 'workflows' : key;
      include[outKey] ||= [];
      include[outKey].push(...fm[key].map((x) => x.replace(/\.md$/, '')));
    }
  }
  // Playbooks are scenario references, not default context. Load only when the task explicitly names one.
  const playbookNames = [...new Set(include.playbooks || [])];
  const explicitPlaybooks = playbookNames.filter((ref) => {
    const words = ref.replace(/[-_]/g, ' ').split(/\s+/).filter(Boolean);
    return words.length && words.some((w) => task.toLowerCase().includes(w.toLowerCase()));
  });
  include.playbooks = explicitPlaybooks;
  // Workflows are loaded only for process-heavy task types.
  if (!['review', 'refactor', 'architecture', 'test'].includes(taskType)) include.workflows = [];
  include.policies ||= [];
  include.policies.push(...CONFIG.alwaysOn);
  for (const key of Object.keys(include)) include[key] = [...new Set(include[key])];
  // The resolver's decision travels with the include list, so the trace can
  // explain the version-aware rule choice instead of only showing its result.
  const versionRouting = resolveVersionRouting(process.cwd(), include.rules || []);
  include.rules = versionRouting.includes;
  include.persona = [...personas];
  const memory = retrieveMemory(task);
  const memoryChars = memory.reduce((n, item) => {
    const p = path.join(ROOT, item.ref);
    return n + (fs.existsSync(p) ? fs.readFileSync(p, 'utf8').length : 0);
  }, 0);
  const tokens = tokensForRefs(include) + Math.ceil(memoryChars / 4);
  const result = {
    version: 2,
    complexity,
    task,
    taskType,
    primaryTrigger: primary,
    candidateTriggers: scored
      .slice(0, 8)
      .map((x) => ({ name: x.trigger.name, score: x.score, reasons: x.reasons })),
    loadedTriggers: selectedForLoad.map((x) => ({
      name: x.trigger.name,
      score: x.score,
      reasons: x.reasons,
    })),
    personas: [...personas],
    memory,
    estimatedTokens: tokens,
    budget: {
      preferred: CONFIG.softBudgetTokens,
      hard: CONFIG.hardBudgetTokens,
      status:
        tokens <= CONFIG.softBudgetTokens
          ? 'within-preferred'
          : tokens <= CONFIG.hardBudgetTokens
            ? 'within-hard'
            : 'over-hard',
    },
    include,
  };
  result.decisionTrace = buildDecisionTrace({
    task,
    paths,
    taskType,
    complexity,
    scored,
    selected,
    selectedForLoad,
    primary,
    personas,
    include,
    memory,
    tokens,
    budget: result.budget,
    versionDecisions: versionRouting.decisions,
  });
  if (json) console.log(JSON.stringify(result, null, 2));
  else {
    console.log('FAIF v2 route');
    console.log(`Task: ${task}`);
    console.log(`Type: ${taskType}`);
    console.log(`Complexity: ${complexity}`);
    console.log(`Primary: ${primary}`);
    console.log(
      `Candidates: ${
        scored
          .slice(0, 5)
          .map((x) => `${x.trigger.name} (${x.score})`)
          .join(', ') || 'default'
      }`,
    );
    console.log(
      `Loaded: ${selectedForLoad.map((x) => `${x.trigger.name} (${x.score})`).join(', ') || 'default'}`,
    );
    console.log(`Personas: ${[...personas].join(', ')}`);
    console.log(`Memory: ${memory.map((x) => `${x.ref} (${x.score})`).join(', ') || 'none'}`);
    console.log(`Estimated slice: ${tokens.toLocaleString()} tokens [${result.budget.status}]`);
    for (const [k, v] of Object.entries(include)) if (v.length) console.log(`  ${k}: ${v.length}`);
  }
}

if (require.main === module) main();

module.exports = {
  buildDecisionTrace,
  classifyTask,
  complexityForTask,
  scoreTrigger,
  parseTrigger,
  stemKeywordToken,
  wordMatch,
  resolveVersionRules,
  resolveVersionRulesFromBaseline,
  resolveVersionRouting,
};
