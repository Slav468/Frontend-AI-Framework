// scripts/export-skills.js — export FAIF skills as Agent Skills for Claude Code,
// Codex (Agents), Cursor and Cline.
//
// Usage:
//   node scripts/export-skills.js --target claude|agents|cursor|cline [flags]
//
// Flags:
//   --target <t>     export target: claude, agents, cursor, cline (required)
//   --project <dir>  project root (default: cwd)
//   --tier <t>       core | extended | all (default: core)
//   --prune          remove FAIF-marked skill dirs missing from this export
//   --dry-run, -n    show what would be done, don't write files
//   --stats, -s      show category breakdown
//   --help, -h       show this message
//
// Target layout:
//   claude  → <project>/.claude/skills/<name>/SKILL.md
//   agents  → <project>/.agents/skills/<name>/SKILL.md
//   cursor  → delegates to export-to-cursor.js (thin wrapper)
//   cline   → delegates to export-to-cline.js   (thin wrapper)
//
// Every written SKILL.md carries a FAIF marker comment so --prune removes only
// skill dirs THIS exporter wrote and never a user's own skills.
//
// Descriptions are read through scripts/shared/frontmatter.js, so a
// description on the following lines or as a block scalar is exported in full
// (GAP-20261125-003).
//
// Zero-dependency, plain Node.js.
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const { parseFrontmatter } = require('./shared/frontmatter');

const ROOT = path.resolve(__dirname, '..');

// ─── CLI ──────────────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const flags = {
  target: null,
  project: null,
  dryRun: argv.includes('--dry-run') || argv.includes('-n'),
  stats: argv.includes('--stats') || argv.includes('-s'),
  help: argv.includes('--help') || argv.includes('-h'),
  prune: argv.includes('--prune'),
  tierExplicit: false,
  tier: 'core',
};

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--target' || a.startsWith('--target=')) {
    flags.target = a.startsWith('--target=') ? a.slice(9) : argv[++i];
  } else if (a === '--project' || a.startsWith('--project=')) {
    flags.project = a.startsWith('--project=') ? a.slice(10) : argv[++i];
  } else if (a === '--tier' || a.startsWith('--tier=')) {
    const v = a.startsWith('--tier=') ? a.slice(7) : argv[++i];
    if (!v || !['core', 'extended', 'all'].includes(v)) {
      console.error('--tier must be one of: core, extended, all');
      process.exit(1);
    }
    flags.tier = v;
    flags.tierExplicit = true;
  }
}

if (flags.help) {
  const script = path.basename(__filename);
  console.log(
    `export-skills.js — export FAIF skills as Agent Skills\n\nUsage:\n  node ${script} --target claude|agents|cursor|cline|zcode [flags]\n\nFlags:\n  --target <t>     export target: claude, agents, cursor, cline, zcode (required)\n  --project <dir>  project root (default: cwd)\n  --tier <t>       core | extended | all (default: core)\n  --prune          remove FAIF-marked skill dirs missing from this export\n  --dry-run, -n    show what would be done, don't write files\n  --stats, -s      show category breakdown\n  --help, -h       show this message\n\nTarget layout:\n  claude  → <project>/.claude/skills/<name>/SKILL.md\n  agents  → <project>/.agents/skills/<name>/SKILL.md\n  cursor  → delegates to export-to-cursor.js (thin wrapper)\n  cline   → delegates to export-to-cline.js   (thin wrapper)\n  zcode   → delegates to export-to-zcode.js   (thin wrapper)\n`,
  );
  process.exit(0);
}

if (!flags.target) {
  console.error('--target is required: claude, agents, cursor, cline or zcode');
  console.error(
    'Usage: node scripts/export-skills.js --target claude|agents|cursor|cline|zcode [flags]',
  );
  process.exit(1);
}

if (!['claude', 'agents', 'cursor', 'cline', 'zcode'].includes(flags.target)) {
  console.error(`Unknown target "${flags.target}": must be claude, agents, cursor, cline or zcode`);
  process.exit(1);
}

// Delegates to the existing per-agent exporters for cursor, cline and zcode.
if (flags.target === 'cursor' || flags.target === 'cline' || flags.target === 'zcode') {
  const wrapper =
    flags.target === 'cursor'
      ? 'export-to-cursor.js'
      : flags.target === 'cline'
        ? 'export-to-cline.js'
        : 'export-to-zcode.js';
  const wrapperArgs = [];
  if (flags.project)
    wrapperArgs.push('--target', path.join(flags.project, `.${flags.target}`, 'skills'));
  if (flags.tierExplicit) wrapperArgs.push('--tier', flags.tier);
  if (flags.prune) wrapperArgs.push('--prune');
  if (flags.dryRun) wrapperArgs.push('--dry-run');
  if (flags.stats) wrapperArgs.push('--stats');
  if (flags.global) wrapperArgs.push('--global');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', wrapper), ...wrapperArgs], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: 'inherit',
  });
  process.exit(r.status === null ? 1 : r.status);
}

const PROJECT_ROOT = flags.project ? path.resolve(flags.project) : process.cwd();

// ─── helpers ──────────────────────────────────────────────────────────────────

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

// Marks every file this script wrote. The marker lets --prune tell a FAIF
// export apart from a user-authored skill living in the same skills root.
const FAIF_MARKER =
  '<!-- faif-export: frontend-ai-framework (regenerate: npm run export:' +
  flags.target +
  '-skills; edit the source skill in the framework, not this copy) -->';

function extractTitle(content) {
  const m = content.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : 'Untitled';
}

function extractBody(content) {
  let normalized = content.replace(/\r\n/g, '\n');
  const fmEnd = normalized.indexOf('---', 3);
  if (fmEnd !== -1) normalized = normalized.slice(fmEnd + 3);
  normalized = normalized.replace(/^#\s+.+\n+/, '').replace(/\n{3,}/g, '\n\n');
  return normalized.trim();
}

function buildSkillMd(skill) {
  const fm = parseFrontmatter(skill.content);
  // No usable description: missing, blank, or not a scalar.
  if (typeof fm.description !== 'string' || !fm.description) return null;
  if (fm.description.length > 1024) return null;

  const title = extractTitle(skill.content);
  const body = extractBody(skill.content);
  // `tags:` is a list; a plain `tags: scss` line is one tag, not characters.
  const tags = Array.isArray(fm.tags) ? fm.tags : fm.tags ? [fm.tags] : [];
  const allTags = [skill.cat];
  for (const t of tags) {
    if (t && !allTags.includes(t)) allTags.push(t);
  }

  let out = '---\n';
  out += `name: ${slugify(skill.name)}\n`;
  // JSON-encoded, as in export-to-zcode.js: a JSON string is a valid YAML
  // double-quoted scalar, so a colon or quote in the text cannot break the
  // frontmatter.
  out += `description: ${JSON.stringify(fm.description)}\n`;
  out += 'tags:\n';
  for (const t of allTags) out += `  - ${t}\n`;
  out += '---\n\n';
  out += `# ${title}\n\n`;
  out += body + '\n';

  return out;
}

// ─── read skills ──────────────────────────────────────────────────────────────

function readSkills() {
  const skillsDir = path.join(ROOT, 'skills');
  if (!fs.existsSync(skillsDir)) return [];

  const cats = fs
    .readdirSync(skillsDir)
    .filter(
      (f) =>
        fs.statSync(path.join(skillsDir, f)).isDirectory() && f !== 'CONTRACT' && f !== 'README.md',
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

// ─── isMarkedSkillDir ─────────────────────────────────────────────────────────

function isMarkedSkillDir(dir) {
  const p = path.join(dir, 'SKILL.md');
  try {
    return fs.readFileSync(p, 'utf8').includes(FAIF_MARKER);
  } catch {
    return false;
  }
}

// ─── collect skill dirs ───────────────────────────────────────────────────────

function collectSkillDirs(dir) {
  const out = [];
  try {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      for (const sub of fs.readdirSync(path.join(dir, entry.name), {
        withFileTypes: true,
      })) {
        if (!sub.isDirectory()) continue;
        out.push(path.join(entry.name, sub.name));
      }
    }
  } catch {}
  return out;
}

// ─── main ─────────────────────────────────────────────────────────────────────

function main() {
  const skills = readSkills();
  console.log(`found ${skills.length} FAIF skills in ${ROOT}/skills/`);

  const SKILLS_OUT = path.join(PROJECT_ROOT, `.${flags.target}`, 'skills');
  console.log(`target: ${SKILLS_OUT} (tier: ${flags.tier})`);

  if (!flags.dryRun) fs.mkdirSync(SKILLS_OUT, { recursive: true });

  let written = 0;
  let skipped = 0;
  const skippedNames = [];
  let filtered = 0;
  let invalid = 0;
  const invalidNames = [];
  const byCat = {};
  const byTier = { core: 0, extended: 0 };
  const writtenNames = new Set();
  const seenSlugs = new Set();
  const writtenRel = new Set();
  const disambiguated = [];
  let duplicates = 0;
  const duplicateNames = [];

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

    const slug = slugify(skill.name);
    if (!slug) {
      invalid++;
      invalidNames.push(`${skill.cat}/${skill.name}`);
      continue;
    }

    // Disambiguate duplicate slugs: <cat>-<slug>
    let finalSlug = slug;
    if (seenSlugs.has(slug)) {
      duplicates++;
      duplicateNames.push(`${skill.cat}/${skill.name}`);
      finalSlug = `${skill.cat}-${slug}`;
      if (seenSlugs.has(finalSlug)) {
        skipped++;
        skippedNames.push(`${skill.cat}/${skill.name} (unresolvable slug clash)`);
        continue;
      }
      disambiguated.push(`${skill.cat}/${skill.name} → ${finalSlug}`);
    }
    seenSlugs.add(slug);
    seenSlugs.add(finalSlug);

    const rel = `${skill.cat}/${finalSlug}`;
    const outDir = path.join(SKILLS_OUT, skill.cat, finalSlug);
    const outFile = path.join(outDir, 'SKILL.md');

    // Never overwrite a user-placed skill in the same slot.
    if (fs.existsSync(outFile) && !isMarkedSkillDir(outDir)) {
      skipped++;
      skippedNames.push(`${skill.cat}/${skill.name} (user-owned slot)`);
      continue;
    }

    byCat[skill.cat] = (byCat[skill.cat] || 0) + 1;
    byTier[tier]++;
    writtenNames.add(skill.name);
    writtenRel.add(rel);

    // Append FAIF marker to the body.
    const markedMd = skillMd.replace(/\n?$/, '\n') + FAIF_MARKER + '\n';

    if (!flags.dryRun) {
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(outFile, markedMd, 'utf8');
    }
    written++;
  }

  // Prune FAIF-marked skill dirs the current export set no longer contains.
  let pruned = 0;
  if (flags.prune && !flags.dryRun && fs.existsSync(SKILLS_OUT)) {
    for (const rel of collectSkillDirs(SKILLS_OUT)) {
      if (writtenRel.has(rel)) continue;
      if (!isMarkedSkillDir(path.join(SKILLS_OUT, rel))) continue;
      fs.rmSync(path.join(SKILLS_OUT, rel), { recursive: true, force: true });
      pruned++;
    }
    // Remove empty category dirs.
    for (const entry of fs.readdirSync(SKILLS_OUT, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const catDir = path.join(SKILLS_OUT, entry.name);
      try {
        if (fs.readdirSync(catDir).length === 0)
          fs.rmSync(catDir, { recursive: true, force: true });
      } catch {}
    }
  }

  if (flags.dryRun) {
    console.log(
      `[dry-run] would write ${written} skills, skip ${skipped}, filtered ${filtered} (tier: ${flags.tier})`,
    );
  } else {
    console.log(`written ${written} ${flags.target} skills to ${SKILLS_OUT}`);
    if (pruned > 0) console.log(`pruned ${pruned} stale skill dirs from ${SKILLS_OUT}`);
    if (skipped > 0) {
      console.log(`skipped ${skipped} skills:`);
      skippedNames.slice(0, 5).forEach((n) => console.log(`  - ${n}`));
      if (skipped > 5) console.log(`  … and ${skipped - 5} more`);
    }
    if (invalid > 0) {
      console.log(`skipped ${invalid} skills (invalid slug):`);
      invalidNames.forEach((n) => console.log(`  - ${n}`));
    }
    if (duplicates > 0) {
      console.log(`disambiguated ${duplicates} duplicate slug(s):`);
      disambiguated.forEach((n) => console.log(`  - ${n}`));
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
