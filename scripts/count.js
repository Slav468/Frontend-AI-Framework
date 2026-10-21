// count.js — regenerate MANIFEST.json counts and print the layer-inventory table,
// and keep README's "Layer inventory" table truthful so numbers can't drift.
//
// Usage:
//   node scripts/count.js                 // -> writes MANIFEST + syncs README
//   node scripts/count.js --count-only    // -> only prints; writes nothing
//   node scripts/count.js --check         // -> CI guard: fails (exit 1) if README/ManIFEST drift from disk
//
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const README = path.join(root, "README.md");
const MANIFEST_PATH = path.join(root, "MANIFEST.json");
const USAGE_PATH = path.join(root, "USAGE.md");

// Generated/build artifacts that are untracked (see .gitignore) and must not be
// counted — otherwise the count drifts between a fresh CI checkout and a local
// dev machine that has regenerated the file.
const IGNORED_FILES = new Set(["coverage-report.html"]);
const LAYERS = [
  "policies", "triggers", "context", "commands", "rules", "standards",
  "personas", "skills", "workflows", "playbooks", "templates", "snippets",
  "checklists", "examples", "prompts", "docs", "adapters",
];

function countFiles(dir) {
  if (!fs.existsSync(path.join(root, dir))) return 0;
  let n = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      // Never descend into installed trees (examples/node_modules) or VCS internals.
      if (e.isDirectory() && (e.name === "node_modules" || e.name === ".git")) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (!IGNORED_FILES.has(e.name)) n++;
    }
  })(path.join(root, dir));
  return n;
}

const content = {};
for (const layer of LAYERS) content[layer] = countFiles(layer);

function parseCount(seg) {
  // accepts "17 files  " | "5" | " 13 files" -> integer
  const m = String(seg).trim().match(/^(\d+)(?:\s*files)?$/);
  return m ? Number(m[1]) : null;
}

function readmeRows(text) {
  // returns Map<layer -> {count:number|null, lineIdx, raw}>
  const lines = text.split("\n");
  const map = new Map();
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    for (const layer of LAYERS) {
      if (t.startsWith(`| ${layer}/ `)) {
        const parts = lines[i].split("|");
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
  const lines = text.split("\n");
  const map = new Map();
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    for (const layer of LAYERS) {
      if (t.startsWith(`| \`${layer}/\``)) {
        const parts = lines[i].split("|");
        const count = parts.length >= 4 ? parseCount(parts[3]) : null;
        map.set(layer, { count, lineIdx: i });
        break;
      }
    }
  }
  return map;
}

// Rewrite the bare-integer count column for each USAGE.md inventory row,
// preserving the surrounding padding so the right-aligned column stays aligned.
function syncUsage(text, content) {
  const lines = text.split("\n");
  let changed = false;
  for (const layer of LAYERS) {
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      if (!t.startsWith(`| \`${layer}/\``)) continue;
      const parts = lines[i].split("|");
      if (parts.length < 5) continue;
      const m = parts[3].match(/\d+/);
      if (!m) continue;
      if (Number(m[0]) === content[layer]) continue;
      parts[3] = parts[3].replace(/\d+/, String(content[layer]));
      lines[i] = parts.join("|");
      changed = true;
    }
  }
  return changed ? lines.join("\n") : text;
}

// Rewrite the count column (as `${n} files`) for each inventory row.
function syncReadme(text, content) {
  const lines = text.split("\n");
  let changed = false;
  for (const layer of LAYERS) {
    const actual = content[layer];
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      if (!t.startsWith(`| ${layer}/ `)) continue;
      const parts = lines[i].split("|");
      if (parts.length < 5) continue;
      const desired = `${actual} files`;
      if (parts[3].trim() === desired) continue;
      // preserve the surrounding spacing as best effort (table alignment is cosmetic)
      parts[3] = ` ${desired} `;
      lines[i] = parts.join("|");
      changed = true;
    }
  }
  return changed ? lines.join("\n") : text;
}

function pkgVersion() {
  const pkgPath = path.join(root, "package.json");
  if (!fs.existsSync(pkgPath)) return null;
  return JSON.parse(fs.readFileSync(pkgPath, "utf8")).version;
}

function writeManifest() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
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
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`MANIFEST: ${changed} count(s) updated.`);
}

function printInventory() {
  console.log("\nLayer inventory (source of truth for README):");
  for (const layer of LAYERS) {
    console.log("  " + layer.padEnd(12) + content[layer] + " files");
  }
}

const isCountOnly = process.argv.includes("--count-only");
const isCheck = process.argv.includes("--check");

if (isCheck) {
  // CI guard: README and MANIFEST must match disk, and MANIFEST version must
  // match package.json. No writes.
  let drift = [];
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const v = pkgVersion();
  if (v !== null && manifest.version !== v) {
    drift.push(
      `MANIFEST version: ${manifest.version} != ${v} in package.json`,
    );
  }
  for (const layer of LAYERS) {
    if (manifest.content[layer] !== content[layer]) {
      drift.push(`MANIFEST ${layer}: ${manifest.content[layer]} != ${content[layer]} on disk`);
    }
  }
  const readme = fs.readFileSync(README, "utf8");
  const rows = readmeRows(readme);
  for (const layer of LAYERS) {
    const row = rows.get(layer);
    if (!row) drift.push(`README missing inventory row for ${layer}/`);
    else if (row.count !== content[layer]) {
      drift.push(`README ${layer}: ${row.count} != ${content[layer]} on disk`);
    }
  }
  // USAGE.md "Слои фреймворка" table must track the same inventory.
  const usage = fs.readFileSync(USAGE_PATH, "utf8");
  const urows = usageRows(usage);
  for (const layer of LAYERS) {
    const row = urows.get(layer);
    if (!row) drift.push(`USAGE.md missing inventory row for \`${layer}/\``);
    else if (row.count !== content[layer]) {
      drift.push(`USAGE.md \`${layer}/\`: ${row.count} != ${content[layer]} on disk`);
    }
  }
  if (drift.length) {
    console.error("README/MANIFEST/USAGE.md drift detected:\n- " + drift.join("\n- "));
    console.error("Run `npm run manifest` to resync.");
    process.exit(1);
  }
  console.log("count check: README, MANIFEST, and USAGE.md in sync with disk.");
  process.exit(0);
}

if (!isCountOnly) {
  writeManifest();
}

if (!isCountOnly) {
  const readme = fs.readFileSync(README, "utf8");
  const synced = syncReadme(readme, content);
  if (synced !== readme) {
    fs.writeFileSync(README, synced);
    console.log("README: layer-inventory counts synced.");
  } else {
    console.log("README: layer-inventory already in sync.");
  }

  const usageText = fs.readFileSync(USAGE_PATH, "utf8");
  const usynced = syncUsage(usageText, content);
  if (usynced !== usageText) {
    fs.writeFileSync(USAGE_PATH, usynced);
    console.log("USAGE.md: layer-inventory counts synced.");
  } else {
    console.log("USAGE.md: layer-inventory already in sync.");
  }
}

printInventory();
