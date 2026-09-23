// run-evals.js — run harness for the eval catalog (docs/evals/).
//
// Gives the catalog a measurable loop: a checkpoint list and a recorded
// result per run, so the same eval on different agents/dates can be compared.
//
// Usage:
//   node scripts/run-evals.js                     # list evals + checkpoint counts
//   node scripts/run-evals.js EVAL-01             # start a run: emit a result file
//   node scripts/run-evals.js EVAL-01 --score     # latest scores for that eval
//   node scripts/run-evals.js --score             # latest score per eval
//
// The result file (docs/evals/results/EVAL-XX-<date>.md) starts with a
// provenance frontmatter block (eval, date, commit, agent, model,
// validated_by) and contains the task's checkboxes (checked = pass). Fill the
// <заполнить> placeholders after a real agent run and commit it; `--score`
// then shows the trend and marks results with unfilled provenance as
// [unverified]. A result file with all boxes checked, a score and a filled
// provenance block is the unit of "eval passed".
//
// Exit 0 always (listing/scores are informational); missing eval id -> 1.

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const EVALS = path.join(ROOT, "docs", "evals");
const RESULTS = path.join(EVALS, "results");

function today() {
  return new Date().toISOString().slice(0, 10);
}

function readEvals() {
  if (!fs.existsSync(EVALS)) return [];
  return fs
    .readdirSync(EVALS)
    .filter((f) => f.startsWith("EVAL-") && f.endsWith(".md"))
    .sort();
}

// Section contents bounded by the next heading or EOF, done line-by-line —
// regex lookaheads fail on empty lines (\r\n / blank lines after headings).
function sectionAfter(text, headingPrefix) {
  const lines = text.split("\n");
  let i = lines.findIndex((l) => l.startsWith(headingPrefix));
  if (i === -1) return null;
  i++; // skip the heading line
  const out = [];
  for (; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) break;
    out.push(lines[i]);
  }
  return out;
}

function parseChecklist(text) {
  const body = sectionAfter(text, "## Чек-лист");
  if (!body) return [];
  const items = [];
  for (const line of body) {
    const box = line.match(/^- \[( |x|X)\]\s*(.+)$/);
    if (box) items.push({ checked: box[1] !== " ", text: box[2] });
  }
  return items;
}

function parseSkills(line) {
  return [...line.matchAll(/`([\w-]+\/[\w-]+)`/g)].map((m) => m[1]);
}

function loadEval(file) {
  // Normalize CRLF: "\r" counts as a line terminator for JS regexes, which
  // made the lazy body stop early (empty checklist). Same class of bug as the
  // CRLF frontmatter export one — normalize once at read.
  const text = fs.readFileSync(path.join(EVALS, file), "utf8").replace(/\r\n/g, "\n");
  const id = file.match(/^(EVAL-\d+)/)[1];
  const title = (text.match(/^# (EVAL-\d+): (.+)$/m) || [])[2] || file;
  const skillsLine = text.match(/^-\s*\*\*Скиллы\*\*:\s*(.+)$/m);
  const complexity = (text.match(/^-\s*\*\*Сложность\*\*:\s*(.+)$/m) || [])[1] || "—";
  const task = (sectionAfter(text, "## Задача") || []).join("\n").trim();
  return {
    id,
    file,
    title: title.trim(),
    skills: skillsLine ? parseSkills(skillsLine[1]) : [],
    complexity: complexity.trim(),
    task: task.trim(),
    checklist: parseChecklist(text),
  };
}

function resultPath(id, runDate = today()) {
  return path.join(RESULTS, `${id}-${runDate}.md`);
}

function latestResults(id) {
  if (!fs.existsSync(RESULTS)) return [];
  return fs
    .readdirSync(RESULTS)
    .filter((f) => f.startsWith(`${id}-`) && f.endsWith(".md"))
    .sort()
    .reverse();
}

function scoreFromFile(f) {
  const text = fs.readFileSync(path.join(RESULTS, f), "utf8");
  const m = text.match(/^-\s*\*\*Счёт\*\*:\s*(\d+)\/(\d+)/m);
  return m ? { have: +m[1], total: +m[2] } : null;
}

// Provenance gate (A3): a result verifies only when its frontmatter block
// carries a real commit SHA and every human field is filled in — the
// `<заполнить>` template placeholder counts as unfilled. Same rule as
// scripts/evals-staleness.js (--strict).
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

// HEAD of the repo the harness runs in — the commit the run is recorded
// against. `unknown` outside a git work tree => the result stays unverified.
function gitHead() {
  const r = spawnSync("git", ["rev-parse", "HEAD"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  return r.status === 0 ? r.stdout.trim() : "unknown";
}

function emitResult(ev) {
  fs.mkdirSync(RESULTS, { recursive: true });
  const runDate = today();
  const out = resultPath(ev.id, runDate);
  const boxes = ev.checklist.map((c) => `- [ ] ${c.text}`).join("\n") || "- [ ] _пусто_";
  const skillsLine = ev.skills.length
    ? ev.skills.map((s) => `  - \`${s}\``).join("\n")
    : "  - _не указаны_";
  const content = [
    "---",
    `eval: ${ev.id}`,
    `date: ${runDate}`,
    `commit: ${gitHead()}`,
    `agent: "<заполнить>"`,
    `model: "<заполнить>"`,
    `validated_by: "<заполнить>"`,
    "---",
    "",
    `# Результат ${ev.id} — ${runDate}`,
    "",
    `- **Eval**: ${ev.title}`,
    `- **Сложность**: ${ev.complexity}`,
    `- **Агент / модель**: <заполнить>`,
    `- **Проект**: <путь>`,
    `- **Скиллы** (что должен был применить агент):`,
    skillsLine,
    `- **Задача**:`,
    "",
    ev.task || "_нет текста задачи_",
    "",
    `## Чек-лист`,
    "",
    boxes,
    "",
    `## Итог`,
    "",
    `- **Счёт**: 0/${ev.checklist.length}`,
    `- **Провалы**: <пункты, которые не прошёл агент — это кандидаты в /report-gap>`,
    `- **Заметки**: <что-то необычное, контекст>`,
    "",
  ].join("\n");
  fs.writeFileSync(out, content);
  return out;
}

function printScores() {
  let any = false;
  for (const file of readEvals()) {
    const ev = loadEval(file);
    const latest = latestResults(ev.id);
    const scores = latest
      .map((f) => ({ file: f, ...scoreFromFile(f) }))
      .filter((s) => s.have !== undefined);
    if (!scores.length) continue;
    any = true;
    const last = scores[0];
    const prov = parseProvenance(
      fs.readFileSync(path.join(RESULTS, last.file), "utf8")
    );
    const mark = prov.valid ? "" : " [unverified]";
    console.log(
      `${ev.id}  ${last.have}/${last.total}${mark}  (${last.file})  ${ev.complexity}`
    );
  }
  if (!any) console.log("no results recorded yet — run `node scripts/run-evals.js EVAL-XX` first.");
}

function main() {
  const arg = process.argv[2];
  if (process.argv.includes("--score")) return printScores();

  if (!arg) {
    console.log("eval catalog (docs/evals/):");
    for (const file of readEvals()) {
      const ev = loadEval(file);
      const latestFiles = latestResults(ev.id);
      const last = latestFiles.length ? scoreFromFile(latestFiles[0]) : null;
      const score = last ? `  [last: ${last.have}/${last.total}]` : "";
      console.log(
        `  ${ev.id}  (${ev.complexity}, ${ev.checklist.length} checks)  ${ev.title}${score}`
      );
    }
    console.log("\nusage: node scripts/run-evals.js EVAL-01   # start a run / emit result file");
    console.log("       node scripts/run-evals.js --score   # latest score per eval");
    return;
  }

  const match = readEvals().find((f) => f.startsWith(`${arg}-`) || f.endsWith(`${arg}.md`));
  if (!match) {
    console.error(`no eval found for "${arg}" — list: node scripts/run-evals.js`);
    process.exit(1);
  }
  const ev = loadEval(match);
  const out = emitResult(ev);
  console.log(`result file: ${path.relative(ROOT, out)}`);
  console.log(`fill the checkboxes after the agent run, then commit.`);
}

main();
