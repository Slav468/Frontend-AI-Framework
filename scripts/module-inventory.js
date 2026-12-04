#!/usr/bin/env node
// scripts/module-inventory.js — inventory of scripts/, and the facts the module
// audit report is derived from.
//
// A report of hand-kept tables rots silently: a module gets added, the report
// does not mention it, and the report is wrong while looking authoritative. This
// regenerates the machine-checkable half — size, purpose, entry point, dependents
// — so `docs/MODULE-AUDIT.md` can carry judgement on top of facts that cannot
// drift.
//
// Usage:
//   node scripts/module-inventory.js            # human table
//   node scripts/module-inventory.js --json     # machine-readable
//   node scripts/module-inventory.js --orphans  # modules nothing references
//   node scripts/module-inventory.js --check    # exit 1 on drift, never writes
//   node scripts/module-inventory.js --sync     # rewrite docs/MODULE-AUDIT.md
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.faif',
  '.cline-home',
  'coverage',
  'evals',
  'docs',
]);

function repoBlob() {
  const out = [];
  (function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      if (SKIP_DIRS.has(name)) continue;
      const p = path.join(dir, name);
      let st;
      try {
        st = fs.statSync(p);
      } catch {
        continue;
      }
      if (st.isDirectory()) {
        walk(p);
        continue;
      }
      if (/\.(js|json|md|yml|yaml)$/.test(name)) {
        try {
          out.push(fs.readFileSync(p, 'utf8'));
        } catch {
          /* unreadable */
        }
      }
    }
  })(ROOT);
  return out.join('\n');
}

/**
 * The header comment: this repository keeps the "what is this for" there.
 *
 * Only the leading comment block counts. Reading a fixed window of lines
 * instead runs into code once a module opens with a shebang plus its
 * requires, and the "purpose" column fills with `const fs = require(...)` —
 * true, and useless as a description.
 */
function purpose(text) {
  const lines = text.split('\n');
  // Two passes. The strict one reads only the header block, which ends at the
  // first line of code. A module may open with a shebang and its requires
  // before saying anything, so the fallback scans the preamble for the nearest
  // comment instead of giving up and printing a blank cell.
  const describe = (line) => {
    const inner = line
      .replace(/^\/\*+/, '')
      .replace(/\*+\/$/, '')
      .replace(/^\*+ ?/, '');
    return inner
      .replace(/^\/\//, '')
      .replace(/^#!.*/, '')
      .replace(/^'use strict';?$/, '')
      .trim();
  };
  const strict = [];
  for (const raw of lines) {
    const t = raw.trim();
    if (t === '') break;
    if (!/^(\/\/|#!|\/\*|\*)/.test(t)) break;
    const line = describe(t);
    if (line === '' || line.startsWith('/')) continue; // wrapped URL continuation
    strict.push(line);
    if (strict.length >= 2) break;
  }
  // The fallback stays inside the preamble. Reaching further down finds a
  // comment about one specific bug and presents it as the module's purpose,
  // which reads as authoritative and is not.
  const out = strict.slice();
  if (out.length === 0) {
    for (const raw of lines.slice(0, 10)) {
      const t = raw.trim();
      if (!/^(\/\/|#!|\/\*|\*)/.test(t)) continue;
      const line = describe(t);
      if (line === '' || line.startsWith('/')) continue;
      out.push(line);
      if (out.length >= 2) break;
    }
  }
  const joined = out.join(' ');
  if (joined.length <= 130) return joined;
  const clipped = joined.slice(0, 129).trimEnd() + '…';
  // Truncation can cut inside an inline-code span. A dangling backtick then
  // opens a span that swallows the rest of the rendered paragraph, so drop it.
  return (clipped.match(/`/g) || []).length % 2 === 1
    ? clipped.replace(/`(?=[^`]*$)/, '')
    : clipped;
}

function requiredBy(name) {
  const text = fs.readFileSync(path.join(SCRIPTS, name), 'utf8');
  const deps = [];
  const re = /require\((["'])(\.\/[^"']+)\1\)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const d = m[2].replace(/^\.\//, '');
    if (deps.includes(d) === false) deps.push(d);
  }
  return deps;
}

function build() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const files = fs.readdirSync(SCRIPTS).filter((f) => f.endsWith('.js'));
  const blob = repoBlob();

  const modules = files.map((name) => {
    const text = fs.readFileSync(path.join(SCRIPTS, name), 'utf8');
    let entryPoint = null;
    for (const [k, v] of Object.entries(pkg.scripts)) {
      if (v.includes('scripts/' + name)) {
        entryPoint = k;
        break;
      }
    }
    const base = name.replace(/\.js$/, '');
    const referenced = new RegExp('["\'./]' + base + '["\'./]').test(blob);
    return {
      name,
      lines: text.split('\n').length,
      purpose: purpose(text),
      entryPoint,
      requires: requiredBy(name),
      // A module with no npm entry that nothing references is dead: nothing can
      // call it, by hand or by script.
      status: entryPoint ? 'entry' : referenced ? 'library' : 'ORPHAN',
    };
  });

  modules.sort((a, b) => b.lines - a.lines || a.name.localeCompare(b.name));
  const total = modules.reduce((s, m) => s + m.lines, 0);
  return {
    schemaVersion: 1,
    engine: 'module-inventory-v1',
    moduleCount: modules.length,
    totalLines: total,
    entries: modules.filter((m) => m.status === 'entry').length,
    libraries: modules.filter((m) => m.status === 'library').length,
    orphans: modules.filter((m) => m.status === 'ORPHAN').map((m) => m.name),
    modules,
  };
}

/** Re-pad a block of consecutive table rows so the raw Markdown stays aligned. */
function padBlock(rows) {
  const width = [];
  for (const { cells } of rows) {
    cells.forEach((c, i) => {
      width[i] = Math.max(width[i] || 0, c.length);
    });
  }
  return rows.map(({ cells, sep }) => {
    const body = cells.map((c, i) => (sep ? '-'.repeat(width[i]) : c.padEnd(width[i])));
    return '| ' + body.join(' | ') + ' |';
  });
}

/** Split a table row into cells, treating `\|` as content rather than a separator. */
function splitRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
}

const isSep = (line) => /^\|(?:\s*-{3,}\s*\|)+\s*$/.test(line);

const PURPOSE_START = '<!-- purpose:start -->';
const PURPOSE_END = '<!-- purpose:end -->';

/**
 * Render the purpose of each module as a list below its family's table.
 *
 * The purpose used to be a column of the table. It is a median of 129
 * characters, and a table row cannot wrap: beside four short columns the row
 * came out at 216 characters, past any line limit a reader would accept. A list
 * item wraps, so moving the same text out of the cell keeps every word of it
 * and leaves the table four columns wide. Nothing is lost but the table shape.
 */
function purposeList(mods) {
  // Blank lines around both markers: an HTML comment interrupts a list, so
  // without them mdcheck reads the list as starting inside the comment. The
  // caller supplies the blank line before the block.
  const out = [PURPOSE_START, ''];
  for (const m of mods) {
    const line = `- \`${m.name}\` — ${m.purpose || '—'}`;
    let cur = '';
    for (const w of line.split(/\s+/)) {
      if (!cur) {
        cur = w;
        continue;
      }
      if ([...(cur + ' ' + w)].length <= 170) {
        cur += ' ' + w;
        continue;
      }
      out.push(cur);
      cur = '  ' + w;
    }
    out.push(cur);
  }
  out.push('', PURPOSE_END);
  return out;
}

/**
 * Rewrite the purpose cell of every module row in the report in place.
 *
 * The report groups modules by family, and that grouping is judgement rather
 * than fact, so it stays hand-written. Everything inside a row is not, which
 * is why this updates the cell instead of regenerating the section.
 */
function syncDoc(file, write = true) {
  const report = build();
  const byName = new Map(report.modules.map((m) => [m.name, m]));
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  let updated = 0;
  const missing = [];

  const out = [];
  let block = [];
  let blockMods = null;
  // Purpose lists print in place of the markers, not at flush time. Printing
  // them from flush put a fresh list before the old one on every rerun, so the
  // report grew a duplicate list per family per sync.
  let pending = null;
  const flush = () => {
    if (block.length === 0) return;
    out.push(...padBlock(block));
    if (blockMods) pending = blockMods;
    block = [];
    blockMods = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Replace a previously generated list: drop the old one, print the new one
    // where it stood. Stopping at the first end marker and refusing to cross a
    // heading keeps an unbalanced pair from swallowing the families between it.
    if (line.trim() === PURPOSE_START) {
      flush();
      let end = i + 1;
      while (end < lines.length && lines[end].trim() !== PURPOSE_END) end++;
      const crossed = lines
        .slice(i + 1, end)
        .some((l) => l.startsWith('### ') || l.trim() === PURPOSE_START);
      if (end < lines.length && !crossed) {
        // No leading blank here: the one already in the file before the marker
        // is the separator, and adding one more grows a blank line per sync.
        out.push(...purposeList(pending || []));
        pending = null;
        i = end;
        continue;
      }
    }
    const isTableLine = line.startsWith('|') && line.trimEnd().endsWith('|');
    if (!isTableLine) {
      flush();
      // A heading or the end of the file closes the family: if it never had a
      // marker, print its list now so no family is left without one.
      if (pending && (line.startsWith('### ') || i === lines.length - 1)) {
        if (out.length > 0 && out[out.length - 1] !== '') out.push('');
        out.push(...purposeList(pending));
        // The replace path inherits this blank from the old block it consumed;
        // a freshly written list has to bring its own.
        if (line.startsWith('### ')) out.push('');
        pending = null;
      }
      out.push(line);
      continue;
    }
    const cells = splitRow(line);
    const sep = isSep(line);
    block.push({ cells, sep });
    if (sep) continue;
    const name = (cells[0] || '').match(/^`([^`]+\.js)`$/);
    // 5 columns is the old shape with purpose in it, 4 the current one. Both are
    // accepted so a report written by the previous generator still syncs.
    if (!name || (cells.length !== 5 && cells.length !== 4)) continue;
    const mod = byName.get(name[1]);
    if (!mod) {
      missing.push(name[1]);
      continue;
    }
    (blockMods = blockMods || []).push(mod);
    const row = block[block.length - 1];
    // Role, line count and entry point are facts, not judgement: a module grows
    // every time it is edited, and a stale count is how the family totals in the
    // headings stop summing to the total above them.
    const role = mod.status === 'ORPHAN' ? '**ORPHAN**' : mod.status;
    const fixes = [
      [1, String(mod.lines)],
      [2, role],
      [3, mod.entryPoint || '—'],
    ];
    for (const [col, value] of fixes) {
      if (row.cells[col] !== value) {
        row.cells[col] = value;
        updated++;
      }
    }
    // Drop the purpose cell; its text moves to the list below the table. Every
    // row in the block shrinks together, so the header, the separator and the
    // body keep one width.
    for (const r of block) {
      if (r.cells.length > 4) {
        r.cells.length = 4;
        updated++;
      }
    }
  }
  flush();
  if (pending) {
    if (out.length > 0 && out[out.length - 1] !== '') out.push('');
    out.push(...purposeList(pending));
    pending = null;
  }

  if (missing.length > 0) {
    throw new Error('modules in the report are absent from scripts/: ' + missing.join(', '));
  }

  // Headings first, then the total: the total is a sum over the headings, so
  // summing the old ones and correcting them afterwards leaves the two disagree
  // by exactly the drift this run just repaired.
  const doc = refreshHeadings(out.join('\n'), () => updated);
  const next = refreshSummaryRows(
    refreshShapeTotal(doc, () => updated),
    report,
    () => updated,
  );
  const before = lines.join('\n');
  if (write) fs.writeFileSync(file, next);
  // "changed" compares against what was on disk when the run started, so a
  // --check can report drift without ever writing the file — health runs this
  // mode, and a check that rewrites the doc it verifies invalidates the
  // MANIFEST hash of docs/ and turns one failure into a second one.
  return { updated, changed: next !== before };
}

/**
 * The other Shape-table rows (module count, npm entry points, libraries,
 * orphans) are the same arithmetic as the family tables, one level up — but
 * unlike "total lines" they were left hand-kept and silently drifted (156
 * modules vs the real 175). Sync them from the report like everything else.
 */
function refreshSummaryRows(text, report, bump) {
  const rows = [
    ['modules under `scripts/`', report.moduleCount],
    ['npm entry points', report.entries],
    ['libraries (used via `require`, no entry)', report.libraries],
    ['orphans (no entry, referenced by nothing)', report.orphans.length],
  ];
  let out = text;
  for (const [label, value] of rows) {
    const labelRe = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(
      new RegExp('(\\| ' + labelRe + ' +\\| +)([\\d ]+)( \\|)'),
      (m, head, current, tail) => {
        if (Number(current.replace(/ /g, '')) === value) return m;
        bump();
        // Keep the column padded to the width the old value occupied
        // (left-aligned, the table's canonical look): a bare
        // `head + value + tail` collapses the Shape table on every width
        // change, and the next --check then fights its own last output.
        return head + String(value).padEnd(current.length) + tail;
      },
    );
  }
  return out;
}

/**
 * Rewrite the "— N modules, M lines" tail of every family heading from the rows
 * beneath it.
 *
 * The grouping is hand judgement, but the counts are arithmetic over rows this
 * script just rewrote. Leaving them by hand means editing any module makes the
 * heading disagree with the table directly below it — which is exactly the
 * drift the table was introduced to remove.
 */
function refreshHeadings(text, bump) {
  const lines = text.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^(### .+ — )(\d+)( modules, )(\d+)( lines)$/);
    if (!h) {
      out.push(lines[i]);
      continue;
    }
    let mods = 0;
    let lineSum = 0;
    for (let j = i + 1; j < lines.length; j++) {
      if (lines[j].startsWith('### ')) break;
      const row = lines[j].match(/^\| `[^`]+\.js`/);
      if (!row) continue;
      const cells = lines[j].split(/(?<!\\)\|/).map((c) => c.trim());
      const n = Number(cells[2]);
      if (Number.isFinite(n)) {
        mods++;
        lineSum += n;
      }
    }
    if (mods === 0 || (mods === Number(h[2]) && lineSum === Number(h[4]))) {
      out.push(lines[i]);
      continue;
    }
    out.push(h[1] + mods + h[3] + lineSum + h[5]);
    bump();
  }
  return out.join('\n');
}

/**
 * The "total lines" row of the Shape table is the same arithmetic one level up:
 * the sum of the family rows. Leaving it by hand is the same drift in a
 * different cell.
 */
function refreshShapeTotal(text, bump) {
  const sum = text.split('\n').reduce((acc, line) => {
    const h = line.match(/^### .+ — \d+ modules, (\d+) lines$/);
    return acc + (h ? Number(h[1]) : 0);
  }, 0);
  return text.replace(/(\| total lines +\| +)([\d ]+)( \|)/, (m, head, current, tail) => {
    // Compare digits, not the padded cell: spacing around the number is
    // alignment, the number is the fact.
    if (Number(current.replace(/ /g, '')) === sum) return m;
    bump();
    const grouped = String(sum).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return head + grouped + tail;
  });
}

function main() {
  const args = process.argv.slice(2);
  const report = build();
  if (args.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else if (args.includes('--orphans')) {
    if (report.orphans.length === 0) console.log('OK: no orphan modules under scripts/.');
    else {
      console.log('ORPHAN modules (no npm entry, referenced by nothing):');
      for (const n of report.orphans) console.log('  - ' + n);
    }
  } else if (args.includes('--sync')) {
    const file = path.join(ROOT, 'docs', 'MODULE-AUDIT.md');
    const n = syncDoc(file);
    console.log(
      `synced ${n.updated} cells/headings in docs/MODULE-AUDIT.md (line counts, role, entry point, purpose, family totals)`,
    );
  } else if (args.includes('--check')) {
    const file = path.join(ROOT, 'docs', 'MODULE-AUDIT.md');
    if (syncDoc(file, false).changed) {
      console.error('docs/MODULE-AUDIT.md drifted — run node scripts/module-inventory.js --sync');
      process.exit(1);
    }
    console.log('OK: docs/MODULE-AUDIT.md in sync with scripts/.');
  } else {
    console.log(`scripts/: ${report.moduleCount} modules, ${report.totalLines} lines`);
    console.log(
      `  entry points: ${report.entries}   libraries: ${report.libraries}   orphans: ${report.orphans.length}`,
    );
    console.log('');
    console.log('| module | lines | role | entry | purpose |');
    console.log('| --- | --- | --- | --- | --- |');
    for (const m of report.modules) {
      const role = m.status === 'ORPHAN' ? '**ORPHAN**' : m.status;
      const purposeCell = m.purpose.replace(/\|/g, '\\|') || '—';
      console.log(
        `| \`${m.name}\` | ${m.lines} | ${role} | ${m.entryPoint || '—'} | ${purposeCell} |`,
      );
    }
  }
  return report.orphans.length > 0 ? 1 : 0;
}

module.exports = { build };

if (require.main === module) {
  process.exit(main());
}
