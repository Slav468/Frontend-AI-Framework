// scripts/lib/cli.js — shared CLI utilities for FAIF scripts.
// Centralizes duplicated helpers (arg parsing, hashing, JSON loading,
// frontmatter extraction) that were copied across ~30 scripts.

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// --- arg parsing ---

/**
 * Parse a --name=value argument from process.argv.
 * @param {string[]} argv - process.argv slice
 * @param {string} name - argument name (without --)
 * @param {any} fallback - default value
 * @returns {any} parsed value or fallback
 */
function arg(argv, name, fallback = null) {
  // Callers pass either 'project' or '--project'; normalise the dashes once so
  // both conventions resolve. A duplicated prefix (`----project=`) silently
  // matched nothing and every `--project=` fell back to process.cwd().
  const bare = String(name).replace(/^-+/, '');
  const eq = `--${bare}=`;
  const space = `--${bare}`;
  const hitEq = argv.find((a) => a.startsWith(eq));
  if (hitEq) return hitEq.slice(eq.length);
  const idx = argv.indexOf(space);
  if (idx >= 0) {
    const next = argv[idx + 1];
    if (next !== undefined && !next.startsWith('--')) return next;
    return fallback;
  }
  return fallback;
}

/**
 * Check if a boolean flag is present.
 * @param {string[]} argv - process.argv slice
 * @param {string} name - flag name (without --)
 * @returns {boolean}
 */
function flag(argv, name) {
  return argv.includes(`--${name}`);
}

// --- hashing ---

/**
 * SHA-256 hash of a string.
 * @param {string} v - input
 * @returns {string} hex digest
 */
function sha(v) {
  return crypto.createHash('sha256').update(v).digest('hex');
}

/**
 * SHA-256 hash of a file.
 * @param {string} file - file path
 * @returns {string} hex digest
 */
function shaFile(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

// --- JSON loading ---

/**
 * Read and parse a JSON file safely.
 * @param {string} file - file path
 * @returns {any|null} parsed object or null on error
 */
function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Read and parse a JSON file, throwing on error.
 * @param {string} file - file path
 * @returns {any} parsed object
 */
function readJsonStrict(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// --- file walking ---

/**
 * Recursively list files in a directory.
 * @param {string} dir - root directory
 * @param {string[]} extensions - allowed extensions (e.g. ['.js', '.md'])
 * @returns {string[]} relative file paths
 */
function listFiles(dir, extensions = null) {
  const out = [];
  (function walk(d) {
    for (const name of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, name);
      if (name.isDirectory()) {
        walk(p);
      } else if (!extensions || extensions.includes(path.extname(name))) {
        out.push(path.relative(dir, p));
      }
    }
  })(dir);
  return out.sort();
}

// --- frontmatter ---

/**
 * Extract YAML frontmatter from a markdown file.
 * @param {string} text - file content
 * @returns {object|null} parsed frontmatter or null
 */
function parseFrontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;
  const result = {};
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    result[key] = value;
  }
  return result;
}

module.exports = { arg, flag, sha, shaFile, readJson, readJsonStrict, listFiles, parseFrontmatter };
