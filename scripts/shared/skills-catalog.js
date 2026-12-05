// scripts/shared/skills-catalog.js — what the skills layer contains and what an
// install exported from it.
//
// install-agent.js stamped `skillsInstalled: !skipLayers.includes('skills')`,
// which is false for every adapter that gets its skills through an exporter
// (ZCode, Cursor, global Cline), and doctor.js never looked at the skills at
// all. The repository's own install sat at 265 exported skills against 332 in
// the catalog, ten of them no longer existing, while `doctor` said OK.
//
// The exporters name a unit `slugify(<file name>)` and disambiguate a name two
// categories share as `slugify(<category>-<file name>)`; a unit is theirs when
// its SKILL.md carries the `faif-export:` marker. Both sides are read by those
// rules here, so nothing is inferred from a directory count alone.

'use strict';

const fs = require('fs');
const path = require('path');
const { parseFrontmatter } = require('./frontmatter');

const MARKER = 'faif-export:';

// Which exporters mark what they write. A marked export can be told apart from
// a user's own skill in the same root, so it can be compared by name and
// pruned safely. The Cline exporter writes no marker: its skills are named by
// their title, and nothing in the file says the framework wrote it.
const MARKED_EXPORT = { zcode: true, cursor: true, cline: false };

// Same normalisation as the exporters: lower case, [a-z0-9-], trimmed hyphens.
function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * The canonical skills layer: one entry per `skills/<cat>/<name>.md`.
 *
 * @param {string} root  framework root
 * @returns {{id: string, name: string, cat: string, tier: 'core'|'extended'}[]}
 *          `id` is `<cat>/<name>`
 */
function listCanonicalSkills(root) {
  const src = path.join(root, 'skills');
  const out = [];
  if (!fs.existsSync(src)) return out;
  for (const cat of fs.readdirSync(src).sort()) {
    const catDir = path.join(src, cat);
    if (!fs.statSync(catDir).isDirectory()) continue;
    for (const file of fs.readdirSync(catDir).sort()) {
      if (!file.endsWith('.md') || file === 'README.md') continue;
      const name = path.basename(file, '.md');
      const fm = parseFrontmatter(fs.readFileSync(path.join(catDir, file), 'utf8'));
      out.push({
        id: `${cat}/${name}`,
        name,
        cat,
        tier: fm.tier === 'core' ? 'core' : 'extended',
      });
    }
  }
  return out;
}

/**
 * The FAIF-exported skill units under a skills root: every directory holding
 * a marked SKILL.md. Found at any depth because the exporters disagree on
 * layout — ZCode and Cline write `<unit>/SKILL.md`, Cursor groups by category
 * and writes `<category>/<unit>/SKILL.md` — and the unit is the directory
 * that holds the file either way. A user's own skill (unmarked) is not
 * listed: it is not the framework's to account for.
 *
 * @param {string} target  the skills root an exporter wrote to
 * @returns {{unit: string, name: string}[]}
 */
function listExportedSkills(target) {
  const out = [];
  if (!target || !fs.existsSync(target)) return out;
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const unitDir = path.join(dir, entry.name);
      const skillMd = path.join(unitDir, 'SKILL.md');
      if (fs.existsSync(skillMd)) {
        // A skill directory is a leaf: what is nested under it is its own content.
        if (fs.readFileSync(skillMd, 'utf8').includes(MARKER))
          out.push({ unit: entry.name, name: entry.name });
        continue;
      }
      walk(unitDir);
    }
  })(target);
  return out;
}

/**
 * Compare the catalog with an export.
 *
 * `missing` are catalog skills the install was told to export that are absent
 * from the target; `stale` are exported units that match no catalog skill in
 * either naming form (removed or renamed since the install).
 *
 * @param {{name: string, cat: string, tier: string}[]} canonical
 * @param {'core'|'extended'|'all'} tier   what the install exports
 * @param {{unit: string, name: string}[]} exported
 * @returns {{missing: string[], stale: string[]}}
 */
function compareSkills(canonical, tier, exported) {
  const exportedNames = new Set(exported.map((e) => e.name));
  const known = new Set();
  for (const s of canonical) {
    known.add(slugify(s.name));
    known.add(slugify(`${s.cat}-${s.name}`));
  }
  const missing = [];
  for (const s of canonical) {
    if (tier !== 'all' && s.tier !== tier) continue;
    if (exportedNames.has(slugify(s.name))) continue;
    if (exportedNames.has(slugify(`${s.cat}-${s.name}`))) continue;
    missing.push(s.id);
  }
  const stale = exported.filter((e) => !known.has(e.name)).map((e) => e.unit);
  return { missing, stale };
}

module.exports = {
  MARKER,
  MARKED_EXPORT,
  slugify,
  listCanonicalSkills,
  listExportedSkills,
  compareSkills,
};
