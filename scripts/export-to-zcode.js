// export-to-zcode.js — export FAIF skills as ZCode Agent Skills.
//
// What it does:
//   1. Reads FAIF skills (skills/<category>/<name>.md)
//   2. Generates ZCode skills: <target>/<slug>/SKILL.md — a FLAT layout.
//      ZCode discovers user/workspace skills as <skills-root>/<name>/SKILL.md
//      (one level: the folder holding SKILL.md is the skill name), unlike
//      Cursor, which walks the tree recursively with category grouping.
//      The slug whitelist below doubles as the path-safety guard: every rel
//      path written under the target is built from [a-z0-9-] slugs, and every
//      read/write goes through joinUnder(root, rel), which refuses any path
//      that resolves outside the root (defense in depth).
//   3. Frontmatter follows the Agent Skills open standard: `name` (lowercase
//      slug, <=64 chars, equals the parent folder) + `description`
//      (see https://agentskills.io/specification)
//   4. Skips FAIF skills without a description in frontmatter
//   5. Every generated file carries a FAIF marker comment, so --prune removes
//      only skill dirs THIS exporter wrote and never a user's own skills.
//   6. Tier filter: skills carry an optional `tier:` frontmatter field
//      ("core" | "extended", default "extended"). --global defaults to
//      exporting only core skills; pass --tier all to override.
//
// Usage: node scripts/export-to-zcode.js [flags]
//   --global, -g     default to the core tier (target stays ~/.zcode/skills)
//   --target <dir>   write to <dir> instead of ~/.zcode/skills — the
//                    installer passes the project's .zcode/skills for
//                    per-project installs
//   --tier <t>       core | extended | all (default: core for --global, else all)
//   --dry-run, -n    show what would be done, don't write files
//   --stats, -s      show category breakdown
//   --prune          delete FAIF-marked skill dirs missing from this export set
//   --help, -h       show this message
//
// Target resolution: `--target` wins; otherwise <ZCODE_HOME or ~/.zcode>/skills
// on every platform. Unlike Cursor — whose FAIF home is a user-data dir the
// skills root does not live under — ZCode's home IS its config root, so the
// ZCODE_HOME override is honored here as well as by the installer.

const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// Every filesystem path this script touches is built by joinUnder(root, rel):
// the resolved result must equal the root or live strictly inside it, so a
// hostile directory/file name discovered by readdir can never escape the
// skills root (defense in depth on top of the slug whitelist below).
function joinUnder(root, rel = '') {
  const resolved = path.resolve(root, rel);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error(`refusing path outside ${root}: ${rel}`);
  }
  return resolved;
}

// Marks every file this script wrote. The marker is load-bearing: it is what
// lets --prune (and the write guard below) tell a FAIF export apart from a
// user-authored skill living in the same skills root.
const FAIF_MARKER =
  '<!-- faif-export: frontend-ai-framework (regenerate: npm run export:zcode-skills; edit the source skill in the framework, not this copy) -->';

// ─── CLI ──────────────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const flags = {
  global: argv.includes('--global') || argv.includes('-g'),
  dryRun: argv.includes('--dry-run') || argv.includes('-n'),
  stats: argv.includes('--stats') || argv.includes('-s'),
  help: argv.includes('--help') || argv.includes('-h'),
  // --prune: after writing, delete target skill dirs that this exporter wrote
  // earlier then the current export set no longer contains (renames, removals,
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
  console.log(`export-to-zcode.js — export FAIF skills as ZCode Agent Skills

Usage:
  node ${script}                  # ~/.zcode/skills/ (all skills)
  node ${script} --global         # ~/.zcode/skills/ (core tier only)
  node ${script} --target <dir>   # explicit skills root (per-project installs)
  node ${script} --global --tier all    # ~/.zcode/skills/ (all skills)
  node ${script} --tier core      # only core skills
  node ${script} --prune          # also remove stale FAIF-exported skill dirs
  node ${script} --dry-run        # preview without writing
  node ${script} --stats          # show category breakdown

Target resolution: --target, else <ZCODE_HOME or ~/.zcode>/skills on every
platform. ZCode reads skills as <root>/<name>/SKILL.md (flat layout) at user
scope (~/.zcode/skills) and workspace scope (<project>/.zcode/skills); a
user-scope skill with the same name shadows a workspace one, so prefer
--tier core for global exports if your projects ship their own libraries.
`);
  process.exit(0);
}

// ─── target ───────────────────────────────────────────────────────────────────

function defaultTarget() {
  const base = process.env.ZCODE_HOME || path.join(os.homedir(), '.zcode');
  return path.join(base, 'skills');
}

const SKILLS_OUT = flags.target || defaultTarget();
console.log(`target: ${SKILLS_OUT} (tier: ${flags.tier})`);

// ─── helpers ──────────────────────────────────────────────────────────────────

const SKILLS_SRC = joinUnder(ROOT, 'skills');

function readSkills() {
  const cats = fs
    .readdirSync(SKILLS_SRC)
    .filter(
      (f) =>
        fs.statSync(joinUnder(SKILLS_SRC, f)).isDirectory() &&
        f !== 'CONTRACT' &&
        f !== 'README.md',
    )
    .sort();

  const skills = [];
  for (const cat of cats) {
    const catDir = joinUnder(SKILLS_SRC, cat);
    const files = fs
      .readdirSync(catDir)
      .filter((f) => f.endsWith('.md') && f !== 'README.md')
      .sort();

    for (const file of files) {
      const name = path.basename(file, '.md');
      const content = fs.readFileSync(joinUnder(catDir, file), 'utf8');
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

  // matchAll (not a manual exec loop) walks the tag lines of list-style YAML.
  for (const m2 of yaml.matchAll(/^\s+-\s+(.+)$/gm)) {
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
  } catch (_err) {
    return false;
  }
}

// Every directory under the target that holds a SKILL.md, as "/"-relative
// paths (the same shape the export writes), depth-first. ZCode exports are
// flat (<slug>/SKILL.md), but a user may have nested foreign skills — prune
// must still see them to leave them alone.
function collectSkillDirs(root, rel = '', out = []) {
  let entries;
  try {
    entries = fs.readdirSync(joinUnder(root, rel), { withFileTypes: true });
  } catch (_err) {
    return out;
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const childRel = rel ? `${rel}/${entry.name}` : entry.name;
    if (fs.existsSync(joinUnder(root, childRel, 'SKILL.md'))) out.push(childRel);
    collectSkillDirs(root, childRel, out);
  }
  return out;
}

// Remove directories that are now empty (a pruned skill may leave its parent
// behind). Deepest first; only ever removes empty dirs, so a foreign skill
// directory is never touched by this pass either.
function removeEmptyDirs(root, rel = '') {
  let entries;
  try {
    entries = fs.readdirSync(joinUnder(root, rel), { withFileTypes: true });
  } catch (_err) {
    return 0;
  }
  let removed = 0;
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    removed += removeEmptyDirs(root, rel ? `${rel}/${entry.name}` : entry.name);
  }
  if (rel !== '') {
    try {
      if (fs.readdirSync(joinUnder(root, rel)).length === 0) {
        fs.rmdirSync(joinUnder(root, rel));
        removed++;
      }
    } catch (_err) {
      // raced or already gone — nothing to do
    }
  }
  return removed;
}

// ─── main ─────────────────────────────────────────────────────────────────────

function main() {
  const skills = readSkills();
  console.log(`found ${skills.length} FAIF skills in ${SKILLS_SRC}/`);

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

    // The flat layout names a skill by the single folder holding SKILL.md,
    // so two categories shipping the same file name would collide in the
    // agent's skill list. The first (sorted) category keeps the plain slug;
    // later ones are disambiguated to <category>-<slug> — folder and `name:`
    // stay equal, and no skill is lost to the collision.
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

    const rel = finalSlug;
    const outDir = joinUnder(SKILLS_OUT, finalSlug);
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
      const dir = joinUnder(SKILLS_OUT, rel);
      if (!isMarkedSkillDir(dir)) continue;
      fs.rmSync(dir, { recursive: true, force: true });
      pruned++;
    }
    if (pruned > 0) removeEmptyDirs(SKILLS_OUT);
  }

  if (flags.dryRun) {
    console.log(
      `[dry-run] would write ${written} skills, skip ${skipped}, filtered ${filtered} (tier: ${flags.tier})`,
    );
  } else {
    console.log(`written ${written} ZCode skills to ${SKILLS_OUT}`);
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
