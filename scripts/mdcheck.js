// mdcheck — structural markdown validation, aligned with docs/markdown-basics.md
// (syntax reference) and docs/markdown-style.md (project conventions).
//
// Checks per file (code fences and inline code are excluded from all of them):
//   1. unbalanced code fences (``` / ~~~)
//   2. exactly one H1 (with a deliberate exception for v0.x skills)
//   3. heading levels nest (no skips) and never exceed H6
//   4. links have text and a target: `[](...)` / `[text]()` are errors
//   5. images carry alt text: `![](...)` is an error (accessibility)
//   6. task-list items are well-formed: `- [ ]` / `- [x]` / `- [X]`
//   7. pipe tables: a separator row exists under the header, and every
//      row keeps the header's column count (renders broken otherwise)
//   8. paired inline HTML tags balance (`<kbd>`, `<table>`, `<tr>`, …)
//   9. no hard tabs, except where the language makes them meaningful
//
// Usage: node scripts/mdcheck.js
// Exit 0 = clean, 1 = problems found.

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

// A tab is meaningful indentation in these languages, so a block of Go or a
// Makefile cannot be space-converted without changing what it means. Every
// other language indents with spaces, and a hard tab there is a typo that
// survives review because nothing in the gate chain looks for one:
// stylecheck's no-tabs-in-indent rule scans .js only, and markdownlint is not
// wired into this repository.
const TAB_OK_LANGUAGES = new Set(["go", "make", "makefile", "gmake", "cmake"]);

const dirs = [
  "adapters",
  "commands",
  "context",
  "docs",
  "policies",
  "personas",
  "playbooks",
  "rules",
  "skills",
  "snippets",
  "standards",
  "templates",
  "workflows",
];

function walk(dir, arr) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, arr);
    else if (e.name.endsWith(".md")) arr.push(p);
  }
}

const files = [];
dirs.forEach((d) => walk(path.join(root, d), files));
files.push(path.join(root, "README.md"), path.join(root, "CHANGELOG.md"));

// Skills that came from the canonical v0.x library use a deliberate multi-H1
// section format ("# Purpose", "# When To Use", "# Workflow"...). The H1 rule
// applies everywhere else, plus these hand-authored v1.1 skills:
const h1StrictSkills = [
  "skills/scss/animations.md",
  "skills/scss/responsive-layout.md",
  "skills/scss/tailwind-theme-builder.md",
  "skills/ui/frontend-design.md",
  "skills/ui/product-showcase.md",
  "skills/ui/shadcn-blocks.md",
  "skills/ui/web-artifacts-builder.md",
];
function h1RuleApplies(p) {
  if (!p.replace(/\\/g, "/").includes("/skills/")) return true;
  const rel = path.relative(root, p).replace(/\\/g, "/");
  return h1StrictSkills.includes(rel);
}

const problems = [];

// Strip inline code spans so syntax examples inside `` ` `` don't trip checks.
function stripInline(line) {
  return line.replace(/`[^`]*`/g, " ");
}

// Paired HTML tags whose balance is checked. Void/self-closing tags
// (br, hr, img, input, …) are not in this set.
const PAIRED_TAGS = new Set([
  "a", "b", "div", "details", "em", "i", "kbd", "span", "strong", "sub",
  "summary", "sup", "table", "tbody", "td", "tfoot", "th", "thead", "tr", "u",
]);
const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/g;

function check(p) {
  const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  let fenceLang = "";
  let h1count = 0;
  const hLevels = [];
  const tagStack = {}; // tag name -> open count

  // Reference-style links: `[text]` and `[text][ref]` open the same way a task
  // marker does, so collect the definitions and use them to tell the two apart.
  const refDefs = new Set();
  for (const line of lines) {
    const def = line.match(/^\[([^\]]+)\]:/);
    if (def) refDefs.add(def[1]);
  }

  // Per-line text checks run outside fences with inline code stripped.
  const textLines = []; // { ln, text } for table grouping

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    const ln = i + 1;

    // fence open/close. A closing fence carries no info string; an opening one
    // must, per policies/markdown/markdown-policy.md. Per CommonMark a closing
    // fence is at least as long as the opener, so ``` cannot close ```` — and
    // without that, every fence after it is misread.
    const fm = trimmed.match(/^(`{3,}|~{3,})(.*)$/);
    if (fm) {
      const ch = fm[1][0];
      const len = fm[1].length;
      const info = fm[2].trim();
      if (!inFence) {
        inFence = true;
        fenceChar = ch;
        fenceLen = len;
        fenceLang = info.toLowerCase();
        if (info === "") problems.push(`${p}:${ln} fence without a language (policy requires one)`);
      } else if (ch === fenceChar && len >= fenceLen && info === "") {
        inFence = false;
        fenceChar = "";
        fenceLen = 0;
        fenceLang = "";
      }
      continue;
    }

    // Hard tabs. Checked before the `inFence` skip below, because tabs hide
    // inside code blocks where the rest of the per-line checks do not run —
    // which is where all 201 of them were found.
    if (raw.includes("\t") && !TAB_OK_LANGUAGES.has(fenceLang)) {
      problems.push(
        `${p}:${ln} hard tab${inFence ? ` in a ${fenceLang} block` : ""} — use spaces (TAB_OK_LANGUAGES exempts go/make)`,
      );
    }
    if (inFence) continue;

    const text = stripInline(raw);

    // ATX headings — 1..6 only. `#######` (7+) is not a valid heading at all.
    const h = trimmed.match(/^(#{1,6})\s+\S/);
    if (h) {
      const lvl = h[1].length;
      if (lvl === 1) h1count++;
      const prev = hLevels[hLevels.length - 1];
      if (prev && lvl > prev + 1) {
        problems.push(`${p}:${ln} skip heading H${prev}->H${lvl}`);
      }
      hLevels.push(lvl);
    } else if (/^#{7,}\s+\S/.test(trimmed)) {
      problems.push(`${p}:${ln} invalid heading level (max is H6)`);
    }

    // Links: `[](...)` empty text, `[text]()` empty target.
    const linkRe = /(!?)\[([^\]]*)\]\(([^)]*)\)/g;
    let lm;
    while ((lm = linkRe.exec(text))) {
      const isImage = lm[1] === "!";
      const label = lm[2].trim();
      const target = lm[3].trim();
      if (isImage) {
        if (!label) problems.push(`${p}:${ln} image without alt text: ![](${target})`);
      } else {
        if (!label) problems.push(`${p}:${ln} link without text: [](${target})`);
        if (!target) problems.push(`${p}:${ln} link without target: [${label}]()`);
      }
    }

    // Task lists: only `- [ ]`, `- [x]`, `- [X]` are valid checkbox forms.
    // A bullet that opens with a link — `- [text](url)` or `- [ref]` — is not a
    // broken checkbox. Inline links give themselves away with the bracket that
    // follows; reference links are recognised by having a definition in the file.
    const task = text.match(/^\s*[-*+]\s+\[([^\]]*)\](.)?/);
    const isLinkOrRef = task && (task[2] === "(" || task[2] === "[" || refDefs.has(task[1]));
    if (task && !isLinkOrRef && ![" ", "x", "X"].includes(task[1])) {
      problems.push(`${p}:${ln} malformed checklist item: [${task[1]}] (use [ ], [x] or [X])`);
    }

    // Paired HTML tag balance.
    let tm;
    tagRe.lastIndex = 0;
    while ((tm = tagRe.exec(text))) {
      const tag = tm[1].toLowerCase();
      if (!PAIRED_TAGS.has(tag)) continue;
      const isClose = tm[0].startsWith("</");
      const isSelfClose = /\/\s*>$/.test(tm[0]);
      if (isClose) tagStack[tag] = (tagStack[tag] || 0) - 1;
      else if (!isSelfClose) tagStack[tag] = (tagStack[tag] || 0) + 1;
    }

    textLines.push({ ln, text });
  }

  // Pipe tables: for each separator row the block above (header) and below
  // (body rows) must keep the same column count.
  const isTableRow = (t) => /^\s*\|.*\|\s*$/.test(t) || (t.includes("|") && /\S/.test(t) && !/^\s*[-:| ]+\s*$/.test(t));
  const isSeparator = (t) => /^\s*\|?[\s:|-]+\|\s*$/.test(t) && t.includes("-") && t.includes("|");
  const columnCount = (t) => {
    let s = t.trim().replace(/\\\|/g, "·");
    if (s.startsWith("|")) s = s.slice(1);
    if (s.endsWith("|")) s = s.slice(0, -1);
    return s.split("|").length;
  };

  for (let i = 0; i < textLines.length; i++) {
    if (!isSeparator(textLines[i].text)) continue;
    const sep = textLines[i];
    const header = textLines[i - 1];
    if (!header || !isTableRow(header.text) || isSeparator(header.text)) {
      problems.push(`${p}:${sep.ln} table separator without a header row`);
      continue;
    }
    const cols = columnCount(header.text);
    if (columnCount(sep.text) !== cols) {
      problems.push(`${p}:${sep.ln} table column mismatch: header ${cols} vs separator ${columnCount(sep.text)}`);
    }
    for (let j = i + 1; j < textLines.length; j++) {
      const row = textLines[j];
      if (!isTableRow(row.text) || isSeparator(row.text)) break;
      const rc = columnCount(row.text);
      if (rc !== cols) {
        problems.push(`${p}:${row.ln} table column mismatch: header ${cols} vs row ${rc}`);
      }
    }
  }

  for (const [tag, n] of Object.entries(tagStack)) {
    if (n !== 0) problems.push(`${p}: unbalanced <${tag}> tags (${n > 0 ? `${n} unclosed` : `${-n} extra closing`})`);
  }

  if (inFence) problems.push(`${p}: unbalanced fence (${fenceChar})`);
  if (h1count !== 1 && !p.endsWith("CHANGELOG.md") && h1RuleApplies(p)) {
    problems.push(`${p}: H1 count = ${h1count} (expected 1)`);
  }
}

for (const f of files) check(f);
console.log("checked", files.length, "md files");
if (problems.length === 0) {
  console.log("OK: no structural markdown problems.");
} else {
  console.log("PROBLEMS (" + problems.length + "):");
  problems.forEach((x) => console.log(" - " + x));
}
process.exit(problems.length ? 1 : 0);
