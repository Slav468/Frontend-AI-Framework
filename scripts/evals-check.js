// evals-check.js — validate the eval catalog in docs/evals/.
//
// Usage:
//   node scripts/evals-check.js [root]
//
// Checks (non-README eval files):
//   1. H1 starts with "EVAL-";
//   2. required sections present: "## Задача" (or "## Task"),
//      "## Ожидаемый результат" (or "## Expected result"),
//      "## Чек-лист" (or "## Checklist");
//   3. a "- **Скиллы**:" (or "**Skills**:") metadata line exists and every
//      `dir/name` reference resolves to skills/dir/name.md.
// Also fails if the catalog is empty (README only).
// Exit 0 on success, 1 with a problem list otherwise.

const fs = require("fs");
const path = require("path");

const root = path.resolve(
  process.argv[2] || process.env.FAIF_ROOT || path.join(__dirname, "..")
);
const evalsDir = path.join(root, "docs", "evals");

const problems = [];

if (!fs.existsSync(evalsDir)) {
  console.error("evals: no docs/evals directory.");
  process.exit(1);
}

const files = fs
  .readdirSync(evalsDir)
  .filter((f) => f.endsWith(".md") && f !== "README.md")
  .sort();

if (files.length === 0) {
  console.error("evals: catalog is empty (only README.md). Add at least one eval.");
  process.exit(1);
}

for (const file of files) {
  const text = fs.readFileSync(path.join(evalsDir, file), "utf8");

  if (!/^# EVAL-\d+/m.test(text))
    problems.push(`${file}: H1 must start with "EVAL-<number>"`);

  const required = [
    [/^## (Задача|Task)\s*$/m, "section \"## Задача\""],
    [/^## (Ожидаемый результат|Expected result)\s*$/m, "section \"## Ожидаемый результат\""],
    [/^## (Чек-лист|Checklist)/m, "section \"## Чек-лист\""],
  ];
  for (const [re, label] of required)
    if (!re.test(text)) problems.push(`${file}: missing ${label}`);

  const skillsLine = text.match(/^-\s*\*\*(Скиллы|Skills)\*\*:\s*(.+)$/m);
  if (!skillsLine) {
    problems.push(`${file}: missing "- **Скиллы**:" metadata line`);
    continue;
  }
  const refs = [...skillsLine[2].matchAll(/`([\w-]+)\/([\w-]+)`/g)].map(
    (m) => `${m[1]}/${m[2]}`
  );
  if (refs.length === 0)
    problems.push(`${file}: "Скиллы" line has no \`dir/name\` references`);
  for (const ref of refs) {
    if (!fs.existsSync(path.join(root, "skills", `${ref}.md`)))
      problems.push(`${file}: skill reference "${ref}" does not resolve to skills/${ref}.md`);
  }
}

if (problems.length) {
  console.error(`evals: ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

console.log(`evals check passed (${files.length} eval file(s)).`);
