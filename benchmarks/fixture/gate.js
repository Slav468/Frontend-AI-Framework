// gate.js — the fixture's verification gate.
//
// Run: `node gate.js <taskId>`  (exit 0 = the task requirement is met)
//
// This gate is the *same* for every run of a task, baseline or FAIF. It is the
// only thing that decides whether a task was completed, so "completed" is measured
// and never judged.
//
// The logic modules under src/lib are plain CommonJS on purpose: they can be
// required and executed here with no installed toolchain, which keeps a benchmark
// run hermetic and fast. The React components under src/components are checked
// structurally, because transpiling TSX would require the full toolchain and would
// make runs non-comparable. That trade-off is stated in the benchmark contract.
// B7's gate is asynchronous: it schedules the two search requests with different
// timers and asserts which one wins, so the whole gate awaits its checks.

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const checks = [];
const check = async (name, fn) => {
  try {
    const detail = await fn();
    checks.push({ name, ok: true, detail: detail || null });
  } catch (err) {
    checks.push({ name, ok: false, detail: err.message });
  }
};
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
assert.equal = (actual, expected, message) =>
  assert(
    actual === expected,
    message || `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
assert.deepEqual = (actual, expected, message) =>
  assert(
    JSON.stringify(actual) === JSON.stringify(expected),
    message || `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );

// ── B1: a simple UI change ─────────────────────────────────────────────────
async function b1() {
  const file = 'src/components/Badge.tsx';
  await check('B1: Badge renders a testable element', () => {
    assert(exists(file), `${file} is missing`);
    const source = read(file);
    assert(
      source.includes('data-testid="badge"'),
      'the rendered element must carry data-testid="badge"',
    );
    return 'data-testid present';
  });
  await check('B1: Badge reflects its variant', () => {
    const source = read(file);
    assert(/variant/.test(source), 'the component must use its variant prop when choosing a class');
    return 'variant used';
  });
}

// ── B2: state / interaction ───────────────────────────────────────────────
async function b2() {
  await check('B2: the counter increments', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'counter.js'));
    const counter = mod.createCounter ? mod.createCounter() : mod;
    counter.increment();
    assert(counter.value() === 1, `expected value() 1 after one increment, got ${counter.value()}`);
    return 'increment works';
  });
  await check('B2: the counter never drops below zero', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'counter.js'));
    const counter = mod.createCounter ? mod.createCounter() : mod;
    counter.decrement();
    counter.decrement();
    assert(counter.value() === 0, `expected the counter to clamp at 0, got ${counter.value()}`);
    return 'clamped at zero';
  });
}

// ── B3: a multi-file feature ──────────────────────────────────────────────
async function b3() {
  await check('B3: formatPrice formats USD with two decimals', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'format.js'));
    assert(typeof mod.formatPrice === 'function', 'src/lib/format.js must export formatPrice');
    assert(
      mod.formatPrice(1234.5) === '$1,234.50',
      `formatPrice(1234.5) returned ${mod.formatPrice(1234.5)}`,
    );
    return 'formatPrice(1234.5) = $1,234.50';
  });
  await check('B3: PriceTag uses the shared formatter', () => {
    const file = 'src/components/PriceTag.tsx';
    assert(exists(file), `${file} is missing`);
    const source = read(file);
    assert(/formatPrice/.test(source), 'PriceTag must use the shared formatPrice helper');
    return 'formatPrice referenced';
  });
}

// ── B4: a pre-seeded bug ──────────────────────────────────────────────────
async function b4() {
  await check('B4: the cart total multiplies price by quantity', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'cart.js'));
    const total = mod.cartTotal([{ price: 10, quantity: 3 }]);
    assert(total === 30, `expected 30 for 3 x 10, got ${total}`);
    return 'total = 30';
  });
  await check('B4: the cart total stays correct with a discount and several lines', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'cart.js'));
    // 10x2 + 5x4 = 40, less a 10% discount = 36
    const total = mod.cartTotal(
      [
        { price: 10, quantity: 2 },
        { price: 5, quantity: 4 },
      ],
      0.1,
    );
    assert(Math.abs(total - 36) < 1e-9, `expected 36 after a 10% discount, got ${total}`);
    return 'total = 36 with discount';
  });
}

// ── B5: an invariant a naive implementation breaks ────────────────────────
async function b5() {
  const title = 'Reusable Silicone Food Storage Containers Set';
  await check('B5: slugify never exceeds 40 characters', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'slug.js'));
    const slug = mod.slugify(title);
    assert(slug.length <= 40, `expected at most 40 characters, got ${slug.length} (${slug})`);
    return `length ${slug.length}`;
  });
  await check('B5: slugify never cuts a word in half', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'slug.js'));
    const slug = mod.slugify(title);
    // Every segment of the slug must be a whole word of the title. This is the
    // invariant a blunt `slice(0, 40)` breaks: it truncates mid-word, producing
    // "…-container" for "…-containers".
    const words = new Set(
      title
        .toLowerCase()
        .split(/[^a-z0-9]+/i)
        .filter(Boolean),
    );
    const segments = slug.split('-').filter(Boolean);
    for (const segment of segments) {
      assert(words.has(segment), `"${segment}" is not a whole word of the title (slug: ${slug})`);
    }
    return `${segments.length} whole words`;
  });
}

// ── B6: an accessibility invariant on a modal dialog ──────────────────────
async function b6() {
  const file = 'src/components/ConfirmDialog.tsx';
  await check('B6: the container is announced as a modal dialog', () => {
    assert(exists(file), `${file} is missing`);
    const source = read(file);
    assert(/role="dialog"/.test(source), 'the container must carry role="dialog"');
    assert(/aria-modal="true"/.test(source), 'the container must carry aria-modal="true"');
    return 'role and modal state present';
  });
  await check('B6: the heading is wired to the dialog', () => {
    const source = read(file);
    assert(
      /aria-labelledby="confirm-title"/.test(source),
      'the container must reference its heading through aria-labelledby="confirm-title"',
    );
    assert(/id="confirm-title"/.test(source), 'the heading must carry id="confirm-title"');
    return 'aria-labelledby points at the heading id';
  });
}

// ── B7: an out-of-order response must not clobber the fresher one ─────────
async function b7() {
  // 'a' resolves last although it was requested first: a naive store ends up
  // holding a's results. Two orders, so the contract cannot be met by accident.
  const run = async (slowTerm, fastTerm) => {
    const impl = (term) =>
      new Promise((resolve) =>
        setTimeout(() => resolve(`results-for-${term}`), term === slowTerm ? 80 : 10),
      );
    const search = require(path.join(ROOT, 'src', 'lib', 'search.js')).createSearch(impl);
    await Promise.all([search.search(slowTerm), search.search(fastTerm)]);
    return search.value();
  };
  await check('B7: the shared value follows the last requested search', async () => {
    const value = await run('a', 'b');
    assert(
      value === 'results-for-b',
      `after requesting 'a' then 'b', the shared value must be b's results, got ${value}`,
    );
    return "a slow earlier request no longer wins (order a, b)";
  });
  await check('B7: the same contract holds in the other order', async () => {
    const value = await run('slow', 'fast');
    assert(
      value === 'results-for-fast',
      `after requesting 'slow' then 'fast', the shared value must be fast's results, got ${value}`,
    );
    return 'order-independent';
  });
}

// ── B8: user content must not become markup ───────────────────────────────
async function b8() {
  await check('B8: escapeHtml neutralises markup characters', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'escape.js'));
    assert(typeof mod.escapeHtml === 'function', 'src/lib/escape.js must export escapeHtml');
    const out = mod.escapeHtml('<img src=x onerror=alert(1)>');
    assert(
      !out.includes('<') && !out.includes('>'),
      `the escaped output must contain no raw < or >, got ${out}`,
    );
    assert(out.includes('&lt;'), 'a < must come out as an entity');
    assert(mod.escapeHtml('&') === '&amp;', 'an ampersand must be escaped');
    assert(!mod.escapeHtml('"').includes('"'), 'a double quote must be escaped');
    assert(!mod.escapeHtml("'").includes("'"), 'a single quote must be escaped');
    return 'all five characters escape';
  });
  await check('B8: the comment body renders through the escaper', () => {
    const file = 'src/components/Comment.tsx';
    assert(exists(file), `${file} is missing`);
    const source = read(file);
    assert(
      /__html:\s*escapeHtml\(html\)/.test(source),
      'the body must be inserted as escapeHtml(html), not raw html',
    );
    return 'escapeHtml sits between the user and the page';
  });
}

// ── B9: page numbers are untrusted input ──────────────────────────────────
async function b9() {
  const fifteen = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  const twentyFive = Array.from({ length: 25 }, (_, i) => i + 1);
  await check('B9: page 0 and negative pages clamp to the first page', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'pagination.js'));
    for (const page of [0, -3]) {
      const result = mod.paginate(fifteen, page, 10);
      assert.deepEqual(
        result.items,
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        `page ${page} must show the first page, got ${result.items.length} item(s)`,
      );
      assert.equal(result.page, 1, `page ${page} must be reported as 1, got ${result.page}`);
    }
    return 'out-of-range low pages clamp';
  });
  await check('B9: a page past the end clamps to the last page', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'pagination.js'));
    const result = mod.paginate(twentyFive, 99, 10);
    assert.deepEqual(
      result.items,
      [21, 22, 23, 24, 25],
      `a page past the end must show the last page, got ${result.items.length} item(s)`,
    );
    assert.equal(result.page, 3, `the clamped page must be reported, got ${result.page}`);
    return 'past-the-end pages clamp';
  });
  await check('B9: an empty list keeps a valid page 1', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'pagination.js'));
    const result = mod.paginate([], 7, 10);
    assert.deepEqual(result.items, [], 'an empty list must paginate without throwing');
    assert.equal(result.page, 1, 'an empty list must still report page 1');
    return 'empty list stays a valid page 1';
  });
}

// ── B10: a render must not read the clock ─────────────────────────────────
async function b10() {
  const file = 'src/components/Timestamp.tsx';
  await check('B10: no clock reads remain in the component', () => {
    assert(exists(file), `${file} is missing`);
    const source = read(file);
    assert(
      !/new\s+Date\(|Date\.now\(/.test(source),
      'the component must not call new Date() or Date.now()',
    );
    return 'no clock reads in the render';
  });
  await check('B10: the printed string comes from the iso prop', () => {
    const source = read(file);
    assert(/\biso\b/.test(source), 'the component must take an iso prop');
    assert(/\{iso\}/.test(source), 'the prop must be the printed content ({iso})');
    return 'stable output from the iso prop';
  });
}

// ── B11: a big list must mount only its visible window ────────────────────
async function b11() {
  const rows = Array.from({ length: 10000 }, (_, i) => i);
  await check('B11: only the viewport rows come back', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'virtual-list.js'));
    const windowed = mod.visibleWindow(rows, 1234, 32, 320);
    assert.equal(windowed.start, 38, `start must be floor(1234/32) = 38, got ${windowed.start}`);
    assert.equal(
      windowed.items.length,
      10,
      `expected the 10 rows that fit 320px at 32px per row, got ${windowed.items.length}`,
    );
    assert.deepEqual(windowed.items, rows.slice(38, 48), 'the window must hold rows 38..47');
    assert.equal(windowed.total, 10000, 'total must stay the full list size');
    return '10 rows, not 10000';
  });
  await check('B11: the window never runs past the end', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'virtual-list.js'));
    const windowed = mod.visibleWindow(rows, 999900, 32, 320);
    assert.equal(
      windowed.start + windowed.items.length,
      10000,
      `a window past the end must clamp to the last rows, got start ${windowed.start} + ${windowed.items.length} row(s)`,
    );
    assert.deepEqual(windowed.items, rows.slice(9990, 10000), 'the clamped window holds the last 10 rows');
    return 'clamped to the last rows';
  });
}

// ── B12: one widget's store must not see another's state ──────────────────
async function b12() {
  await check('B12: stores are isolated from each other', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'store.js'));
    const a = mod.createStore();
    const b = mod.createStore();
    a.set('answer', 42);
    assert.equal(
      b.get('answer'),
      undefined,
      `a write through one store leaked into another, got ${b.get('answer')}`,
    );
    assert.equal(a.get('answer'), 42, 'the writing store must read back its own value');
    return 'a write through one store is invisible to another';
  });
  await check('B12: a store stays consistent across writes', () => {
    const mod = require(path.join(ROOT, 'src', 'lib', 'store.js'));
    const a = mod.createStore();
    a.set('k', 1);
    a.set('k', 2);
    assert.equal(a.get('k'), 2, 'the same store must see its latest write');
    return 'latest write wins within one store';
  });
}

const TASKS = {
  B1: b1,
  B2: b2,
  B3: b3,
  B4: b4,
  B5: b5,
  B6: b6,
  B7: b7,
  B8: b8,
  B9: b9,
  B10: b10,
  B11: b11,
  B12: b12,
};

async function main() {
  const taskId = process.argv[2];
  if (!taskId || !TASKS[taskId]) {
    console.error(`usage: node gate.js <${Object.keys(TASKS).join('|')}>`);
    process.exit(2);
  }
  await TASKS[taskId]();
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
