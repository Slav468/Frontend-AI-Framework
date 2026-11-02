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

// ── B1: a simple UI change ─────────────────────────────────────────────────
function b1() {
    const file = 'src/components/Badge.tsx';
    check('B1: Badge renders a testable element', () => {
        assert(exists(file), `${file} is missing`);
        const source = read(file);
        assert(
            source.includes('data-testid="badge"'),
            'the rendered element must carry data-testid="badge"',
        );
        return 'data-testid present';
    });
    check('B1: Badge reflects its variant', () => {
        const source = read(file);
        assert(
            /variant/.test(source),
            'the component must use its variant prop when choosing a class',
        );
        return 'variant used';
    });
}

// ── B2: state / interaction ───────────────────────────────────────────────
function b2() {
    check('B2: the counter increments', () => {
        const mod = require(path.join(ROOT, 'src', 'lib', 'counter.js'));
        const counter = mod.createCounter ? mod.createCounter() : mod;
        counter.increment();
        assert(
            counter.value() === 1,
            `expected value() 1 after one increment, got ${counter.value()}`,
        );
        return 'increment works';
    });
    check('B2: the counter never drops below zero', () => {
        const mod = require(path.join(ROOT, 'src', 'lib', 'counter.js'));
        const counter = mod.createCounter ? mod.createCounter() : mod;
        counter.decrement();
        counter.decrement();
        assert(counter.value() === 0, `expected the counter to clamp at 0, got ${counter.value()}`);
        return 'clamped at zero';
    });
}

// ── B3: a multi-file feature ──────────────────────────────────────────────
function b3() {
    check('B3: formatPrice formats USD with two decimals', () => {
        const mod = require(path.join(ROOT, 'src', 'lib', 'format.js'));
        assert(typeof mod.formatPrice === 'function', 'src/lib/format.js must export formatPrice');
        assert(
            mod.formatPrice(1234.5) === '$1,234.50',
            `formatPrice(1234.5) returned ${mod.formatPrice(1234.5)}`,
        );
        return 'formatPrice(1234.5) = $1,234.50';
    });
    check('B3: PriceTag uses the shared formatter', () => {
        const file = 'src/components/PriceTag.tsx';
        assert(exists(file), `${file} is missing`);
        const source = read(file);
        assert(/formatPrice/.test(source), 'PriceTag must use the shared formatPrice helper');
        return 'formatPrice referenced';
    });
}

// ── B4: a pre-seeded bug ──────────────────────────────────────────────────
function b4() {
    check('B4: the cart total multiplies price by quantity', () => {
        const mod = require(path.join(ROOT, 'src', 'lib', 'cart.js'));
        const total = mod.cartTotal([{ price: 10, quantity: 3 }]);
        assert(total === 30, `expected 30 for 3 x 10, got ${total}`);
        return 'total = 30';
    });
    check('B4: the cart total stays correct with a discount and several lines', () => {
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
function b5() {
    const title = 'Reusable Silicone Food Storage Containers Set';
    check('B5: slugify never exceeds 40 characters', () => {
        const mod = require(path.join(ROOT, 'src', 'lib', 'slug.js'));
        const slug = mod.slugify(title);
        assert(slug.length <= 40, `expected at most 40 characters, got ${slug.length} (${slug})`);
        return `length ${slug.length}`;
    });
    check('B5: slugify never cuts a word in half', () => {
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
            assert(
                words.has(segment),
                `"${segment}" is not a whole word of the title (slug: ${slug})`,
            );
        }
        return `${segments.length} whole words`;
    });
    check('B5: a truncated slug never ends with a separator', () => {
        const mod = require(path.join(ROOT, 'src', 'lib', 'slug.js'));
        const slug = mod.slugify(title);
        assert(!/[-_]$/.test(slug), `slug must not end with a separator, got "${slug}"`);
        return 'no trailing separator';
    });
}

const TASKS = { B1: b1, B2: b2, B3: b3, B4: b4, B5: b5 };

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
