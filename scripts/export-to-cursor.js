// export-to-cursor.js — export FAIF skills as Cursor Agent Skills.
//
// What it does:
//   1. Reads FAIF skills (skills/<category>/<name>.md)
//   2. Generates Cursor Agent Skills: <target>/<category>/<slug>/SKILL.md.
//      Cursor walks the skills root recursively, so the category folder groups
//      related skills and the skill NAME is the folder that holds SKILL.md —
//      the slug must therefore match the folder name (agentskills.io rule).
//   3. Frontmatter follows the Agent Skills open standard: `name` (lowercase
//      slug, <=64 chars, equals the parent folder) + `description`
//      (see https://agentskills.io/specification and https://cursor.com/docs/skills)
//   4. Skips FAIF skills without a description in frontmatter
//   5. Every generated file carries a FAIF marker comment, so --prune removes
//      only skill dirs THIS exporter wrote and never a user's own skills —
//      unlike export-to-cline.js, which prunes every unknown dir.
//   6. Tier filter: skills carry an optional `tier:` frontmatter field
//      ("core" | "extended", default "extended"). --global defaults to
//      exporting only core skills; pass --tier all to override.
//
// Usage: node scripts/export-to-cursor.js [flags]
//   --global, -g     default to the core tier (target stays ~/.cursor/skills)
//   --target <dir>   write to <dir> instead of ~/.cursor/skills — the
//                    installer passes the project's .cursor/skills for
//                    per-project installs
//   --tier <t>       core | extended | all (default: core for --global, else all)
//   --dry-run, -n    show what would be done, don't write files
//   --stats, -s      show category breakdown
//   --prune          delete FAIF-marked skill dirs missing from this export set
//   --help, -h       show this message
//
// Target resolution: `--target` wins; otherwise ~/.cursor/skills on EVERY
// platform. CURSOR_HOME is deliberately not consulted: in FAIF it names
// Cursor's user-data directory on Windows (%APPDATA%/Cursor), while Cursor
// discovers global skills from ~/.cursor/skills only (cursor.com/docs/skills:
// ".agents/skills/, .cursor/skills/, ~/.agents/skills/ and ~/.cursor/skills/").

const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// Marks every file this script wrote. The marker is load-bearing: it is what
// lets --prune (and the write guard below) tell a FAIF export apart from a
// user-authored skill living in the same skills root.
const FAIF_MARKER =
    '<!-- faif-export: frontend-ai-framework (regenerate: npm run export:cursor-skills; edit the source skill in the framework, not this copy) -->';

// ─── CLI ──────────────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const flags = {
    global: argv.includes('--global') || argv.includes('-g'),
    dryRun: argv.includes('--dry-run') || argv.includes('-n'),
    stats: argv.includes('--stats') || argv.includes('-s'),
    help: argv.includes('--help') || argv.includes('-h'),
    // --prune: after writing, delete target skill dirs that this exporter wrote
    // earlier but the current export set no longer contains (renames, removals,
    // tier changes). Only FAIF-marked dirs are ever removed.
    prune: argv.includes('--prune'),
    target: null,
    // --tier <t> or --tier=<t>; explicit only when the user passed the flag.
    tierExplicit: false,
    tier: 'all',
};
{
    const idx = argv.findIndex((a) => a === '--target' || a.startsWith('--target='));
    if (idx !== -1) {
        const val = argv[idx].startsWith('--target=') ? argv[idx].slice(9) : argv[idx + 1];
        if (!val || val.startsWith('--')) {
            console.error('--target requires a directory path');
            process.exit(1);
        }
        flags.target = path.resolve(val);
    }
}
{
    const idx = argv.findIndex((a) => a === '--tier' || a.startsWith('--tier='));
    if (idx !== -1) {
        const val = argv[idx].startsWith('--tier=') ? argv[idx].slice(7) : argv[idx + 1];
        if (!val || !['core', 'extended', 'all'].includes(val)) {
            console.error('--tier must be one of: core, extended, all');
            process.exit(1);
        }
        flags.tier = val;
        flags.tierExplicit = true;
    }
}
// Global installs default to the core set so the agent UI stays navigable.
if (!flags.tierExplicit && flags.global) flags.tier = 'core';

if (flags.help) {
    const script = path.basename(__filename);
    console.log(`export-to-cursor.js — export FAIF skills as Cursor Agent Skills

Usage:
  node ${script}                  # ~/.cursor/skills/ (all skills)
  node ${script} --global         # ~/.cursor/skills/ (core tier only)
  node ${script} --target <dir>   # explicit skills root (per-project installs)
  node ${script} --global --tier all    # ~/.cursor/skills/ (all skills)
  node ${script} --tier core      # only core skills
  node ${script} --prune          # also remove stale FAIF-exported skill dirs
  node ${script} --dry-run        # preview without writing
  node ${script} --stats          # show category breakdown

Target resolution: --target, else ~/.cursor/skills on every platform.
CURSOR_HOME is not consulted — FAIF's Cursor home is the user-data dir on
Windows, not the skills root Cursor scans.
`);
    process.exit(0);
}

// ─── target ───────────────────────────────────────────────────────────────────

function defaultTarget() {
    return path.join(os.homedir(), '.cursor', 'skills');
}

const SKILLS_OUT = flags.target || defaultTarget();
console.log(`target: ${SKILLS_OUT} (tier: ${flags.tier})`);

// ─── helpers ──────────────────────────────────────────────────────────────────

function readSkills() {
    const skillsDir = path.join(ROOT, 'skills');
    const cats = fs
        .readdirSync(skillsDir)
        .filter(
            (f) =>
                fs.statSync(path.join(skillsDir, f)).isDirectory() &&
                f !== 'CONTRACT' &&
                f !== 'README.md',
        )
        .sort();

    const skills = [];
    for (const cat of cats) {
        const catDir = path.join(skillsDir, cat);
        const files = fs
            .readdirSync(catDir)
            .filter((f) => f.endsWith('.md') && f !== 'README.md')
            .sort();

        for (const file of files) {
            const name = path.basename(file, '.md');
            const content = fs.readFileSync(path.join(catDir, file), 'utf8');
            skills.push({ name, cat, content });
        }
    }
    return skills;
}

function parseFrontmatter(content) {
    // Normalize CRLF: "(.*)$" in the per-line regex below cannot match a
    // trailing \r (dot excludes line terminators), which silently dropped
    // name/description for CRLF-checked-out skills.
    if (!content.replace(/\r\n/g, '\n').startsWith('---')) return {};
    content = content.replace(/\r\n/g, '\n');
    const end = content.indexOf('---', 3);
    if (end === -1) return {};
    const yaml = content.slice(4, end);
    const obj = {};

    for (const line of yaml.split('\n')) {
        const m = line.match(/^(\w+):\s*(.*)$/);
        if (!m) continue;
        const [, key, val] = m;
        if (key === 'tags') {
            if (val.trim()) {
                obj[key] = val
                    .replace(/^\[|\]$/g, '')
                    .split(',')
                    .map((t) => t.trim().replace(/^['"]|['"]$/g, ''))
                    .filter((t) => t.length > 0);
            } else {
                obj[key] = [];
            }
        } else {
            obj[key] = val.trim().replace(/^['"]|['"]$/g, '');
        }
    }

    const tagRegex = /^\s+-\s+(.+)$/gm;
    let m2;
    while ((m2 = tagRegex.exec(yaml)) !== null) {
        const tag = m2[1].trim().replace(/^['"]|['"]$/g, '');
        if (tag && !(obj.tags || []).includes(tag)) (obj.tags = obj.tags || []).push(tag);
    }

    return obj;
}

function extractTitle(content) {
    const m = content.replace(/\r\n/g, '\n').match(/^#\s+(.+)$/m);
    return m ? m[1] : 'Untitled';
}

function extractBody(content) {
    const afterFm = content.indexOf('---', 3);
    if (afterFm === -1) return content;
    let body = content
        .slice(afterFm + 3)
        .trim()
        .replace(/\n{3,}/g, '\n\n');
    body = body.replace(/^#\s+.+\n+/, '');
    return body.trim();
}

// The Agent Skills name rule: 1-64 chars, [a-z0-9-], no leading/trailing
// hyphen, no "--". FAIF skill file names are already slugs, but the exporter
// normalizes anyway so one odd filename cannot produce an invalid skill.
function slugify(name) {
    return name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function buildSkillMd(skill, slug) {
    const fm = parseFrontmatter(skill.content);
    if (!fm.description) return null;

    const title = extractTitle(skill.content);
    const body = extractBody(skill.content);

    // description is JSON-encoded: a JSON string is a valid YAML double-quoted
    // scalar, so a colon or quote in the text cannot break the frontmatter.
    let out = '---\n';
    out += `name: ${slug}\n`;
    out += `description: ${JSON.stringify(fm.description)}\n`;
    out += '---\n\n';
    out += `${FAIF_MARKER}\n\n`;
    out += `# ${title}\n\n`;
    out += body + '\n';

    return out;
}

function isMarkedSkillDir(dir) {
    const file = path.join(dir, 'SKILL.md');
    try {
        return fs.readFileSync(file, 'utf8').includes('faif-export:');
    } catch (err) {
        return false;
    }
}

// Every directory under the target that holds a SKILL.md, as "/"-relative
// paths (the same shape the export writes), depth-first.
function collectSkillDirs(root, rel = '', out = []) {
    let entries;
    try {
        entries = fs.readdirSync(path.join(root, rel), { withFileTypes: true });
    } catch (err) {
        return out;
    }
    for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const childRel = rel ? `${rel}/${entry.name}` : entry.name;
        if (fs.existsSync(path.join(root, childRel, 'SKILL.md'))) out.push(childRel);
        collectSkillDirs(root, childRel, out);
    }
    return out;
}

// Remove directories that are now empty (a pruned skill may leave its category
// folder behind). Deepest first; only ever removes empty dirs, so a foreign
// skill directory is never touched by this pass either.
function removeEmptyDirs(root, rel = '') {
    let entries;
    try {
        entries = fs.readdirSync(path.join(root, rel), { withFileTypes: true });
    } catch (err) {
        return 0;
    }
    let removed = 0;
    for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        removed += removeEmptyDirs(root, rel ? `${rel}/${entry.name}` : entry.name);
    }
    if (rel !== '') {
        try {
            if (fs.readdirSync(path.join(root, rel)).length === 0) {
                fs.rmdirSync(path.join(root, rel));
                removed++;
            }
        } catch (err) {
            // raced or already gone — nothing to do
        }
    }
    return removed;
}

// ─── main ─────────────────────────────────────────────────────────────────────

function main() {
    const skills = readSkills();
    console.log(`found ${skills.length} FAIF skills in ${ROOT}/skills/`);

    if (flags.dryRun) {
        console.log(`[dry-run] would write to: ${SKILLS_OUT}`);
    } else {
        fs.mkdirSync(SKILLS_OUT, { recursive: true });
    }

    let written = 0;
    let skipped = 0;
    const skippedNames = [];
    let filtered = 0;
    let invalid = 0;
    const invalidNames = [];
    let duplicates = 0;
    const duplicateNames = [];
    let disambiguated = 0;
    const disambiguatedNames = [];
    let keptForeign = 0;
    const keptForeignNames = [];
    const byCat = {};
    const byTier = { core: 0, extended: 0 };
    const writtenRel = new Set();
    const seenSlugs = new Set();

    for (const skill of skills) {
        const fm = parseFrontmatter(skill.content);
        const tier = fm.tier === 'core' ? 'core' : 'extended';
        if (flags.tier !== 'all' && tier !== flags.tier) {
            filtered++;
            continue;
        }

        const slug = slugify(skill.name);
        if (!slug || slug.length > 64) {
            invalid++;
            invalidNames.push(`${skill.cat}/${skill.name}`);
            continue;
        }

        // Cursor names a skill by the folder holding SKILL.md, so two categories
        // shipping the same file name would collide in the agent's skill list.
        // The first (sorted) category keeps the plain slug; later ones are
        // disambiguated to <category>-<slug> — folder and `name:` stay equal, and
        // no skill is lost to the collision.
        let finalSlug = slug;
        if (seenSlugs.has(finalSlug)) {
            const alt = slugify(`${skill.cat}-${skill.name}`);
            if (!alt || alt.length > 64 || seenSlugs.has(alt)) {
                duplicates++;
                duplicateNames.push(`${skill.cat}/${skill.name} (${slug})`);
                continue;
            }
            disambiguated++;
            disambiguatedNames.push(`${skill.cat}/${skill.name} → ${alt}`);
            finalSlug = alt;
        }

        const skillMd = buildSkillMd(skill, finalSlug);
        if (!skillMd) {
            skipped++;
            skippedNames.push(`${skill.cat}/${skill.name}`);
            continue;
        }

        const rel = `${skill.cat}/${finalSlug}`;
        const outDir = path.join(SKILLS_OUT, skill.cat, finalSlug);
        const outFile = path.join(outDir, 'SKILL.md');

        // Never overwrite a skill the user placed in the same slot: the write
        // guard is the per-project counterpart of the installer's ownership
        // manifest, applied to a directory the manifest does not track.
        if (fs.existsSync(outFile) && !isMarkedSkillDir(outDir)) {
            keptForeign++;
            keptForeignNames.push(rel);
            seenSlugs.add(finalSlug);
            continue;
        }

        byCat[skill.cat] = (byCat[skill.cat] || 0) + 1;
        byTier[tier]++;
        writtenRel.add(rel);
        seenSlugs.add(finalSlug);

        if (!flags.dryRun) {
            fs.mkdirSync(outDir, { recursive: true });
            fs.writeFileSync(outFile, skillMd, 'utf8');
        }
        written++;
    }

    // Prune FAIF-marked skill dirs the current export set no longer contains
    // (renames, removals, tier changes). Unmarked dirs — the user's own skills —
    // are skipped explicitly, and top-level files are never candidates.
    let pruned = 0;
    if (flags.prune && !flags.dryRun && fs.existsSync(SKILLS_OUT)) {
        for (const rel of collectSkillDirs(SKILLS_OUT)) {
            if (writtenRel.has(rel)) continue;
            if (!isMarkedSkillDir(path.join(SKILLS_OUT, rel))) continue;
            fs.rmSync(path.join(SKILLS_OUT, rel), { recursive: true, force: true });
            pruned++;
        }
        if (pruned > 0) removeEmptyDirs(SKILLS_OUT);
    }

    if (flags.dryRun) {
        console.log(
            `[dry-run] would write ${written} skills, skip ${skipped}, filtered ${filtered} (tier: ${flags.tier})`,
        );
    } else {
        console.log(`written ${written} Cursor skills to ${SKILLS_OUT}`);
        if (pruned > 0) console.log(`pruned ${pruned} stale skill dirs from ${SKILLS_OUT}`);
        if (keptForeign > 0) {
            console.log(`kept ${keptForeign} user-owned skill file(s) untouched:`);
            keptForeignNames.slice(0, 5).forEach((n) => console.log(`  - ${n}`));
            if (keptForeign > 5) console.log(`  … and ${keptForeign - 5} more`);
        }
        if (skipped > 0) {
            console.log(`skipped ${skipped} skills (no description):`);
            skippedNames.forEach((n) => console.log(`  - ${n}`));
        }
        if (invalid > 0) {
            console.log(`skipped ${invalid} skills (invalid name slug):`);
            invalidNames.forEach((n) => console.log(`  - ${n}`));
        }
        if (duplicates > 0) {
            console.log(`skipped ${duplicates} duplicate skill name(s):`);
            duplicateNames.forEach((n) => console.log(`  - ${n}`));
        }
        if (disambiguated > 0) {
            console.log(
                `disambiguated ${disambiguated} duplicate skill name(s) as <category>-<slug>:`,
            );
            disambiguatedNames.forEach((n) => console.log(`  - ${n}`));
        }
        if (filtered > 0) console.log(`filtered ${filtered} skills (tier: ${flags.tier})`);
    }

    if (flags.stats) {
        console.log('by category:');
        Object.entries(byCat)
            .sort((a, b) => b[1] - a[1])
            .forEach(([k, v]) => console.log(`  ${k}: ${v}`));
        console.log(`by tier: core ${byTier.core}, extended ${byTier.extended}`);
    }
}

main();
