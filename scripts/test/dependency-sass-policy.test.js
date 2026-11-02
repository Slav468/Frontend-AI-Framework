// scripts/test/dependency-sass-policy.test.js — A5 (dependency policy + Sass
// rules).
//
// Guarantees locked here:
//   - the always-loaded version policy binds existing versions, forbids
//     unauthorised upgrades/swaps, and states exactly when a change is allowed;
//   - the new-project path is a process (scaffold → compatible set → re-detect),
//     never a list of versions, and the policy promises no version resolver;
//   - the policy actually reaches the resolved context for a dependency task;
//   - the styling rules carry one canonical var()/$ split: runtime/design tokens
//     are custom properties, Sass variables are compile-time only, breakpoints
//     stay Sass variables, component-local constants stay allowed, token
//     duplication is forbidden, and the custom-property interpolation gotcha is
//     documented — with no second rule contradicting it.
//
// Run: node --test scripts/test/dependency-sass-policy.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const node = process.execPath;

const POLICY = 'policies/dependencies/version-policy';
const TECH_VERSIONS_RULE = 'rules/general/tech-versions';
const SCSS_RULE = 'rules/styling/scss.md';
const CSS_RULE = 'rules/styling/css.md';

// The full list item containing `needle`, continuation lines included. A list
// item is one sentence even when it is wrapped across three source lines, and
// every assertion in this file is about the sentence, not the line.
const listItem = (text, needle) => {
    const lines = text.split('\n');
    const start = lines.findIndex((l) => l.includes(needle) && /^\s*(?:[-*+]|\d+[.)])\s/.test(l));
    if (start < 0) return null;
    const indent = (lines[start].match(/^(\s*)/) || [''])[0];
    const out = [lines[start]];
    for (let i = start + 1; i < lines.length; i++) {
        const l = lines[i];
        if (!l.trim()) break;
        if (/^\s*(?:[-*+]|\d+[.)])\s/.test(l)) break;
        if ((l.match(/^(\s*)/) || [''])[0].length <= indent.length) break;
        out.push(l);
    }
    return out.join(' ').replace(/\s+/g, ' ');
};
const SCSS_ARCH = 'rules/styling/scss-architecture.md';

const TECH_VERSION =
    /React\s?\d|Next\.js\s?\d|TypeScript\s?\d|Vitest\s?\d|Vite\s?\d|Sass\s?\d|ESLint\s?\d|Node\s?\d{2}/;

function read(rel) {
    return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function contextFor(task) {
    const r = spawnSync(
        node,
        [path.join(SCRIPTS, 'context-engine.js'), task, '--project', ROOT, '--json'],
        {
            cwd: ROOT,
            encoding: 'utf8',
        },
    );
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
}

// ── Dependency policy: binding content ─────────────────────────────────────

test('A5 policy binds existing dependency versions by default', () => {
    const text = read(POLICY + '.md');
    assert.match(text, /Existing dependency versions are preserved/);
    assert.match(text, /source of truth/i);
});

test('A5 policy forbids unauthorised upgrades and package swaps', () => {
    const text = read(POLICY + '.md');
    for (const dep of ['React', 'Next.js', 'TypeScript', 'Vitest', 'ESLint', 'Sass']) {
        assert.match(
            text,
            new RegExp(dep.replace('.', '\\.')),
            `policy must name ${dep} among protected dependencies`,
        );
    }
    assert.match(text, /on its own initiative/i);
    assert.match(text, /"modern"|modern/);
    assert.match(text, /swap a package for an alternative/i);
    assert.match(text, /lockfile/);
});

test('A5 policy allows a version change only in the three documented cases', () => {
    const text = read(POLICY + '.md');
    assert.match(text, /1\.\s*the user's task explicitly requires it/);
    assert.match(text, /2\.\s*the user explicitly approved/);
    assert.match(text, /3\.\s*it is required to fix a specific compatibility or build failure/);
    assert.match(text, /leave the version alone/i);
});

test('A5 policy describes a new-project process and pins no versions', () => {
    const text = read(POLICY + '.md');
    assert.match(text, /official scaffold|package manager/i);
    assert.match(text, /compatible/i);
    assert.match(text, /re-read the resolved versions|re-read|resolved versions/i);
    assert.doesNotMatch(text, TECH_VERSION, 'the policy must not hardcode a technology version');
});

test('A5 policy points at the detailed rule and that rule exists', () => {
    const text = read(POLICY + '.md');
    assert.match(text, /rules\/general\/tech-versions/);
    assert.equal(fs.existsSync(path.join(ROOT, TECH_VERSIONS_RULE + '.md')), true);
});

test('A5 policy does not promise version resolution', () => {
    const text = read(POLICY + '.md');
    assert.match(text, /Boundaries/);
    assert.match(text, /does not implement version resolution/i);
});

// ── Dependency policy: actually loaded ────────────────────────────────────

test('A5 the version policy is always-on in routing', () => {
    const routing = JSON.parse(read('config/routing-v2.json'));
    assert.ok(Array.isArray(routing.alwaysOn), 'alwaysOn must be a list');
    assert.ok(routing.alwaysOn.includes(POLICY), 'version policy must be always-on');
});

test('A5 the version policy reaches the resolved context for a dependency task', () => {
    const context = contextFor('upgrade react dependency in package.json');
    const policies = (context.include && context.include.policies) || [];
    assert.ok(
        policies.includes(POLICY),
        `version policy missing from the resolved context slice: ${policies.join(', ')}`,
    );
});

// ── Sass rules: one canonical split, no contradictions ────────────────────

test('A5 scss rule states the canonical variable split', () => {
    const text = read(SCSS_RULE);
    assert.match(text, /Which variable for which concern/);
    assert.match(text, /canonical/);
    assert.match(text, /CSS custom property/);
    assert.match(text, /Media-query breakpoints/);
    assert.match(text, /Media-query breakpoints[\s\S]*Sass variable/);
    assert.match(text, /not allowed in media-query conditions/i);
});

test('A5 runtime and design tokens are routed to custom properties', () => {
    const text = read(SCSS_RULE);
    assert.match(text, /Runtime \/ design-system tokens[\s\S]*CSS custom property/);
    assert.match(
        text,
        /not\*\* a substitute for a runtime custom property/i,
        'a Sass variable must not be presented as a replacement for a runtime token',
    );
});

test('A5 Sass variables stay allowed for compile-time concerns', () => {
    const text = read(SCSS_RULE);
    assert.match(text, /Grid maths|mixin defaults/);
    assert.match(text, /\$grid-columns/);
    assert.match(text, /!default/);
});

test('A5 component-local Sass variables are not forbidden', () => {
    const text = read(SCSS_RULE);
    assert.match(text, /component-local/i);
    assert.match(text, /not\*\* forbidden|are not forbidden|is allowed|are allowed/i);
    assert.match(text, /\$avatar-size/);
});

test('A5 duplicating token values is forbidden', () => {
    const text = read(SCSS_RULE);
    assert.match(text, /Token ownership/);
    const ownership = text.slice(text.indexOf('Token ownership'));
    assert.match(ownership, /Do not create a local/);
    for (const token of ['$color-*', '$spacing-*', '$font-*']) {
        assert.ok(
            ownership.includes(token),
            `ownership must name ${token} as a forbidden local duplicate`,
        );
    }
    assert.match(ownership, /Do not duplicate a token's value/);
    assert.match(ownership, /token layer/i);
});

test('A5 the custom-property interpolation gotcha is documented', () => {
    const text = read(SCSS_RULE);
    assert.match(text, /interpolation/i);
    assert.match(text, /--color-#\{\$name\}: #\{\$value\};/);
    assert.match(text, /BROKEN/);
    assert.match(text, /CORRECT/);
});

test('A5 no styling rule contradicts the canonical split', () => {
    const css = read(CSS_RULE);
    // Custom properties cannot be used in media-query conditions: the rule must
    // not list breakpoints among them any more.
    //
    // The whole list item, not one line. This asserts a property of the rule, and
    // reading a single line made it a property of the line breaking: wrapping the
    // prose — which the markdown policy requires above 170 characters — moved
    // "breakpoints are the documented exception" onto the next line and the test
    // failed on a document that still said exactly what it always said.
    const item = listItem(css, 'Prefer CSS custom properties');
    assert.ok(item, 'css.md must keep its custom-property rule');
    assert.doesNotMatch(
        item,
        /shadows, breakpoints/,
        'css.md must not claim custom properties for breakpoints',
    );
    assert.match(item, /breakpoints are the documented exception/i);

    // scss-architecture.md must point at the canonical rule instead of restating it.
    const arch = read(SCSS_ARCH);
    assert.match(arch, /Canonical rule lives in `rules\/styling\/scss\.md`/);
    assert.doesNotMatch(arch, /!default/, 'the duplicated variable block must not be restated');
});

test('A5 the scss trigger still routes the styling rules', () => {
    const trigger = read('triggers/scss.yaml');
    for (const ref of ['styling/scss.md', 'styling/css.md', 'styling/scss-architecture.md']) {
        assert.match(
            trigger,
            new RegExp(ref.replace(/[./]/g, '\\$&')),
            `triggers/scss.yaml must route ${ref}`,
        );
    }
    // No rule file may dangle from the trigger.
    for (const ref of [
        'styling/scss.md',
        'styling/css.md',
        'styling/scss-architecture.md',
        'styling/design-tokens.md',
    ]) {
        assert.equal(fs.existsSync(path.join(ROOT, 'rules', ref)), true, `missing ${ref}`);
    }
});
