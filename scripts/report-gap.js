// scripts/report-gap.js — record skill/rule gaps discovered during real tasks.
// Gaps are collected in docs/gaps.md so the framework can be improved where
// it actually falls short.
//
// Usage:
//   node scripts/report-gap.js                          interactive prompt (readline)
//   node scripts/report-gap.js --add "<task>" "<missing>" ["<context>"] ["<expected>"]
//   node scripts/report-gap.js --list
//   node scripts/report-gap.js --resolve <id>          marks the entry resolved
//
// Record format in docs/gaps.md:
//   ## GAP-<YYYYMMDD>-<n> — <task>            (id: GAP-...)
//   - **Missing**: ...
//   - **Context**: ...
//   - **Expected**: ...
//   - **Status**: open | resolved

const fs = require("fs");
const path = require("path");
const readline = require("readline/promises");

const ROOT = path.resolve(__dirname, "..");
const GAPS_FILE = process.env.FAIF_GAPS_FILE
  ? path.resolve(process.env.FAIF_GAPS_FILE)
  : path.join(ROOT, "docs", "gaps.md");

// ── Helpers ───────────────────────────────────────────────────────────────

function pad(n, width) {
  return String(n).padStart(width, "0");
}

function today() {
  const d = new Date();
  const mm = pad(d.getMonth() + 1, 2);
  const dd = pad(d.getDate(), 2);
  return d.getFullYear() + mm + dd;
}

function loadLines() {
  if (!fs.existsSync(GAPS_FILE)) return [];
  return fs.readFileSync(GAPS_FILE, "utf8").split(/\r?\n/);
}

function nextId(date) {
  const prefix = "GAP-" + date + "-";
  const lines = loadLines();
  let max = 0;
  for (const line of lines) {
    const m = line.match(new RegExp("## " + prefix + "(\\d+)"));
    if (m) max = Math.max(max, Number(m[1]));
  }
  return prefix + pad(max + 1, 3);
}

function appendEntry(entry) {
  let text = "";
  if (fs.existsSync(GAPS_FILE)) text = fs.readFileSync(GAPS_FILE, "utf8").trimEnd();
  const block =
    "\n\n## " + entry.id + " — " + entry.task + "\n" +
    "\n- **Missing**: " + entry.missing + "\n" +
    "- **Context**: " + (entry.context || "_not provided_") + "\n" +
    "- **Expected**: " + (entry.expected || "_not provided_") + "\n" +
    "- **Status**: open\n" +
    "- **Reported**: " + entry.date + "\n";
  fs.writeFileSync(GAPS_FILE, text + block, "utf8");
  return entry.id;
}

function listGaps() {
  const lines = loadLines();
  const entries = [];
  let current = null;
  for (const raw of lines) {
    const line = raw.trim();
    const head = line.match(/^##\s*(GAP-[\d-]+\d+)\s*—\s*(.+)$/);
    if (head) {
      current = { id: head[1], task: head[2], missing: "", context: "", expected: "", status: "?", date: "?" };
      entries.push(current);
    } else if (current) {
      const m = line.match(/^-\s*\*\*(\w+)\*\*:\s*(.+)$/);
      if (m) {
        const key = m[1].toLowerCase();
        if (key in current) current[key] = m[2];
      }
    }
  }
  return entries;
}

function resolveGap(id) {
  const file = GAPS_FILE;
  if (!fs.existsSync(file)) return false;
  const text = fs.readFileSync(file, "utf8");
  const marker = "## " + id + " —";
  const idx = text.indexOf(marker);
  if (idx === -1) return false;
  // Entries write "- **Status**: open" (markdown bold), may also be
  // plain "Status: open" if hand-edited. Support both.
  const variants = [
    { find: "Status**: open", replace: "Status**: resolved" },
    { find: "Status: open", replace: "Status: resolved" },
  ];
  for (const v of variants) {
    const si = text.indexOf(v.find, idx);
    if (si !== -1) {
      const updated = text.slice(0, si) + v.replace + text.slice(si + v.find.length);
      fs.writeFileSync(file, updated, "utf8");
      return true;
    }
  }
  return false;
}

// ── Modes ─────────────────────────────────────────────────────────────────

async function interactive() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const task = (await rl.question("Task that exposed the gap (one line): ")).trim();
    if (!task) {
      console.error("No task given — nothing recorded.");
      return 1;
    }
    const missing = (await rl.question("Skill/rule that was missing or insufficient: ")).trim();
    const context = (await rl.question("Project context (optional): ")).trim();
    const expected = (await rl.question("What you expected the framework to do (optional): ")).trim();
    const id = appendEntry({
      id: nextId(today()),
      date: today(),
      task: task,
      missing: missing || "_not provided_",
      context: context,
      expected: expected,
    });
    console.log("Recorded " + id + " -> " + path.relative(ROOT, GAPS_FILE));
    return 0;
  } finally {
    rl.close();
  }
}

function addNonInteractive(args) {
  const task = args[0];
  const missing = args[1];
  const context = args[2] || "";
  const expected = args[3] || "";
  if (!task || !missing) {
    console.error("Usage: node scripts/report-gap.js --add \"<task>\" \"<missing>\" [\"<context>\"] [\"<expected>\"]");
    return 1;
  }
  const id = appendEntry({
    id: nextId(today()),
    date: today(),
    task: task,
    missing: missing,
    context: context,
    expected: expected,
  });
  console.log("Recorded " + id);
  return 0;
}

// ── Entry point ─────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--add") return addNonInteractive(args.slice(1));
  if (args[0] === "--list") {
    const entries = listGaps();
    if (entries.length === 0) {
      console.log("No gaps recorded yet.");
      return 0;
    }
    for (const e of entries) {
      console.log("[" + e.status + "] " + e.id + " — " + e.task + " (missing: " + e.missing + ")");
    }
    return 0;
  }
  if (args[0] === "--resolve") {
    const id = args[1];
    if (!id) {
      console.error("Usage: node scripts/report-gap.js --resolve <id>");
      return 1;
    }
    if (!resolveGap(id)) {
      console.error("No open gap found with id " + id + ".");
      return 1;
    }
    console.log("Marked " + id + " resolved.");
    return 0;
  }
  return interactive();
}

module.exports = { appendEntry: appendEntry, listGaps: listGaps, resolveGap: resolveGap, nextId: nextId, today: today };

if (require.main === module) {
  main().then(function (code) { process.exit(code); }).catch(function (err) {
    console.error(err);
    process.exit(1);
  });
}
