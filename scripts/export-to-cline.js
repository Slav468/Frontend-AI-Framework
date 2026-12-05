// export-to-cline.js — export FAIF skills as Cline UI Skills.
//
// What it does:
//   1. Reads FAIF skills (skills/*/*.md)
//   2. Generates Cline UI Skill format: <home>/skills/<name>/SKILL.md
//      (title from H1, description from frontmatter, body as content).
//      A description written on the following lines or as a block scalar is
//      read in full. The layout is flat, so a duplicate file name is
//      disambiguated to <category>-<slug>, like in export-to-zcode.js — no
//      skill is lost to a same-named one in another category.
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
const { AGENTS, resolveSkillsDir } = require('./agent-paths');
const { parseFrontmatter } = require('./shared/frontmatter');

// Written into every exported SKILL.md. Prune deletes only directories whose
// SKILL.md carries this marker, so a user's own skills in the same target are
// never touched — the same protection export-to-zcode.js and export-to-cursor.js
// already have.
const FAIF_MARKER =
  '<!-- faif-export: frontend-ai-framework (regenerate: npm run install:cline; edit the source skill in the framework repo) -->';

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
        fs.statSync(path.join(skillsDir, f)).isDirectory() && f !== 'CONTRACT' && f !== 'README.md',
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
  // No usable description: missing, blank, or not a scalar.
  if (typeof fm.description !== 'string' || !fm.description) return null;

  const title = extractTitle(skill.content);
  const body = extractBody(skill.content);
  // `tags:` is a list; a plain `tags: scss` line is one tag, not characters.
  const tags = Array.isArray(fm.tags) ? fm.tags : fm.tags ? [fm.tags] : [];
  const allTags = [skill.cat];
  for (const t of tags) {
    if (t && !allTags.includes(t)) allTags.push(t);
  }

  let out = '---\n';
  out += `name: ${fm.name || title}\n`;
  // description is JSON-encoded, as in export-to-zcode.js: a JSON string is a
  // valid YAML double-quoted scalar, so a colon or quote in the text cannot
  // break the frontmatter.
  out += `description: ${JSON.stringify(fm.description)}\n`;
  out += 'tags:\n';
  for (const t of allTags) out += `  - ${t}\n`;
  out += '---\n\n';
  out += `# ${title}\n\n`;
  out += body + '\n';
  out += FAIF_MARKER + '\n';

  return out;
}

// ─── main ─────────────────────────────────────────────────────────────────────

// The Agent Skills name rule: 1-64 chars, [a-z0-9-], no leading/trailing
// hyphen, no "--". FAIF skill file names are already slugs, but the exporter
// normalizes anyway so one odd filename cannot produce an invalid skill.
function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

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
  const byCat = {};
  const byTier = { core: 0, extended: 0 };
  const writtenNames = new Set();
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

    // The flat layout names a skill by the single folder holding SKILL.md, so
    // two categories shipping the same file name would collide in Cline's UI.
    // The first (sorted) category keeps the plain slug; later ones are
    // disambiguated to <category>-<slug>, as in export-to-zcode.js.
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
    seenSlugs.add(finalSlug);

    const skillMd = buildSkillMd(skill);
    if (!skillMd) {
      skipped++;
      skippedNames.push(`${skill.cat}/${skill.name}`);
      continue;
    }

    byCat[skill.cat] = (byCat[skill.cat] || 0) + 1;
    byTier[tier]++;
    writtenNames.add(finalSlug);

    if (!flags.dryRun) {
      const outDir = path.join(SKILLS_OUT, finalSlug);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'SKILL.md'), skillMd, 'utf8');
    }
    written++;
  }

  // Prune stale FAIF skill dirs in the target that the current export set no
  // longer contains (renames, removals, tier changes with --prune). Only a
  // directory whose SKILL.md carries the faif-export marker is ours to delete;
  // anything else in the target belongs to the user and is left alone.
  let pruned = 0;
  let kept = 0;
  if (flags.prune && !flags.dryRun && fs.existsSync(SKILLS_OUT)) {
    for (const entry of fs.readdirSync(SKILLS_OUT, { withFileTypes: true })) {
      if (!entry.isDirectory() || writtenNames.has(entry.name)) continue;
      const dir = path.join(SKILLS_OUT, entry.name);
      let marked = false;
      try {
        marked = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8').includes('faif-export:');
      } catch (_err) {
        marked = false;
      }
      if (!marked) {
        kept++;
        continue;
      }
      fs.rmSync(dir, { recursive: true, force: true });
      pruned++;
    }
  }

  if (flags.dryRun) {
    console.log(
      `[dry-run] would write ${written} skills, skip ${skipped}, filtered ${filtered} (tier: ${flags.tier})`,
    );
  } else {
    console.log(`written ${written} Cline UI skills to ${SKILLS_OUT}`);
    if (pruned > 0) console.log(`pruned ${pruned} stale FAIF skill dirs from ${SKILLS_OUT}`);
    if (kept > 0)
      console.log(`kept ${kept} dir(s) without the faif-export marker — not FAIF's to delete`);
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
      console.log(`disambiguated ${disambiguated} duplicate skill name(s) as <category>-<slug>:`);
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
