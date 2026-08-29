// linkcheck — verify internal markdown links and inline-code .md references.
//
// refscheck verifies triggers/*.yaml includes; this closes the gap for the
// markdown body itself: a typo'd `[x](skills/foo.md)` or a backticked
// `skills/typo.md` that no longer exists anywhere in the docs.
//
// Checks two forms against the filesystem:
//   1. markdown links `[text](target)` — resolved relative to the file's
//      directory, then against the repo root;
//   2. inline-code tokens that look like a root-relative layer path ending
//      in `.md` ( `` `skills/react/create-custom-hook.md` `` ).
//
// Code is excluded from both scans: fenced blocks (examples) and inline
// spans (illustrative placeholders like `[text](url)`) are stripped before
// link detection, and only stripped fences are removed before the .md-ref
// scan (the backticked refs are the point of that check).
//
// External links (http/https/mailto), pure anchors, and generated files are
// skipped. Legacy docs/foundation/ is skipped (kept as archive).
//
// Usage: node scripts/linkcheck.js
// Exit 0 = clean, 1 = broken links found.

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

const SCAN_DIRS = [
  "adapters", "checklists", "commands", "context", "docs", "examples",
  "policies", "personas", "playbooks", "prompts", "rules", "skills",
  "snippets", "standards", "templates", "workflows",
];
const ROOT_FILES = ["README.md", "CHANGELOG.md", "CONTRIBUTING.md", "CODE_OF_CONDUCT.md"];
const SKIP_SUBTREE = path.join("docs", "foundation");

const EXTERNAL = /^[a-zA-Z][a-zA-Z0-9+.-]*:|^\/\//;

function stripFences(raw) {
  return raw.replace(/```[\s\S]*?(?:```|$)/g, " ");
}
function stripInline(raw) {
  return raw.replace(/`[^`]*`/g, " ");
}

function collect() {
  const files = [];
  for (const d of SCAN_DIRS) {
    const base = path.join(root, d);
    if (!fs.existsSync(base)) continue;
    (function walk(dir) {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name === "node_modules" || e.name === ".git") continue;
          if (p.endsWith(SKIP_SUBTREE)) continue;
          walk(p);
        } else if (e.name.endsWith(".md")) files.push(p);
      }
    })(base);
  }
  for (const f of ROOT_FILES) {
    const p = path.join(root, f);
    if (fs.existsSync(p)) files.push(p);
  }
  return files;
}

function checkTarget(target, file, problems) {
  let t = target.trim();
  if (!t || t.startsWith("#")) return;           // fragment / empty
  const hash = t.indexOf("#");
  if (hash > 0) t = t.slice(0, hash);            // strip anchor
  if (!t || EXTERNAL.test(t)) return;
  // image/data/JS scheme targets and template placeholders
  if (/^(data|javascript|vbscript|tel|mailto):/i.test(t)) return;

  const candidates = [path.resolve(path.dirname(file), t), path.resolve(root, t)];
  if (candidates.some((c) => fs.existsSync(c))) return;
  problems.push(`${file}: broken link target "${target.trim()}"`);
}

const files = collect();
const problems = [];

for (const file of files) {
  const raw = fs.readFileSync(file, "utf8");

  // 1. markdown links — skip code fences and inline code (placeholder examples)
  const linkRe = /!?\[[^\]]*\]\(\s*([^)\s]+)(?:[^)]*)\)/g;
  let m;
  const linkText = stripInline(stripFences(raw));
  while ((m = linkRe.exec(linkText))) checkTarget(m[1], file, problems);

  // 2. inline-code root-relative layer paths ending in .md
  const codeRe = /`([a-z][a-z0-9_/-]*\.md)`/g;
  const codeText = stripFences(raw);
  while ((m = codeRe.exec(codeText))) {
    const ref = m[1];
    const layer = ref.split("/")[0];
    if (!SCAN_DIRS.includes(layer) && layer !== "triggers") continue;
    if (layer === "docs" && ref.startsWith("docs/foundation")) continue;
    if (!fs.existsSync(path.join(root, ref))) {
      problems.push(`${file}: missing inline ref "${ref}"`);
    }
  }
}

console.log("linkcheck:", files.length, "md files scanned");
if (problems.length === 0) {
  console.log("OK: no broken internal links.");
} else {
  console.log(`PROBLEMS (${problems.length}):`);
  problems.slice(0, 80).forEach((x) => console.log(" - " + x));
  const extra = problems.length - 80;
  if (extra > 0) console.log(`   … and ${extra} more.`);
}
process.exit(problems.length ? 1 : 0);