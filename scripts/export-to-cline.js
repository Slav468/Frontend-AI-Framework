// export-to-cline.js — export FAIF skills as Cline UI Skills.
//
// What it does:
//   1. Reads FAIF skills (skills/*/*.md)
//   2. Generates Cline UI Skill format: <home>/skills/<name>/SKILL.md
//      (title from H1, description from frontmatter, body as content)
//   3. Preserves existing Cline-native skills (no FAIF frontmatter)
//   4. Skips FAIF skills without a description in frontmatter
//   5. Tier filter: skills carry an optional `tier:` frontmatter field
//      ("core" | "extended", default "extended"). --global defaults to
//      exporting only core skills; pass --tier all to override.
//
// Usage: node scripts/export-to-cline.js [flags]
//   --global, -g    default to the core tier (the target is always the Cline
//                   home: Cline reads skills only from ~/.cline/skills/)
//   --tier <t>      core | extended | all (default: core for --global, else all)
//   --dry-run, -n  show what would be done, don't write files
//   --stats, -s    show category breakdown
//   --help, -h     show this message
//
// Environment:
//   CLINE_HOME=<path>    override default (~/.cline on all platforms)

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { AGENTS, resolveSkillsDir, parseArgs } = require('./agent-paths');

// ─── CLI ──────────────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const flags = {
    global: argv.includes('--global') || argv.includes('-g'),
    dryRun: argv.includes('--dry-run') || argv.includes('-n'),
    stats: argv.includes('--stats') || argv.includes('-s'),
    help: argv.includes('--help') || argv.includes('-h'),
    // --prune: after writing, delete target skill dirs that are not part of the
    // current export set (removes stale skills left by older exports).
    prune: argv.includes('--prune'),
    // --tier <t> or --tier=<t>; explicit only when the user passed the flag.
    tierExplicit: false,
    tier: 'all',
};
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
    console.log(`export-to-cline.js — export FAIF skills as Cline UI Skills

Usage:
  node ${script}                # ~/.cline/skills/ (all skills)
  node ${script} --global       # ~/.cline/skills/ (core tier only)
  node ${script} --global --tier all   # ~/.cline/skills/ (all skills)
  node ${script} --tier core     # only core skills
  node ${script} --dry-run       # preview without writing
  node ${script} --stats        # show category breakdown

Environment:
  CLINE_HOME=<path>    override default (~/.cline on all platforms)

Supported agents: ${Object.keys(AGENTS).join(', ')}
  (currently targets "cline" for skill export)
`);
    process.exit(0);
}

// Cline reads skills only from its own home, never per-project, so the export
// target is always that home; `--global` only switches the default tier.
const SKILLS_OUT = resolveSkillsDir('cline', { global: true });
console.log(`target: ${SKILLS_OUT} (tier: ${flags.tier})`);

// ─── helpers ─────────────────────────────────────────────────────────────────

function readSkills() {
    const skillsDir = path.join(ROOT, 'skills');
    const cats = fs
        .readdirSync(skillsDir)
        .filter(
            (f) =>
                fs.statSync(path.join(skillsDir, f)).isDirectory() &&
                f !== 'CONTRACT' &&
                f !== 'README.md',
        );

    const skills = [];
    for (const cat of cats) {
        const catDir = path.join(skillsDir, cat);
        const files = fs.readdirSync(catDir).filter((f) => f.endsWith('.md') && f !== 'README.md');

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
        if (tag && !obj.tags.includes(tag)) obj.tags.push(tag);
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

function buildSkillMd(skill) {
    const fm = parseFrontmatter(skill.content);
    if (!fm.description) return null;

    const title = extractTitle(skill.content);
    const body = extractBody(skill.content);
    const allTags = [skill.cat];
    for (const t of fm.tags || []) {
        if (t && !allTags.includes(t)) allTags.push(t);
    }

    let out = '---\n';
    out += `name: ${fm.name || title}\n`;
    out += `description: ${fm.description}\n`;
    out += 'tags:\n';
    for (const t of allTags) out += `  - ${t}\n`;
    out += '---\n\n';
    out += `# ${title}\n\n`;
    out += body + '\n';

    return out;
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
    const byCat = {};
    const byTier = { core: 0, extended: 0 };
    const writtenNames = new Set();

    for (const skill of skills) {
        const fm = parseFrontmatter(skill.content);
        const tier = fm.tier === 'core' ? 'core' : 'extended';
        if (flags.tier !== 'all' && tier !== flags.tier) {
            filtered++;
            continue;
        }

        const skillMd = buildSkillMd(skill);
        if (!skillMd) {
            skipped++;
            skippedNames.push(`${skill.cat}/${skill.name}`);
            continue;
        }

        byCat[skill.cat] = (byCat[skill.cat] || 0) + 1;
        byTier[tier]++;
        writtenNames.add(skill.name);

        if (!flags.dryRun) {
            const outDir = path.join(SKILLS_OUT, skill.name);
            fs.mkdirSync(outDir, { recursive: true });
            fs.writeFileSync(path.join(outDir, 'SKILL.md'), skillMd, 'utf8');
        }
        written++;
    }

    // Prune stale skill dirs in the target that the current export set no
    // longer contains (renames, removals, tier changes with --prune).
    let pruned = 0;
    if (flags.prune && !flags.dryRun && fs.existsSync(SKILLS_OUT)) {
        for (const entry of fs.readdirSync(SKILLS_OUT, { withFileTypes: true })) {
            if (!entry.isDirectory() || writtenNames.has(entry.name)) continue;
            fs.rmSync(path.join(SKILLS_OUT, entry.name), { recursive: true, force: true });
            pruned++;
        }
    }

    if (flags.dryRun) {
        console.log(
            `[dry-run] would write ${written} skills, skip ${skipped}, filtered ${filtered} (tier: ${flags.tier})`,
        );
    } else {
        console.log(`written ${written} Cline UI skills to ${SKILLS_OUT}`);
        if (pruned > 0) console.log(`pruned ${pruned} stale skill dirs from ${SKILLS_OUT}`);
        if (skipped > 0) {
            console.log(`skipped ${skipped} skills (no description):`);
            skippedNames.forEach((n) => console.log(`  - ${n}`));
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
