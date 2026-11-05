#!/usr/bin/env node
// pre-commit hook: print the rules that apply to the files in this commit.
//
// Why this exists: the policy layers are passive. An agent or a person can edit
// `docs/x.md` all session without ever opening policies/markdown/markdown-policy,
// and nothing complains until a gate fails. This fires on the one moment that
// is already guaranteed to happen — the commit — and puts the applicable rules
// in front of the person who is holding the uncommitted change.
//
// It does not block. A hook that can be --no-verify'd and one that fails on a
// rule the reader has not read yet are both ways of teaching the same lesson by
// repetition, which is not a lesson. It prints; what happens next is a decision.
//
// Wired via `git config core.hooksPath .githooks`.

const { execFileSync, spawnSync } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// ── Git-side verification: run the full release-gate validation before commit ──
// If any validator fails, the commit is blocked. Use `git commit --no-verify` to bypass.
const validation = spawnSync(
  process.execPath,
  [path.join(ROOT, 'scripts', 'validate-parallel.js'), '--check'],
  {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 << 20,
  },
);
if (validation.status !== 0) {
  console.error(validation.stdout || '');
  console.error(validation.stderr || '');
  console.error('pre-commit: release-gate validation FAILED — commit blocked.');
  process.exit(1);
}

const changed = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR'], {
  cwd: ROOT,
  encoding: 'utf8',
})
  .split(/\r?\n/)
  .filter(Boolean);

if (!changed.length) process.exit(0);

// The task text matters and was found to be load-bearing. For the same file,
// docs/MODULE-AUDIT.md:
//   "review the changes in this commit"  -> triggers include markdown,
//                                          but markdown/markdown-policy and
//                                          format-markdown are NOT in include
//   "записать находку в docs/MODULE-AUDIT.md" -> both ARE in include
// So a generic sentence here silently drops the policy governing the very file
// being committed, and prints a longer-looking rule set that is missing the
// relevant one. Naming the paths is what makes the set complete.
const task = `edit ${changed.slice(0, 8).join(', ')}`;

let out;
try {
  out = execFileSync(
    process.execPath,
    [
      path.join(ROOT, 'scripts', 'context-engine.js'),
      task,
      '--project',
      ROOT,
      ...changed.flatMap((f) => ['--path', f]),
      '--json',
    ],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 << 20 },
  );
} catch {
  // Never block a commit because the router could not answer.
  // Report the failure visibly so the user knows rules-in-play output is missing.
  console.error('pre-commit: WARNING — context-engine failed; rules-in-play report skipped.');
  process.exit(0);
}

let r;
try {
  r = JSON.parse(out);
} catch {
  // JSON parse failure — report visibly but never block the commit.
  console.error(
    'pre-commit: WARNING — could not parse context-engine output; rules-in-play report skipped.',
  );
  process.exit(0);
}

// context-engine already separates a trigger that contributed its rules from one
// that merely scored, and explains the latter. Re-deriving that here meant two
// places deciding what "selected" meant — and they disagreed, which is how the
// list came to advertise a trigger whose policy was absent. Read the engine's
// verdict rather than re-deciding it.
const all = r.route?.triggers || [];
const loaded = all.filter((t) => t.loaded).map((t) => t.name);
const skipped = all.filter((t) => !t.loaded);

const inc = r.include || {};
const lines = [];
lines.push('');
lines.push(`  pre-commit — ${changed.length} file(s); rules in play for this change:`);
if (loaded.length) lines.push(`    triggers : ${loaded.join(', ')}`);
for (const t of skipped) {
  lines.push(`    skipped   ${t.name} — ${t.skipReason || 'scored but not loaded'}`);
}
for (const field of ['policies', 'rules', 'skills', 'commands']) {
  const v = inc[field];
  if (Array.isArray(v) && v.length) lines.push(`    ${(field + ':').padEnd(10)}${v.join(', ')}`);
}
const toRead = (r.selected || []).slice(0, 6);
if (toRead.length) lines.push(`    read      ${toRead.join(', ')}`);
lines.push('');
console.error(lines.join('\n'));
process.exit(0);
