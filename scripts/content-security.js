// content-security.js — static content safety validator.
//
// Scans authored content layers (skills, rules, standards, workflows, commands,
// playbooks, checklists, personas, prompts) for dangerous code patterns that an
// agent or a human might copy-paste into a project:
//
//   a) eval() / new Function() / setTimeout(string) — arbitrary code execution
//   b) innerHTML / outerHTML / document.write — DOM-based XSS
//   c) dangerouslySetInnerHTML — React XSS sink
//   d) CSP disable / unsafe-inline in meta tags — Content Security Policy bypass
//   e) exec / spawn with shell: true — shell injection
//
// Usage: node scripts/content-security.js [dirs...]
//   Dirs default to the authored content layers. Exit 0 = clean, 1 = problems.
//
// Exit 1 is reserved for unsafe patterns found. Exit 0 when nothing is unsafe.
//
// Nothing in this module modifies the repository — it is read-only.
//
// This is a static, text-based scan. A pattern inside a fenced code block that is
// clearly an example of what NOT to do (e.g. "never use eval()") is still flagged
// — the reviewer decides. The goal is to make unsafe patterns visible, not to
// block legitimate educational content.

'use strict';

const fs = require('fs');
const path = require('path');

// Layers where agents and humans author code examples and guidance that can be
// copied into a project. Scaffold / data layers are excluded.
const DEFAULT_DIRS = [
  'skills',
  'standards',
  'playbooks',
  'rules',
  'workflows',
  'commands',
  'checklists',
  'personas',
  'prompts',
];

// Unsafe patterns with human-readable explanations. Each is a [name, regex]
// pair; the regex is case-insensitive and matches the dangerous construct
// regardless of surrounding whitespace or quoting.
const UNSAFE_PATTERNS = [
  ['eval()', /\beval\s*\(\s*['"]?[^'"]*['"]?\s*\)/],
  ['new Function()', /\bnew\s+Function\s*\(\s*['"]?[^'"]*['"]?\s*\)/],
  ['setTimeout(string)', /\bsetTimeout\s*\(\s*['"]/],
  ['setInterval(string)', /\bsetInterval\s*\(\s*['"]/],
  ['innerHTML / outerHTML', /\b(?:inner|outer)HTML\s*=/],
  ['document.write()', /\bdocument\s*\.\s*write\s*\(/],
  ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
  ['exec / spawn shell:true', /\b(?:exec|spawn)\s*\([^)]*\bshell\s*:\s*true\b/],
  ['CSP unsafe-inline', /content-security-policy[^>]*unsafe-inline/i],
  ['CSP disabled', /content-security-policy[^>]*(?:none|'none')/i],
];

// Files allowed to contain unsafe patterns (e.g. a skill that teaches "don't do
// this" and shows the dangerous pattern as a negative example).
const ALLOWLIST = new Set([
  'skills/html/security.md',
  'skills/javascript/security.md',
  'skills/quality/security-review.md',
  'skills/react/jsx-security.md',
  'skills/security/dom-and-js-hardening.md',
  'skills/security/http-security-headers.md',
  'standards/security/security.md',
  'rules/frontend/react.md',
  'rules/frontend/security.md',
  'workflows/review/security-audit.md',
  'personas/security-reviewer.md',
]);

function walk(dir, arr, root) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, arr, root);
    else if (e.name.endsWith('.md')) {
      const rel = path.relative(root, p).replace(/\\\\/g, '/');
      arr.push({ p, rel });
    }
  }
}

function stripFences(raw) {
  return raw.replace(/```[\s\S]*?```/g, ' ');
}

function findUnsafe(raw) {
  const problems = [];
  const noFences = stripFences(raw);
  for (const [name, re] of UNSAFE_PATTERNS) {
    if (re.test(noFences)) problems.push(name);
  }
  return problems;
}

const dirArgument = process.argv.find((arg) => arg === '--dir' || arg === '-d');
let dirs;
let root;

if (dirArgument && process.argv[process.argv.indexOf(dirArgument) + 1]) {
  const dirValue = process.argv[process.argv.indexOf(dirArgument) + 1];
  root = path.resolve(dirValue);
  dirs = [''];
} else {
  dirs = DEFAULT_DIRS;
  root = path.resolve(__dirname, '..');
}

const problems = [];
let filesTotal = 0;

for (const d of dirs) {
  const files = [];
  const scanDir = d === '' ? root : path.join(root, d);
  walk(scanDir, files, scanDir); // scanDir = directory root, so rel is dir-relative
  for (const { p, rel } of files) {
    filesTotal++;
    const repoRel = d === '' ? rel : path.join(d, rel).replace(/\\/g, '/');
    if (ALLOWLIST.has(repoRel)) continue;
    const raw = fs.readFileSync(p, 'utf8');
    const hits = findUnsafe(raw);
    for (const hit of hits) {
      problems.push(`${repoRel}: unsafe pattern "${hit}"`);
    }
  }
}

console.log('content-security scanned:', filesTotal, 'md files in', dirs.join(', '));
if (problems.length === 0) {
  console.log('OK: no unsafe code patterns found.');
} else {
  console.log('PROBLEMS (' + problems.length + '):');
  problems.slice(0, 80).forEach((x) => console.log(' - ' + x));
  const extra = problems.length - 80;
  if (extra > 0) console.log(`   … and ${extra} more.`);
}
process.exit(problems.length ? 1 : 0);
