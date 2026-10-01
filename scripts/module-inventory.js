#!/usr/bin/env node
// scripts/module-inventory.js — inventory of scripts/, and the facts the module
// audit report is derived from.
//
// A report of hand-kept tables rots silently: a module gets added, the report
// does not mention it, and the report is wrong while looking authoritative. This
// regenerates the machine-checkable half — size, purpose, entry point, dependents
// — so `docs/MODULE-AUDIT.md` can carry judgement on top of facts that cannot
// drift.
//
// Usage:
//   node scripts/module-inventory.js            # human table
//   node scripts/module-inventory.js --json     # machine-readable
//   node scripts/module-inventory.js --orphans  # modules nothing references
'use strict';

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SCRIPTS = path.join(ROOT, "scripts");
const SKIP_DIRS = new Set(["node_modules", ".git", ".faif", "coverage", "evals"]);

function repoBlob() {
  const out = [];
  (function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      if (SKIP_DIRS.has(name)) continue;
      const p = path.join(dir, name);
      let st;
      try { st = fs.statSync(p); } catch { continue; }
      if (st.isDirectory()) { walk(p); continue; }
      if (/\.(js|json|md|yml|yaml)$/.test(name)) {
        try { out.push(fs.readFileSync(p, "utf8")); } catch { /* unreadable */ }
      }
    }
  })(ROOT);
  return out.join("\n");
}

/** The first comment lines: this repository keeps the "what is this for" there. */
function purpose(text) {
  const out = [];
  for (const line of text.split("\n").slice(0, 12)) {
    const t = line.replace(/^\s*(\/\/|#!)/, "").replace(/^'use strict'/, "").trim();
    if (!t || t === "*" || t.startsWith("/")) continue;
    out.push(t);
    if (out.length >= 2) break;
  }
  return out.join(" ").slice(0, 130);
}

function requiredBy(name) {
  const text = fs.readFileSync(path.join(SCRIPTS, name), "utf8");
  const deps = [];
  const re = /require\((["'])(\.\/[^"']+)\1\)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const d = m[2].replace(/^\.\//, "");
    if (deps.includes(d) === false) deps.push(d);
  }
  return deps;
}

function build() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const files = fs.readdirSync(SCRIPTS).filter((f) => f.endsWith(".js"));
  const blob = repoBlob();

  const modules = files.map((name) => {
    const text = fs.readFileSync(path.join(SCRIPTS, name), "utf8");
    let entryPoint = null;
    for (const [k, v] of Object.entries(pkg.scripts)) {
      if (v.includes("scripts/" + name)) { entryPoint = k; break; }
    }
    const base = name.replace(/\.js$/, "");
    const referenced = new RegExp("[\"'./]" + base + "[\"'./]").test(blob);
    return {
      name,
      lines: text.split("\n").length,
      purpose: purpose(text),
      entryPoint,
      requires: requiredBy(name),
      // A module with no npm entry that nothing references is dead: nothing can
      // call it, by hand or by script.
      status: entryPoint ? "entry" : referenced ? "library" : "ORPHAN",
    };
  });

  modules.sort((a, b) => b.lines - a.lines || a.name.localeCompare(b.name));
  const total = modules.reduce((s, m) => s + m.lines, 0);
  return {
    schemaVersion: 1,
    engine: "module-inventory-v1",
    moduleCount: modules.length,
    totalLines: total,
    entries: modules.filter((m) => m.status === "entry").length,
    libraries: modules.filter((m) => m.status === "library").length,
    orphans: modules.filter((m) => m.status === "ORPHAN").map((m) => m.name),
    modules,
  };
}

function main() {
  const args = process.argv.slice(2);
  const report = build();
  if (args.includes("--json")) {
    console.log(JSON.stringify(report, null, 2));
  } else if (args.includes("--orphans")) {
    if (report.orphans.length === 0) console.log("OK: no orphan modules under scripts/.");
    else {
      console.log("ORPHAN modules (no npm entry, referenced by nothing):");
      for (const n of report.orphans) console.log("  - " + n);
    }
  } else {
    console.log(`scripts/: ${report.moduleCount} modules, ${report.totalLines} lines`);
    console.log(`  entry points: ${report.entries}   libraries: ${report.libraries}   orphans: ${report.orphans.length}`);
    console.log("");
    console.log("| module | lines | role | entry | purpose |");
    console.log("| --- | --- | --- | --- | --- |");
    for (const m of report.modules) {
      const role = m.status === "ORPHAN" ? "**ORPHAN**" : m.status;
      const purposeCell = m.purpose.replace(/\|/g, "\\|") || "—";
      console.log(`| \`${m.name}\` | ${m.lines} | ${role} | ${m.entryPoint || "—"} | ${purposeCell} |`);
    }
  }
  return report.orphans.length > 0 ? 1 : 0;
}

module.exports = { build };

if (require.main === module) {
  process.exit(main());
}
