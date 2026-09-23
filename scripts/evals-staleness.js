// evals-staleness.js — track eval-result freshness against the latest release
// and render a trend table (docs/evals/TREND.md).
//
// Usage:
//   node scripts/evals-staleness.js [root]                     # report, exit 0
//   node scripts/evals-staleness.js [root] --strict            # exit 1 if stale
//   node scripts/evals-staleness.js [root] --strict --max-age-days=30
//   node scripts/evals-staleness.js [root] --trend             # write TREND.md
//
// Freshness rule: for each eval (docs/evals/EVAL-*.md) take the newest result
// date from docs/evals/results/ (result header `# Результат EVAL-XX — YYYY-MM-DD`
// or the filename suffix). Age = days between that date and the date stamped in
// the newest `## X.Y.Z (YYYY-MM-DD)` heading of CHANGELOG.md. Missing results
// count as infinitely stale.
//
// Provenance rule (A3): the newest result file must verify its frontmatter
// (--- block with eval/date/commit/agent/model/validated_by): commit is a
// real SHA and agent/model/validated_by are filled in (the `<заполнить>`
// template placeholder counts as unfilled). An unverified newest result is
// reported as unverified and fails under --strict; pre-gate results were
// backfilled (commit = the commit that introduced the file, unknowable
// fields = the explicit `unknown-pre-a3` marker — never invented).
//
// Exit 0 on success, 1 on stale/missing/unverified under --strict.

const fs = require("fs");
const path = require("path");

function parseArgs(argv) {
  const args = { root: null, strict: false, trend: false, maxAgeDays: 30 };
  for (const a of argv) {
    if (a === "--strict") args.strict = true;
    else if (a === "--trend") args.trend = true;
    else if (a.startsWith("--max-age-days=")) {
      const n = Number(a.split("=")[1]);
      if (!Number.isFinite(n) || n < 0) {
        console.error(`evals-staleness: bad --max-age-days value: ${a}`);
        process.exit(1);
      }
      args.maxAgeDays = n;
    } else if (!args.root) args.root = a;
    else {
      console.error(`evals-staleness: unexpected argument: ${a}`);
      process.exit(1);
    }
  }
  return args;
}

function toDay(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function daysBetween(fromIso, toIso) {
  return Math.max(0, Math.round((toDay(toIso) - toDay(fromIso)) / 86400000));
}

/** Latest release date from CHANGELOG.md: first `## X.Y.Z (YYYY-MM-DD)` heading. */
function latestReleaseDate(changelogPath) {
  if (!fs.existsSync(changelogPath)) return null;
  const text = fs.readFileSync(changelogPath, "utf8");
  const m = text.match(/^## \d+\.\d+\.\d+ \((\d{4}-\d{2}-\d{2})\)/m);
  return m ? m[1] : null;
}

/** Eval catalog: EVAL ids from docs/evals/*.md (README excluded). */
function listEvals(evalsDir) {
  if (!fs.existsSync(evalsDir)) return [];
  return fs
    .readdirSync(evalsDir)
    .filter((f) => /^EVAL-\d+.*\.md$/.test(f))
    .map((f) => (f.match(/^EVAL-\d+/) || [f])[0])
    .sort();
}

// Provenance gate (A3): same rule as scripts/run-evals.js — frontmatter must
// carry a real commit SHA and filled-in human fields to count as verified.
function parseProvenance(text) {
  const t = text.replace(/\r\n/g, "\n");
  const fm = t.match(/^---\n([\s\S]*?)\n---/);
  if (!fm) return { valid: false, reason: "no provenance frontmatter" };
  const get = (k) => {
    const m = fm[1].match(new RegExp("^" + k + ":\\s*(.+)$", "m"));
    if (!m) return null;
    return m[1]
      .trim()
      .replace(/^"([\s\S]*)"$/, (_, inner) => inner.replace(/\\"/g, '"'));
  };
  const commit = get("commit");
  if (commit == null) return { valid: false, reason: "missing commit" };
  if (!/^[0-9a-f]{7,40}$/i.test(commit))
    return { valid: false, reason: `commit is not a sha: ${commit}` };
  for (const k of ["agent", "model", "validated_by"]) {
    const v = get(k);
    if (v == null || v === "") return { valid: false, reason: `missing ${k}` };
    if (v === "<заполнить>")
      return { valid: false, reason: `${k} not filled in` };
  }
  return { valid: true };
}

/** Results per eval id: [{ file, date, score, valid, invalidReason }]. */
function listResults(resultsDir) {
  const byId = new Map();
  if (!fs.existsSync(resultsDir)) return byId;
  for (const f of fs.readdirSync(resultsDir).sort()) {
    if (!f.endsWith(".md")) continue;
    const id = (f.match(/^EVAL-\d+/) || [])[0];
    if (!id) continue;
    let date = (f.match(/(\d{4}-\d{2}-\d{2})\.md$/) || [])[1] || null;
    let score = null;
    const text = fs
      .readFileSync(path.join(resultsDir, f), "utf8")
      .replace(/\r\n/g, "\n");
    if (!date) {
      const hm = text.match(/^# Результат (EVAL-\d+) — (\d{4}-\d{2}-\d{2})/m);
      if (hm) date = hm[2];
    }
    const sm = text.match(/^- \*\*Счёт\*\*: (\d+\/\d+)\s*$/m);
    if (sm) score = sm[1];
    if (!date) date = "unknown";
    const prov = parseProvenance(text);
    if (!byId.has(id)) byId.set(id, []);
    byId
      .get(id)
      .push({ file: f, date, score, valid: prov.valid, invalidReason: prov.reason });
  }
  return byId;
}

/**
 * Analyze staleness. Returns { releaseDate, rows } where rows is
 * [{ id, results, newest, ageDays, missing }].
 */
function analyze(root) {
  const evalsDir = path.join(root, "docs", "evals");
  const resultsDir = path.join(evalsDir, "results");
  const changelog = path.join(root, "CHANGELOG.md");
  const releaseDate = latestReleaseDate(changelog);
  const results = listResults(resultsDir);
  const rows = listEvals(evalsDir).map((id) => {
    const rs = (results.get(id) || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const newest = rs[0] || null;
    let missing = !newest || newest.date === "unknown" || !releaseDate;
    let reason = !newest || newest.date === "unknown" ? "no results" : "";
    if (!missing && !newest.valid) {
      // Provenance gate (A3): an unverified NEWEST result does not count —
      // a run recorded without agent/commit binding must fail --strict.
      missing = true;
      reason = `newest result unverified (${newest.invalidReason})`;
    }
    const ageDays = missing ? Infinity : daysBetween(newest.date, releaseDate);
    return { id, results: rs, newest, ageDays, missing, reason };
  });
  return { releaseDate, rows };
}

function renderTrend(root, analysis) {
  const lines = [
    "# Evals trend",
    "",
    `> Сгенерировано \`scripts/evals-staleness.js --trend\` — последний релиз: **${analysis.releaseDate || "n/a"}**.`,
    "",
    "| Eval | Прогонов | Последний результат | Счёт | Возраст (дн.) |",
    "| ---- | -------- | ------------------- | ---- | ------------- |",
  ];
  for (const r of analysis.rows) {
    const count = r.results.length;
    const last = r.newest ? `${r.newest.date} (\`${r.newest.file}\`)` : "—";
    const score = r.newest && r.newest.score ? r.newest.score : "—";
    const age = r.missing ? "∞" : String(r.ageDays);
    lines.push(`| ${r.id} | ${count} | ${last} | ${score} | ${age} |`);
  }
  lines.push("");
  return lines.join("\n");
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = path.resolve(
    args.root || process.env.FAIF_ROOT || path.join(__dirname, "..")
  );
  const analysis = analyze(root);

  if (!analysis.releaseDate) {
    console.error("evals-staleness: cannot determine latest release date from CHANGELOG.md.");
    process.exit(1);
  }

  const stale = analysis.rows.filter((r) => r.missing || r.ageDays > args.maxAgeDays);

  console.log(`evals-staleness: latest release ${analysis.releaseDate}, max age ${args.maxAgeDays}d`);
  for (const r of analysis.rows) {
    const age = r.missing ? r.reason || "no results" : `${r.ageDays}d old`;
    const mark = r.missing || r.ageDays > args.maxAgeDays ? "STALE" : "ok";
    const score = r.newest && r.newest.score ? `, score ${r.newest.score}` : "";
    console.log(`  [${mark}] ${r.id}: ${age}${score}`);
  }

  if (args.trend) {
    const out = path.join(root, "docs", "evals", "TREND.md");
    fs.writeFileSync(out, renderTrend(root, analysis) + "\n");
    console.log(`evals-staleness: trend written to ${path.relative(root, out)}`);
  }

  if (args.strict && stale.length > 0) {
    console.error(
      `evals-staleness: FAIL — ${stale.length} eval(s) stale or missing results: ` +
        stale.map((r) => r.id).join(", ")
    );
    process.exit(1);
  }
  console.log("evals-staleness: OK.");
}

module.exports = { analyze, renderTrend, parseArgs, daysBetween, latestReleaseDate };

if (require.main === module) main();
