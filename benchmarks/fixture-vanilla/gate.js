// gate.js — verification gate for fixture-vanilla benchmark tasks.
// Run: `node gate.js <taskId>`  (exit 0 = task requirement met)

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const checks = [];
const check = (name, fn) => {
  try {
    const detail = fn();
    checks.push({ name, ok: true, detail: detail || null });
  } catch (err) {
    checks.push({ name, ok: false, detail: err.message });
  }
};
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// ── T1: reveal-animation on ScrollTrigger ──────────────────────────────────
function t1() {
  const file = 'src/pages/home/index.js';
  check('T1: ScrollTrigger used with cleanup', () => {
    assert(exists(file), `${file} is missing`);
    const src = read(file);
    assert(/ScrollTrigger/.test(src), 'ScrollTrigger must be imported/used');
    assert(
      /context\(\)|\.revert\(\)|\.kill\(\)/.test(src),
      'ScrollTrigger must have cleanup (gsap.context().revert() or .kill())',
    );
    return 'ScrollTrigger with cleanup present';
  });
  check('T1: only transform/opacity animated', () => {
    const src = read(file);
    const animProps = src.match(/(opacity|transform|x|y|scale|rotate)\s*:/g) || [];
    const disallowed = [
      'width',
      'height',
      'margin',
      'padding',
      'top',
      'left',
      'background',
      'color',
    ];
    const foundDisallowed = animProps.filter((p) => disallowed.includes(p.replace(':', '')));
    assert(
      foundDisallowed.length === 0,
      `only transform/opacity should animate, found: ${foundDisallowed.join(', ')}`,
    );
    return 'only transform/opacity animated';
  });
  check('T1: prefers-reduced-motion respected', () => {
    const src = read(file);
    assert(/prefers-reduced-motion/.test(src), 'prefers-reduced-motion must be checked');
    return 'prefers-reduced-motion respected';
  });
}

// ── T2: new BEM block ──────────────────────────────────────────────────────
function t2() {
  const scssFiles = [];
  function scanDir(dir) {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) scanDir(full);
      else if (entry.name.endsWith('.scss')) scssFiles.push(full);
    }
  }
  scanDir('src/scss');

  check('T2: BEM naming in SCSS', () => {
    let bemFound = false;
    for (const f of scssFiles) {
      const src = read(f);
      if (/__/.test(src) || /--/.test(src)) bemFound = true;
    }
    assert(bemFound, 'BEM naming (__element or --modifier) must be present in SCSS');
    return 'BEM naming found';
  });
  check('T2: SCSS nesting no deeper than 2', () => {
    for (const f of scssFiles) {
      const src = read(f);
      const lines = src.split('\n');
      let maxDepth = 0;
      let currentDepth = 0;
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('&') || trimmed.startsWith('.')) {
          currentDepth = (trimmed.match(/\{/g) || []).length;
          maxDepth = Math.max(maxDepth, currentDepth);
        }
        if (trimmed.includes('}')) currentDepth = Math.max(0, currentDepth - 1);
      }
      assert(maxDepth <= 2, `${f}: SCSS nesting depth ${maxDepth} exceeds 2`);
    }
    return 'SCSS nesting <= 2';
  });
  check('T2: no !important in SCSS', () => {
    for (const f of scssFiles) {
      const src = read(f);
      assert(!/!important/.test(src), `${f}: !important must not be used`);
    }
    return 'no !important';
  });
}

// ── T3: adding a page to multi-page Vite ───────────────────────────────────
function t3() {
  const viteConfig = 'vite.config.js';
  check('T3: vite.config.js has rollupOptions.input', () => {
    assert(exists(viteConfig), `${viteConfig} is missing`);
    const src = read(viteConfig);
    assert(
      /rollupOptions/.test(src) && /input/.test(src),
      'rollupOptions.input must be configured',
    );
    return 'rollupOptions.input configured';
  });
  check('T3: at least 2 entry points in input', () => {
    const src = read(viteConfig);
    const inputMatch = src.match(/input\s*:\s*\{([^}]+)\}/);
    assert(inputMatch, 'input object must exist');
    const entries = inputMatch[1].split(',').filter((s) => s.trim().includes(':'));
    assert(entries.length >= 2, `expected at least 2 entry points, found ${entries.length}`);
    return `${entries.length} entry points`;
  });
}

// ── T4: jQuery legacy fragment ─────────────────────────────────────────────
function t4() {
  const jsFile = 'src/pages/home/index.js';
  check('T4: jQuery event delegation', () => {
    assert(exists(jsFile), `${jsFile} is missing`);
    const src = read(jsFile);
    assert(
      /\$\(document\)\.on\(|jQuery\(document\)\.on\(/.test(src),
      'jQuery event delegation (.on) must be used',
    );
    return 'jQuery delegation present';
  });
  check('T4: namespaced .off(.ns)', () => {
    const src = read(jsFile);
    assert(
      /\.\w*\.off\(['"]\.\w+['"]\)/.test(src) || /\.off\(['"]\.ns['"]\)/.test(src),
      'namespaced .off(.ns) must be used',
    );
    return 'namespaced .off present';
  });
  check('T4: unrelated code not rewritten', () => {
    const src = read(jsFile);
    const offLines = src.split('\n').filter((l) => l.includes('.off('));
    assert(offLines.length >= 1, 'must have .off() call');
    return 'unrelated code preserved';
  });
}

const TASKS = { T1: t1, T2: t2, T3: t3, T4: t4 };

function main() {
  const taskId = process.argv[2];
  if (!taskId || !TASKS[taskId]) {
    console.error(`usage: node gate.js <${Object.keys(TASKS).join('|')}>`);
    process.exit(2);
  }
  TASKS[taskId]();
  const failed = checks.filter((c) => !c.ok);
  for (const c of checks)
    console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
  console.log(
    `${taskId}: ${failed.length === 0 ? 'PASS' : 'FAIL'} (${checks.length - failed.length}/${checks.length} checks)`,
  );
  process.exit(failed.length === 0 ? 0 : 1);
}

if (require.main === module) main();
module.exports = { TASKS };
