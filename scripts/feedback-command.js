// scripts/feedback-command.js — CLI for the Host → Framework feedback loop.
//
// Usage:
//   node scripts/feedback-command.js list [--type=gap|lesson|incident]
//   node scripts/feedback-command.js export
//
// Installed hosts reach it through `faif feedback <cmd>` (faif-cli route) or
// `node <adapter>/runtime/scripts/feedback-command.js <cmd>`; the framework
// repo itself runs it directly.
//
// `export` copies local records into the framework inbox
// (docs/feedback/inbox/) idempotently by id:
//   - target configured  → EXPORTED n, SKIPPED n (already there), CONFLICTS n
//   - no target          → DEFERRED; records stay local, exit 0 (retry later)
//   - no store / empty   → NO_FEEDBACK, exit 0
// Exit 1 is reserved for invalid usage. No data is ever removed from the
// host, and nothing in the framework changes beyond adding inbox files —
// the pipeline stays human-in-the-loop.

const fs = require("fs");
const store = require("./feedback-store");

function parseTypeFlag(args) {
  for (const arg of args) {
    const m = arg.match(/^--type=(.+)$/);
    if (m) {
      if (!store.TYPES.includes(m[1])) {
        console.error("unknown --type: " + m[1] + " (expected " + store.TYPES.join("|") + ")");
        return { error: 1 };
      }
      return { type: m[1] };
    }
  }
  return {};
}

function cmdList(args) {
  const parsed = parseTypeFlag(args);
  if (parsed.error) return parsed.error;
  const storeRoot = store.resolveStoreRoot(process.cwd());
  if (!storeRoot || !fs.existsSync(storeRoot)) {
    console.log("No feedback store found — install FAIF into this project first (npm run install:agent).");
    return 0;
  }
  const listed = store.listEntries(storeRoot);
  const entries = parsed.type ? listed.entries.filter((e) => e.type === parsed.type) : listed.entries;
  if (entries.length === 0) {
    console.log("No feedback records yet in " + storeRoot);
  }
  for (const e of entries) {
    console.log("[" + e.status + "] " + e.id + " (" + e.type + ") " + e.problem);
  }
  for (const c of listed.corrupt) {
    console.log("WARNING: corrupt record skipped: " + c.file + " (" + c.error + ")");
  }
  return 0;
}

function cmdExport() {
  const storeRoot = store.resolveStoreRoot(process.cwd());
  if (!storeRoot || !fs.existsSync(storeRoot)) {
    console.log("export: NO_FEEDBACK — no local feedback store found (nothing to export).");
    return 0;
  }
  const listed = store.listEntries(storeRoot);
  if (listed.entries.length === 0) {
    console.log("export: NO_FEEDBACK — no records in " + storeRoot);
    return 0;
  }
  const target = store.resolveFrameworkTarget(process.cwd(), storeRoot);
  if (!target) {
    console.log("export: DEFERRED — framework target not configured.");
    console.log("  records stay local: " + storeRoot);
    console.log("  configure FAIF_HOME=<framework-root>, or reinstall so install-agent writes .faif/config/feedback.json, then rerun export.");
    return 0;
  }
  const result = store.exportEntries(storeRoot, target.inboxDir);
  for (const c of result.corrupt) {
    console.log("WARNING: corrupt record skipped: " + c.file + " (" + c.error + ")");
  }
  for (const id of result.conflicts) {
    console.log("WARNING: " + id + " already in inbox with different content — not overwritten (human review resolves it)");
  }
  const parts = [
    "exported " + result.exported.length,
    "skipped " + result.skipped.length + " (already in inbox)",
    "conflicts " + result.conflicts.length,
  ];
  if (result.corrupt.length > 0) parts.push("corrupt " + result.corrupt.length);
  console.log("export: " + parts.join(", "));
  console.log("  inbox: " + target.inboxDir);
  return 0;
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  if (command === "list") return cmdList(args.slice(1));
  if (command === "export") return cmdExport();
  console.error("Usage: node scripts/feedback-command.js <list|export> [--type=gap|lesson|incident]");
  return 1;
}

module.exports = { main: main };

if (require.main === module) {
  process.exit(main());
}
