// count.js — regenerate MANIFEST.json counts and print the layer-inventory table
// so README numbers can't drift from the repo. Usage: node scripts/count.js
// (writes MANIFEST.json; pass --count-only to just print).

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const LAYERS = [
  "policies",
  "triggers",
  "context",
  "commands",
  "rules",
  "standards",
  "personas",
  "skills",
  "workflows",
  "playbooks",
  "templates",
  "snippets",
  "checklists",
  "examples",
  "prompts",
  "docs",
  "adapters",
];

function countFiles(dir) {
  if (!fs.existsSync(path.join(root, dir))) return 0;
  let n = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else n++;
    }
  })(path.join(root, dir));
  return n;
}

const content = {};
for (const layer of LAYERS) content[layer] = countFiles(layer);

const manifestPath = path.join(root, "MANIFEST.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
let changed = 0;
for (const [k, v] of Object.entries(content)) {
  if (manifest.content[k] !== v) {
    console.log(`  ${k}: ${manifest.content[k]} -> ${v}`);
    manifest.content[k] = v;
    changed++;
  }
}
if (!process.argv.includes("--count-only")) {
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
}
console.log(`MANIFEST${process.argv.includes("--count-only") ? " (not written)" : ""}: ${changed} count(s) updated.`);
console.log("\nLayer inventory (source of truth for README):");
for (const layer of LAYERS) {
  console.log("  " + layer.padEnd(12) + content[layer] + " files");
}