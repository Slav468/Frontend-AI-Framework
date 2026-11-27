// count.js — regenerate MANIFEST.json counts and print the layer-inventory table,
// and keep README's "Layer inventory" table truthful so numbers can't drift.
//
// Usage:
//   node scripts/count.js                 // -> writes MANIFEST + syncs README
//   node scripts/count.js --count-only    // -> only prints; writes nothing
//   node scripts/count.js --check         // -> CI guard: fails (exit 1) if README/ManIFEST drift from disk
//
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..');
const README = path.join(root, 'README.md');
const MANIFEST_PATH = path.join(root, 'MANIFEST.json');
const USAGE_PATH = path.join(root, 'USAGE.md');
const USAGE_EN_PATH = path.join(root, 'USAGE.en.md');
// Bilingual inventory tables (RU + EN) share the same
// `\`| layer/ | desc | N |\`` shape, so usageRows()/syncUsage() operate on
// both. Each entry is *optional*: absent files are skipped rather than read
// unconditionally, so fixture repos shipping only README + MANIFEST still
// check cleanly (see scripts/test/run-tests.js count.js fixtures).
const USAGE_FILES = [USAGE_PATH, USAGE_EN_PATH];

// Generated/build artifacts that are untracked (see .gitignore) and must not be
// counted — otherwise the count drifts between a fresh CI checkout and a local
// dev machine that has regenerated the file.
const IGNORED_FILES = new Set(['coverage-report.html']);
// AI-friendly root files that every coding agent should be able to discover.
// Counted separately from the content layers so the Layer inventory table is
// unaffected, but reported in MANIFEST.json for discoverability.
const ROOT_FILES = ['AGENTS.md', 'llms.txt', 'llms-full.txt'];
const LAYERS = [
  'policies',
  'triggers',
  'context',
  'commands',
  'rules',
  'standards',
  'personas',
  'skills',
  'workflows',
  'playbooks',
  'templates',
  'snippets',
  'checklists',
  'examples',
  'prompts',
  'docs',
  'adapters',
];

function countFiles(dir) {
  if (!fs.existsSync(path.join(root, dir))) return 0;
  let n = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      // Never descend into installed trees (examples/node_modules) or VCS internals.
      if (e.isDirectory() && (e.name === 'node_modules' || e.name === '.git')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (!IGNORED_FILES.has(e.name)) n++;
    }
  })(path.join(root, dir));
  return n;
}

// SHA-256 of all file contents in a layer directory, concatenated in sorted
// order. Changes whenever any file in the layer is added, removed, or modified.
// Used for layer versioning so consumers can detect which layer drifted.
function layerHash(dir) {
  const dirPath = path.join(root, dir);
  if (!fs.existsSync(dirPath)) return null;
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory() && (e.name === 'node_modules' || e.name === '.git')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (!IGNORED_FILES.has(e.name)) files.push(p);
    }
  })(dirPath);
  // Sort by the POSIX-normalized RELATIVE path, not the absolute one:
  // path.join yields '\' on Windows and '/' on POSIX, and absolute-path sort
  // order flips when a file and a directory share a name prefix
  // (docs/api.md vs docs/api/x.md). The layer hash must be identical on every
  // OS — MANIFEST hashes are compared across Windows checkouts and CI/Linux.
  files.sort((a, b) => {
    const ra = path.relative(root, a).split(path.sep).join('/');
    const rb = path.relative(root, b).split(path.sep).join('/');
    return ra < rb ? -1 : ra > rb ? 1 : 0;
  });
  const h = crypto.createHash('sha256');
  for (const f of files) h.update(fs.readFileSync(f));
  h.update(dir); // include layer name so renaming a layer changes the hash
  return h.digest('hex');
}

const content = {};
const layerVersions = {};
for (const layer of LAYERS) {
  content[layer] = countFiles(layer);
  layerVersions[layer] = layerHash(layer);
}
content['root_files'] = ROOT_FILES.filter((f) => fs.existsSync(path.join(root, f))).length;

function parseCount(seg) {
  // accepts "17 files  " | "5" | " 13 files" -> integer
  const m = String(seg)
    .trim()
    .match(/^(\d+)(?:\s*files)?$/);
  return m ? Number(m[1]) : null;
}

function readmeRows(text) {
  // returns Map<layer -> {count:number|null, lineIdx, raw}>
  const lines = text.split('\n');
  const map = new Map();
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    for (const layer of LAYERS) {
      if (t.startsWith(`| ${layer}/ `)) {
        const parts = lines[i].split('|');
        // parts: ['', ' layer/ ', ' purpose ', ' count ', '']
        const count = parts.length >= 5 ? parseCount(parts[3]) : null;
        map.set(layer, { count, lineIdx: i, parts });
        break;
      }
    }
  }
  return map;
}

// USAGE.md layer table uses a different shape than README:
//   | `layer/` | description | N |   (backticked layer name, bare integer count)
// returns Map<layer -> {count:number|null, lineIdx}>
function usageRows(text) {
  const lines = text.split('\n');
  const map = new Map();
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    for (const layer of LAYERS) {
      if (t.startsWith(`| \`${layer}/\``)) {
        const parts = lines[i].split('|');
        const count = parts.length >= 4 ? parseCount(parts[3]) : null;
        map.set(layer, { count, lineIdx: i });
        break;
      }
    }
  }
  return map;
}

// Rewrite the bare-integer count column for each USAGE.md inventory row.
// The cell is rebuilt to the separator's declared column width so a count that
// gains digits (e.g. 22 -> 196) stays the same width (e.g. " 196   ") instead of
// widening the cell and breaking MD060 column alignment. mdcheck measures each
// data-cell width against the separator cell width, so the separator is the
// source of truth for the column's width.
function syncUsage(text, content) {
  const lines = text.split('\n');
  let changed = false;
  // Find the inventory table's separator row (the dashes row directly above
  // the first `layer/` data row) and read the declared width of the Files
  // column (cell index 3) from it. Anchoring on the first inventory data row
  // avoids picking up the separator of an unrelated pipe table earlier in the
  // document (e.g. the adapters table).
  let countWidth = null;
  const firstDataIdx = lines.findIndex((l) =>
    LAYERS.some((layer) => l.trim().startsWith(`| \`${layer}/\``)),
  );
  if (firstDataIdx > 0) {
    const sepParts = lines[firstDataIdx - 1].split('|');
    if (sepParts.length >= 5) countWidth = sepParts[3].length;
  }
  for (const layer of LAYERS) {
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      if (!t.startsWith(`| \`${layer}/\``)) continue;
      const parts = lines[i].split('|');
      if (parts.length < 5) continue;
      const count = String(content[layer]);
      // 1 leading space + count + trailing spaces, clamped to the separator's
      // declared width. If no separator width was discovered, fall back to the
      // bare value (preserves the previous behavior).
      const desired =
        countWidth != null
          ? ' ' + count + ' '.repeat(Math.max(0, countWidth - 1 - count.length))
          : ' ' + count;
      if (parts[3] === desired) continue;
      parts[3] = desired;
      lines[i] = parts.join('|');
      changed = true;
    }
  }
  return changed ? lines.join('\n') : text;
}

// Rewrite the count column (as `${n} files`) for each inventory row.
function syncReadme(text, content) {
  const lines = text.split('\n');
  let changed = false;
  for (const layer of LAYERS) {
    const actual = content[layer];
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      if (!t.startsWith(`| ${layer}/ `)) continue;
      const parts = lines[i].split('|');
      if (parts.length < 5) continue;
      const desired = `${actual} files`;
      if (parts[3].trim() === desired) continue;
      // preserve the surrounding spacing as best effort (table alignment is cosmetic)
      parts[3] = ` ${desired} `;
      lines[i] = parts.join('|');
      changed = true;
    }
  }
  return changed ? lines.join('\n') : text;
}

function pkgVersion() {
  const pkgPath = path.join(root, 'package.json');
  if (!fs.existsSync(pkgPath)) return null;
  return JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version;
}

function writeManifest() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  let changed = 0;
  // Version must mirror package.json so the manifest can't drift from the package.
  // Guarded: fixtures/repos without package.json simply keep the version as-is.
  const v = pkgVersion();
  if (v !== null && manifest.version !== v) {
    console.log(`  version: ${manifest.version} -> ${v}`);
    manifest.version = v;
    changed++;
  }
  for (const [k, vv] of Object.entries(content)) {
    if (manifest.content[k] !== vv) {
      console.log(`  ${k}: ${manifest.content[k]} -> ${vv}`);
      manifest.content[k] = vv;
      changed++;
    }
  }
  const prevVersions = manifest.layer_versions || {};
  let versionChanged = 0;
  for (const layer of LAYERS) {
    const h = layerVersions[layer];
    if (prevVersions[layer] !== h) {
      if (prevVersions[layer] !== undefined) {
        console.log(
          `  version ${layer}: ${(prevVersions[layer] || 'absent').slice(0, 8)} -> ${h.slice(0, 8)}`,
        );
      }
      prevVersions[layer] = h;
      versionChanged++;
    }
  }
  manifest.layer_versions = prevVersions;
  if (versionChanged > 0) changed += versionChanged;
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`MANIFEST: ${changed} count(s) updated.`);
}

function printInventory() {
  console.log('\nLayer inventory (source of truth for README):');
  for (const layer of LAYERS) {
    console.log('  ' + layer.padEnd(12) + content[layer] + ' files');
  }
}

// The CLI body runs only as a script. Requiring this module as a library
// (count.test.js does) must stay side-effect free — the body used to write
// MANIFEST.json/README on load, silently dirtying the worktree mid-test.
function main() {
  const isCountOnly = process.argv.includes('--count-only');
  const isCheck = process.argv.includes('--check');

  if (isCheck) {
    // CI guard: README and MANIFEST must match disk, and MANIFEST version must
    // match package.json. No writes.
    let drift = [];
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    const v = pkgVersion();
    if (v !== null && manifest.version !== v) {
      drift.push(`MANIFEST version: ${manifest.version} != ${v} in package.json`);
    }
    for (const layer of LAYERS) {
      if (manifest.content[layer] !== content[layer]) {
        drift.push(`MANIFEST ${layer}: ${manifest.content[layer]} != ${content[layer]} on disk`);
      }
      if (manifest.layer_versions?.[layer] !== layerVersions[layer]) {
        drift.push(`MANIFEST layer_versions.${layer} drifted (hash mismatch)`);
      }
    }
    const readme = fs.readFileSync(README, 'utf8');
    const rows = readmeRows(readme);
    for (const layer of LAYERS) {
      const row = rows.get(layer);
      if (!row) drift.push(`README missing inventory row for ${layer}/`);
      else if (row.count !== content[layer]) {
        drift.push(`README ${layer}: ${row.count} != ${content[layer]} on disk`);
      }
    }
    // USAGE.md (RU) and USAGE.en.md (EN) layer-inventory tables must track the
    // same counts as README/MANIFEST. Each USAGE file is optional: skip files
    // absent from the repo root instead of throwing (keeps fixture checks clean).
    for (const usageFile of USAGE_FILES) {
      if (!fs.existsSync(usageFile)) continue;
      const label = path.basename(usageFile);
      const usage = fs.readFileSync(usageFile, 'utf8');
      const urows = usageRows(usage);
      for (const layer of LAYERS) {
        const row = urows.get(layer);
        if (!row) drift.push(`${label} missing inventory row for \`${layer}/\``);
        else if (row.count !== content[layer]) {
          drift.push(`${label} \`${layer}/\`: ${row.count} != ${content[layer]} on disk`);
        }
      }
    }
    if (drift.length) {
      console.error('README/MANIFEST/USAGE drift detected:\n- ' + drift.join('\n- '));
      console.error('Run `npm run manifest` to resync.');
      process.exit(1);
    }
    console.log('count check: README, MANIFEST, USAGE.md and USAGE.en.md in sync with disk.');
    process.exit(0);
  }

  if (!isCountOnly) {
    writeManifest();
  }

  if (!isCountOnly) {
    const readme = fs.readFileSync(README, 'utf8');
    const synced = syncReadme(readme, content);
    if (synced !== readme) {
      fs.writeFileSync(README, synced);
      console.log('README: layer-inventory counts synced.');
    } else {
      console.log('README: layer-inventory already in sync.');
    }

    for (const usageFile of USAGE_FILES) {
      if (!fs.existsSync(usageFile)) continue;
      const label = path.basename(usageFile);
      const usageText = fs.readFileSync(usageFile, 'utf8');
      const usynced = syncUsage(usageText, content);
      if (usynced !== usageText) {
        fs.writeFileSync(usageFile, usynced);
        console.log(`${label}: layer-inventory counts synced.`);
      } else {
        console.log(`${label}: layer-inventory already in sync.`);
      }
    }
  }

  printInventory();
}

if (require.main === module) main();

// --------------------------------------------------------------- module exports
// Exposed for programmatic consumers and TypeScript typings (count.d.ts).
module.exports = {
  content,
  layerVersions,
  layerHash,
  LAYERS,
  ROOT_FILES,
  IGNORED_FILES,
  parseCount,
  readmeRows,
  usageRows,
  syncReadme,
  syncUsage,
  writeManifest,
  printInventory,
  check: () => {
    // Re-run the --check guard inline for programmatic consumers.
    const isCheck = true;
    if (isCheck) {
      let drift = [];
      const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      const v = pkgVersion();
      if (v !== null && manifest.version !== v) {
        drift.push(`MANIFEST version: ${manifest.version} != ${v} in package.json`);
      }
      for (const layer of LAYERS) {
        if (manifest.content[layer] !== content[layer]) {
          drift.push(`MANIFEST ${layer}: ${manifest.content[layer]} != ${content[layer]} on disk`);
        }
      }
      const readme = fs.readFileSync(README, 'utf8');
      const rows = readmeRows(readme);
      for (const layer of LAYERS) {
        const row = rows.get(layer);
        if (!row) drift.push(`README missing inventory row for ${layer}/`);
        else if (row.count !== content[layer]) {
          drift.push(`README ${layer}: ${row.count} != ${content[layer]} on disk`);
        }
      }
      for (const usageFile of USAGE_FILES) {
        if (!fs.existsSync(usageFile)) continue;
        const label = path.basename(usageFile);
        const usage = fs.readFileSync(usageFile, 'utf8');
        const urows = usageRows(usage);
        for (const layer of LAYERS) {
          const row = urows.get(layer);
          if (!row) drift.push(`${label} missing inventory row for \`${layer}/\``);
          else if (row.count !== content[layer]) {
            drift.push(`${label} \`${layer}/\`: ${row.count} != ${content[layer]} on disk`);
          }
        }
      }
      if (drift.length) {
        console.error('README/MANIFEST/USAGE drift detected:\n- ' + drift.join('\n- '));
        process.exit(1);
      }
      console.log('count check: README, MANIFEST, USAGE.md and USAGE.en.md in sync with disk.');
      process.exit(0);
    }
  },
  pkgVersion,
  countFiles,
};
