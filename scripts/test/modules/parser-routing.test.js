// scripts/test/modules/parser-routing.test.js
// Tests extracted from the monolith scripts/test/run-tests.js:
//  - syntax: every scripts/*.js parses cleanly (node --check)
//  - routing invariants: persona routing, trigger -> persona -> kit
// Zero-dependency, built on Node's built-in `node:test`.

const { assert, fs, path, test, ROOT, SCRIPTS, node } = require('./helpers.js');
const { spawnSync } = require('node:child_process');

// ---------------------------------------------------------------- syntax

test('every scripts/*.js parses cleanly (node --check)', () => {
    const scripts = fs.readdirSync(SCRIPTS).filter((f) => f.endsWith('.js'));
    assert.ok(scripts.length > 0, 'expected validator scripts to exist');
    for (const f of scripts) {
        const r = spawnSync(node, ['--check', path.join(SCRIPTS, f)], {
            encoding: 'utf8',
        });
        assert.equal(r.status, 0, `${f} failed syntax check:\n${r.stderr}`);
    }
});

test('examples/run-ci.js parses cleanly (node --check)', () => {
    const r = spawnSync(node, ['--check', path.join(ROOT, 'examples', 'run-ci.js')], {
        encoding: 'utf8',
    });
    assert.equal(r.status, 0, `examples/run-ci.js failed syntax check:\n${r.stderr}`);
});

// ------------------------------------------------------------ routing invariants

function personaFm(name) {
    const f = path.join(ROOT, 'personas', name + '.md');
    if (!fs.existsSync(f)) return null;
    const text = fs.readFileSync(f, 'utf8');
    if (!text.startsWith('---')) return null;
    const end = text.indexOf('\n---', 3);
    if (end === -1) return null;
    const fm = { lists: {}, scalar: {} };
    let list = null;
    for (const line of text.slice(4, end).split(/\r?\n/)) {
        const li = line.match(/^\s{2}-\s*(.+?)\s*$/);
        if (li && list) {
            fm.lists[list] = fm.lists[list] || [];
            fm.lists[list].push(li[1]);
            continue;
        }
        const kv = line.match(/^(\w+):\s*(.*)$/);
        if (!kv) continue;
        if (kv[2] === '') {
            list = kv[1];
        } else {
            fm.scalar[kv[1]] = kv[2];
            list = null;
        }
    }
    return fm;
}

function triggerPersonas(triggerName) {
    const f = path.join(ROOT, 'triggers', triggerName);
    if (!fs.existsSync(f)) return [];
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    const out = [];
    let section = null;
    for (const line of lines) {
        const s = line.match(/^\s{2}(personas?):\s*$/);
        if (s) {
            section = s[1];
            continue;
        }
        const item = line.match(/^\s*-\s*(.+?)\s*$/);
        if (!item || !section || /^\s{2}\w+:/.test(line)) {
            section = null;
            continue;
        }
        const ref = item[1].replace(/^["']|["']$/g, '').replace(/\.md$/, '');
        if (ref) out.push(ref);
    }
    return out;
}

test('persona routing: every trigger-selected persona has a resolvable kit', () => {
    const triggers = fs.readdirSync(path.join(ROOT, 'triggers')).filter((f) => f.endsWith('.yaml'));
    let checked = 0;
    const problems = [];
    for (const t of triggers) {
        for (const persona of triggerPersonas(t)) {
            const fm = personaFm(persona);
            if (!fm) {
                problems.push(`${t}: persona ${persona} has no frontmatter bindings`);
                continue;
            }
            for (const key of ['skills', 'adjacent', 'rules']) {
                const list = fm.lists[key] || [];
                if (list.length === 0) {
                    problems.push(`${t}->${persona}: empty ${key} kit`);
                    continue;
                }
                for (const ref of list) {
                    const subdir = key === 'rules' ? 'rules' : 'skills';
                    const p = path.join(ROOT, subdir, ref + '.md');
                    const ok =
                        fs.existsSync(p) ||
                        (key === 'rules' &&
                            ref.endsWith('/*') &&
                            fs.existsSync(path.join(ROOT, 'rules', ref.slice(0, -1))));
                    if (!ok) problems.push(`${t}->${persona} [${key}]: ${ref} does not resolve`);
                }
            }
            checked++;
        }
    }
    assert.ok(checked > 0, 'expected at least one trigger to reference a persona');
    assert.deepEqual(problems, [], problems.join('\n'));
});

test('persona routing: senior-frontend-engineer is a valid default kit', () => {
    const fm = personaFm('senior-frontend-engineer');
    assert.ok(fm, 'default persona missing frontmatter');
    assert.ok((fm.lists.skills || []).length >= 1, 'default persona has empty skills kit');
    for (const ref of fm.lists.skills) {
        assert.ok(
            fs.existsSync(path.join(ROOT, 'skills', ref + '.md')),
            `default persona skill does not resolve: ${ref}`,
        );
    }
    for (const ref of fm.lists.rules || []) {
        assert.ok(
            fs.existsSync(path.join(ROOT, 'rules', ref + '.md')) ||
                (ref.endsWith('/*') && fs.existsSync(path.join(ROOT, 'rules', ref.slice(0, -1)))),
            `default persona rule does not resolve: ${ref}`,
        );
    }
});

test('persona routing: standards/behavior bindings resolve and use known fields', () => {
    const personasDir = path.join(ROOT, 'personas');
    const personas = fs.readdirSync(personasDir).filter((f) => f.endsWith('.md'));
    let checked = 0;
    const problems = [];
    const KNOWN_FIELDS = new Set([
        'name',
        'description',
        'tier',
        'skills',
        'adjacent',
        'rules',
        'standards',
        'behavior',
    ]);
    for (const persona of personas) {
        const fm = personaFm(persona.replace(/\.md$/, ''));
        if (!fm) continue;
        for (const key of Object.keys(fm.raw || {})) {
            if (!KNOWN_FIELDS.has(key))
                problems.push(`${persona}: unknown frontmatter field '${key}'`);
        }
        for (const ref of fm.lists.standards || []) {
            const base = path.join(ROOT, 'standards', ref);
            if (!fs.existsSync(base) && !fs.existsSync(base + '.md')) {
                problems.push(`${persona} [standards]: ${ref} does not resolve`);
            }
        }
        for (const ref of fm.lists.behavior || []) {
            const base = path.join(ROOT, 'workflows', ref);
            if (!fs.existsSync(base) && !fs.existsSync(base + '.md')) {
                problems.push(`${persona} [behavior]: ${ref} does not resolve`);
            }
        }
        if (fm.lists.standards?.length || fm.lists.behavior?.length) checked++;
    }
    assert.ok(
        checked >= 12,
        `expected >=12 personas with standards/behavior bindings, got ${checked}`,
    );
    assert.deepEqual(problems, [], problems.join('\n'));
});
