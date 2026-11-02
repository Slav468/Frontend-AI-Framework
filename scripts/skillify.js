// skillify — collapse skill files that carry the redistributed generic 8-step
// workflow into honest delta skills on top of skills/CONTRACT.md. Also fixes
// lazy "Skill reference for:" frontmatter in canonical v0.x files (real body
// untouched). Usage: node scripts/skillify.js [--dry-run]. Idempotent.

const fs = require('fs');
const path = require('path');
const { CATEGORIES, DEFAULT_CAT } = require('./skillify-data.js');

const root = path.resolve(__dirname, '..');
const skillsDir = path.join(root, 'skills');
const CONTRACT_REF = 'skills/CONTRACT.md';
const SENTINEL = '1. Inspect the relevant existing implementation';
const SKIP = new Set(['CONTRACT.md', 'README.md']);

function categoryFor(rel) {
    return CATEGORIES[rel.split('/')[0]] || DEFAULT_CAT;
}
function label(name) {
    return String(name)
        .replace(/^Skill:\s*/i, '')
        .trim();
}

function buildDelta(fmName, fmDesc, fmTags, rel) {
    const cat = categoryFor(rel);
    const lab = label(fmName);
    const fm = ['---', `name: ${fmName}`, `description: ${fmDesc}`];
    if (fmTags && fmTags.length) {
        fm.push('tags:');
        fmTags.forEach((t) => fm.push(`  - ${t}`));
    }
    fm.push('---');
    const body = [
        `# ${lab}`,
        '',
        '## Purpose',
        '',
        `Deliver the outcome for **${lab}** — the smallest correct change inside the project's existing architecture, conventions and quality gates.`,
        '',
        '## When To Use',
        '',
        ...cat.triggers.map((t) => `- ${t}`),
        '',
        '## Process',
        '',
        `Follow \`${CONTRACT_REF}\` — the canonical 8-step skill process (Inspect → Conventions → Reuse → Design → Implement → States → Validate → Review). Apply the ${cat.title.toLowerCase()} checkpoints below inside each step.`,
        '',
        `## Checkpoints (${cat.title.toLowerCase()})`,
        '',
        ...cat.checks.map((c) => `- ${c}`),
        '',
        '## Done-when',
        '',
        ...cat.done.map((d) => `- ${d}`),
        '',
    ];
    return [...fm, '', ...body].join('\n');
}

function parseFm(raw, fallback) {
    const m = raw.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
    if (!m) return null;
    const block = m[1];
    const name = ((block.match(/^name:\s*(.+)$/m) || [])[1] || fallback).trim();
    const desc = ((block.match(/^description:\s*(.+)$/m) || [])[1] || '').trim();
    let tags = [];
    if (/^tags:\s*$/m.test(block)) {
        for (const line of block.split('\n')) {
            const t = line.match(/^\s*-\s+(.+)$/);
            if (t) tags.push(t[1].trim());
        }
    }
    return { name, desc, tags };
}

const dryRun = process.argv.includes('--dry-run');
let collapsed = 0;
let lazyFixed = 0;

function walk(dir, relBase) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, `${relBase}${e.name}/`);
        else if (e.name.endsWith('.md') && !SKIP.has(e.name)) {
            const rel = `${relBase}${e.name}`;
            const raw = fs.readFileSync(p, 'utf8');
            const fm = parseFm(raw, path.basename(e.name, '.md'));
            if (!fm) continue;

            if (raw.includes(SENTINEL)) {
                const out = buildDelta(fm.name, fm.desc || fm.name, fm.tags, rel);
                if (!dryRun) fs.writeFileSync(p, out);
                collapsed++;
            } else if (fm.desc.includes('Skill reference for:')) {
                const newDesc = `${label(fm.name)} — hands-on reference with concrete steps, evidence-first checks and a finish checklist.`;
                // Fix lazy description AND drop the redundant body line that repeats it.
                let out = raw.replace(/^description:\s*(.+)$/m, `description: ${newDesc}`);
                out = out.replace(/^Skill reference for:.*$/m, '').replace(/\n{3,}/g, '\n\n');
                if (!dryRun) fs.writeFileSync(p, out);
                lazyFixed++;
            }
        }
    }
}

walk(skillsDir, '');
console.log('skillify:', dryRun ? 'DRY-RUN' : 'written');
console.log('  boilerplate skills collapsed to deltas:', collapsed);
console.log('  lazy frontmatter descriptions fixed:', lazyFixed);
