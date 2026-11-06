// scripts/language-report.js — reports the language share of Markdown files.
//
// Usage:
//   node scripts/language-report.js                     // root + docs/
//   node scripts/language-report.js --paths scripts rules
//   node scripts/language-report.js --json              // machine-readable
//
// A file is RU if Cyrillic share > 50%, EN if < 5%, MIXED between.
//
// Zero-dependency, plain Node.js.
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const paths = [];
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--paths') {
      while (i + 1 < argv.length && !argv[i + 1].startsWith('--')) paths.push(argv[++i]);
    } else if (a.startsWith('--paths=')) {
      paths.push(...a.slice(8).split(','));
    } else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/language-report.js [--paths <dir>...] [--json]');
      process.exit(0);
    }
  }
  return { paths, json };
}

function cyrillicShare(text) {
  const letters = text.match(/[a-zA-Zа-яё]/g) || [];
  if (letters.length === 0) return 0;
  const cyr = letters.filter((ch) => /[а-яё]/i.test(ch)).length;
  return cyr / letters.length;
}

function languageOf(share) {
  if (share > 0.5) return 'RU';
  if (share < 0.05) return 'EN';
  return 'MIXED';
}

function findMdFiles(dir) {
  const out = [];
  const stack = [dir];
  while (stack.length) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== '.git') stack.push(full);
      } else if (entry.name.endsWith('.md')) {
        out.push(full);
      }
    }
  }
  return out.sort();
}

function main() {
  const { paths, json } = parseArgs(process.argv.slice(2));
  const roots = paths.length ? paths : ['', 'docs'];
  const results = [];

  for (const root of roots) {
    const dir = path.join(ROOT, root);
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
    for (const file of findMdFiles(dir)) {
      const text = fs.readFileSync(file, 'utf-8');
      const share = cyrillicShare(text);
      results.push({
        file: path.relative(ROOT, file),
        share: Math.round(share * 1000) / 10,
        language: languageOf(share),
      });
    }
  }

  // de-duplicate (root walk already covers docs/, avoid double counting)
  const seen = new Set();
  const unique = [];
  for (const r of results) {
    if (!seen.has(r.file)) {
      seen.add(r.file);
      unique.push(r);
    }
  }

  unique.sort((a, b) => a.file.localeCompare(b.file));

  const summary = { RU: 0, EN: 0, MIXED: 0 };
  for (const r of unique) summary[r.language]++;

  if (json) {
    console.log(JSON.stringify({ roots, summary, files: unique }, null, 2));
    return;
  }

  console.log(`Language report for: ${roots.join(', ') || 'root + docs/'}`);
  console.log(
    `Total: ${unique.length} files — RU: ${summary.RU}, EN: ${summary.EN}, MIXED: ${summary.MIXED}`,
  );
  console.log('');

  const byLang = {};
  for (const r of unique) (byLang[r.language] || (byLang[r.language] = [])).push(r);

  for (const lang of ['RU', 'EN', 'MIXED']) {
    const files = byLang[lang] || [];
    if (!files.length) continue;
    console.log(`## ${lang} (${files.length})`);
    for (const f of files) {
      console.log(`  ${String(f.share).padStart(6)}%  ${f.file}`);
    }
    console.log('');
  }
}

main();

module.exports = { cyrillicShare, languageOf, findMdFiles };
