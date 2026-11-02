#!/usr/bin/env node
/**
 * _analysis.js — coverage analysis: skill categories, persona reachability,
 * primary/adjacent skill kits per persona, orphan breakdown by category,
 * and cross-validation of persona-referenced skills.
 *
 * Read-only. Produces a JSON report to stdout and a human summary to stderr.
 *
 * Usage:  node scripts/_analysis.js
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const skillsDir = path.join(root, 'skills');
const triggersDir = path.join(root, 'triggers');
const personasDir = path.join(root, 'personas');

const SKILLS_META = new Set(['README.md', 'CONTRACT.md']);

//-----------------------------------------------------------------------------
// walk() — recursively collect files under dir, relative to rootDir, with
// the given extension. Returns paths using forward slashes.
function walk(dir, arr, rootDir, ext = '.md') {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, arr, rootDir, ext);
        else if (e.name.endsWith(ext)) arr.push(path.relative(rootDir, p).replace(/\\/g, '/'));
    }
}

//-----------------------------------------------------------------------------
// parseYamlList() — minimal YAML parser supporting nested blocks via
// indentation. Handles `include:` with sub-keys like `rules:`, `skills:`,
// `persona:`, `standards:`. Returns a nested object.
function parseYamlList(yaml) {
    const result = {};
    const stack = [{ indent: -1, container: result, key: null }];

    for (const raw of yaml.split(/\r?\n/)) {
        const stripped = raw.trim();
        if (!stripped || stripped.startsWith('#')) continue;

        // List item
        const item = raw.match(/^(\s*)-\s+(.+?)\s*$/);
        if (item) {
            const indent = item[1].length;
            // Find nearest ancestor whose indent < item's indent
            let i = stack.length - 1;
            while (i > 0 && stack[i].indent >= indent) i--;
            const target = stack[i].container[stack[i].key];
            if (!Array.isArray(target)) throw new Error(`Expected list at key ${stack[i].key}`);
            const val = item[2].replace(/^["']|["']$/g, '').trim();
            target.push(val);
            continue;
        }

        // Key: value  or  Key:
        const keyMatch = raw.match(/^(\s*)([\w_-]+):\s*(.*)$/);
        if (keyMatch) {
            const indent = keyMatch[1].length;
            const key = keyMatch[2];
            const inline = keyMatch[3].trim();

            // Pop stack to find parent
            while (stack.length > 1 && stack[stack.length - 1].indent >= indent) stack.pop();
            const parentEntry = stack[stack.length - 1];
            const container =
                parentEntry.key === null
                    ? parentEntry.container
                    : parentEntry.container[parentEntry.key];

            if (inline) {
                container[key] = inline.replace(/^["']|["']$/g, '').trim();
                stack.push({ indent, container, key });
            } else {
                container[key] = [];
                stack.push({ indent, container, key });
            }
        }
    }
    return result;
}

//-----------------------------------------------------------------------------
// parseFrontmatter() — extract YAML block between --- … --- and return
// keys as arrays of strings (paths without .md suffix).
function parseFrontmatter(text) {
    if (!text.startsWith('---')) return {};
    const end = text.indexOf('\n---', 3);
    if (end === -1) return {};
    const fm = text.slice(4, end);
    const parsed = parseYamlList(fm);
    for (const k of Object.keys(parsed)) {
        if (Array.isArray(parsed[k])) {
            parsed[k] = parsed[k].map((v) => v.replace(/\.md$/, '').trim()).filter(Boolean);
        }
    }
    return parsed;
}

//-----------------------------------------------------------------------------
// Gather skill files
const allSkillFiles = [];
walk(skillsDir, allSkillFiles, skillsDir);
const skillSet = new Set(
    allSkillFiles.filter((f) => !SKILLS_META.has(f)).map((f) => f.replace(/\.md$/, '')),
);

// Group skills by category (first path segment)
const skillsByCategory = {};
for (const s of skillSet) {
    const cat = s.split('/')[0];
    (skillsByCategory[cat] = skillsByCategory[cat] || []).push(s);
}
for (const cat of Object.keys(skillsByCategory)) {
    skillsByCategory[cat].sort();
}

//-----------------------------------------------------------------------------
// Gather personas and parse primary (skills) + adjacent kits
const personaFiles = fs.existsSync(personasDir)
    ? fs.readdirSync(personasDir).filter((f) => f.endsWith('.md') && f !== 'README.md')
    : [];

const personaMap = {}; // name -> { primary: [], adjacent: [] }
const personaSkillOwners = new Map(); // skill -> Set of persona names owning it as primary

for (const f of personaFiles) {
    const name = f.replace(/\.md$/, '');
    const text = fs.readFileSync(path.join(personasDir, f), 'utf8');
    const fm = parseFrontmatter(text);
    const primary = fm.skills || [];
    const adjacent = fm.adjacent || [];
    personaMap[name] = { primary, adjacent };
    for (const sk of primary) {
        if (!personaSkillOwners.has(sk)) personaSkillOwners.set(sk, new Set());
        personaSkillOwners.get(sk).add(name);
    }
}

//-----------------------------------------------------------------------------
// Gather trigger skill references (the "wired" set)
const triggerFiles = fs.existsSync(triggersDir)
    ? fs.readdirSync(triggersDir).filter((f) => f.endsWith('.yaml'))
    : [];

const wiredSkills = new Set();
const triggerSkills = {}; // trigger -> [skill refs]

for (const t of triggerFiles) {
    const yaml = fs.readFileSync(path.join(triggersDir, t), 'utf8');
    const parsed = parseYamlList(yaml);
    const include = parsed.include || {};
    const refs = include.skills || [];
    for (const r of refs) wiredSkills.add(r.replace(/\.md$/, ''));
    triggerSkills[t.replace(/\.yaml$/, '')] = refs.map((r) => r.replace(/\.md$/, ''));
}

const orphans = [...skillSet].filter((s) => !wiredSkills.has(s)).sort();

// Orphan breakdown by category
const orphanByCategory = {};
for (const o of orphans) {
    const cat = o.split('/')[0];
    (orphanByCategory[cat] = orphanByCategory[cat] || []).push(o);
}

//-----------------------------------------------------------------------------
// Cross-validation: persona-referenced skills that don't exist in skillSet
const phantomPrimary = [];
const phantomAdjacent = [];

for (const [name, kits] of Object.entries(personaMap)) {
    for (const sk of kits.primary) {
        if (!skillSet.has(sk)) phantomPrimary.push({ persona: name, skill: sk });
    }
    for (const sk of kits.adjacent) {
        if (!skillSet.has(sk)) phantomAdjacent.push({ persona: name, skill: sk });
    }
}

//-----------------------------------------------------------------------------
// Unreachable personas (not referenced in any trigger persona/personas section)
const indexMd = fs.existsSync(path.join(root, 'triggers', 'INDEX.md'))
    ? fs.readFileSync(path.join(root, 'triggers', 'INDEX.md'), 'utf8')
    : '';

function parsePersonaRefs(yaml) {
    const parsed = parseYamlList(yaml);
    const include = parsed.include || {};
    const refs = include.persona || include.personas || [];
    return refs.map((r) => r.replace(/\.md$/, '').trim()).filter(Boolean);
}

const reachablePersonas = new Set();
for (const t of triggerFiles) {
    const yaml = fs.readFileSync(path.join(triggersDir, t), 'utf8');
    for (const r of parsePersonaRefs(yaml)) reachablePersonas.add(r);
}
for (const m of indexMd.matchAll(/personas\/([a-z0-9-]+)\.md/g)) reachablePersonas.add(m[1]);

const unreachablePersonas = personaFiles
    .map((f) => f.replace(/\.md$/, ''))
    .filter((p) => !reachablePersonas.has(p))
    .sort();

//-----------------------------------------------------------------------------
// Build report
const report = {
    summary: {
        skillCount: skillSet.size,
        triggerCount: triggerFiles.length,
        personaCount: personaFiles.length,
        wiredSkillCount: wiredSkills.size,
        orphanCount: orphans.length,
        unreachablePersonaCount: unreachablePersonas.length,
    },
    skillsByCategory: skillsByCategory,
    orphanCategories: Object.keys(orphanByCategory).map((c) => ({
        category: c,
        count: orphanByCategory[c].length,
        orphans: orphanByCategory[c],
    })),
    personaKits: Object.entries(personaMap).map(([name, kits]) => ({
        persona: name,
        primary: kits.primary,
        adjacent: kits.adjacent,
        ownedCount: kits.primary.length,
    })),
    crossValidation: {
        phantomPrimary: phantomPrimary,
        phantomAdjacent: phantomAdjacent,
    },
    triggerSkills: triggerSkills,
    orphans: orphans,
    unreachablePersonas: unreachablePersonas,
};

// Output JSON to stdout
console.log(JSON.stringify(report, null, 2));

// Human summary to stderr
const log = console.error;
log('\n=== Coverage Analysis Summary ===');
log(`Skills:      ${skillSet.size} total | ${wiredSkills.size} wired | ${orphans.length} orphan`);
log(`Trigger:     ${triggerFiles.length} files`);
log(
    `Personas:    ${personaFiles.length} total | ${reachablePersonas.size} reachable | ${unreachablePersonas.length} unreachable`,
);
log(`Categories:  ${Object.keys(skillsByCategory).length}`);
log('');
log('Skills per category:');
for (const [cat, arr] of Object.entries(skillsByCategory).sort()) {
    log(`  ${cat.padEnd(16)} ${arr.length}`);
}
log('');
log('Orphans by category:');
for (const { category, count } of report.orphanCategories.sort((a, b) => b.count - a.count)) {
    log(`  ${category.padEnd(16)} ${count}`);
}
log('');
log('Phantom persona skills (referenced but not found):');
log(`  primary phantom:  ${phantomPrimary.length}`);
for (const p of phantomPrimary) log(`    - ${p.persona} -> ${p.skill}`);
log(`  adjacent phantom: ${phantomAdjacent.length}`);
for (const p of phantomAdjacent) log(`    - ${p.persona} -> ${p.skill}`);
log('');
log('Unreachable personas:');
for (const p of unreachablePersonas) log(`  - ${p}`);
log('');

// Skills with no persona primary ownership
const orphanedSkills = [...skillSet].filter((s) => !personaSkillOwners.has(s)).sort();
log(`Skills with no persona primary ownership: ${orphanedSkills.length}`);
if (orphanedSkills.length) {
    const byCat = {};
    for (const s of orphanedSkills) {
        const c = s.split('/')[0];
        (byCat[c] = byCat[c] || []).push(s);
    }
    for (const [c, arr] of Object.entries(byCat).sort()) {
        log(`  ${c.padEnd(16)} ${arr.length}`);
    }
}
