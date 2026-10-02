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

const { execFileSync } = require("child_process");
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

// Root documents, derived from git rather than listed — an enumerated list is
// how CONTRIBUTING, CODE_OF_CONDUCT, USAGE and the audit reports ended up
// unchecked by both this gate and linkcheck, since none sit inside `dirs`.
//
// Only tracked files, so a draft left in the root does not turn the gate red on
// someone's work-in-progress. If git is unavailable (a test fixture outside a
// repository, an exported copy) fall back to the filesystem: over-checking an
// untracked draft is a nuisance, but throwing would take the gate down entirely.
let rootFiles = [];
try {
  rootFiles = execFileSync("git", ["ls-files", "-z", "--", "*.md"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 8 << 20,
  })
    .split("\0")
    .filter((f) => f && !f.includes("/"));
} catch {
  rootFiles = fs.readdirSync(root).filter((f) => f.endsWith(".md"));
}
for (const name of rootFiles) files.push(path.join(root, name));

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

// A line that opens or closes a fenced block. The spacing rules treat these as
// boundaries: a list may sit next to a fence without a blank line between them.
const isFenceMarker = (trimmed) => /^(`{3,}|~{3,})/.test(trimmed);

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
  const src = fs.readFileSync(p, "utf8");
  const lines = src.split(/\r?\n/);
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
  const fenced = new Array(lines.length).fill(false); // true inside a fence or on a marker

  // YAML front matter is not Markdown: its `- item` lines are bindings, not a
  // list, so the spacing rules must not judge them. Roughly a third of our
  // documents carry front matter, and treating it as a list produced a
  // violation for every binding it declares.
  if (lines[0].trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === "---") {
        for (let j = 0; j <= i; j++) fenced[j] = true;
        break;
      }
    }
  }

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
      // A fence marker belongs to the fenced region. Marking it here, before
      // the `continue` below, is what lets the spacing rules see a ``` line
      // inside a ```` block as content rather than as a fence of its own.
      // Without it the line after the marker looks unfenced, and any rule that
      // asks what sits next to a fence answers about the wrong line.
      fenced[i] = true;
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
    // Record fence membership by real line index. The spacing rules below must
    // judge a line against its true neighbours, not against a filtered list:
    // dropping fence lines and pretending the rest are adjacent invents
    // violations wherever a block sits next to a list.
    fenced[i] = fenced[i] === true || inFence || isFenceMarker(trimmed);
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

  // ------------------------------------------------------- blank-line spacing
  // MD012, MD022, MD032. Every line is judged against its real neighbours;
  // a line inside a fence, and a fence marker itself, is a boundary the rules
  // yield to rather than a candidate.
  const isBlankAt = (i) => i >= 0 && i < lines.length && lines[i].trim() === "";
  const isHeadingAt = (i) => i >= 0 && i < lines.length && /^#{1,6}\s+\S/.test(lines[i].trim());
  const isListAt = (i) => i >= 0 && i < lines.length && /^\s*([-*+]|\d+[.)])\s+\S/.test(lines[i]);
  const fencedAt = (i) => i < 0 || i >= lines.length || fenced[i] === true;

  for (let i = 0; i < lines.length; i++) {
    if (fenced[i]) continue;

    // MD012: never two consecutive blank lines.
    if (isBlankAt(i) && isBlankAt(i - 1) && fencedAt(i - 1) === false) {
      problems.push(`${p}:${i + 1} multiple consecutive blank lines`);
      continue;
    }

    if (isHeadingAt(i)) {
      // MD022: a blank line above and below every heading. At the very top of a
      // file there is nothing above, so the first heading is exempt.
      if (i > 0 && !isBlankAt(i - 1) && fencedAt(i - 1) === false) {
        problems.push(`${p}:${i + 1} heading needs a blank line above`);
      }
      if (isBlankAt(i + 1) === false && fencedAt(i + 1) === false) {
        problems.push(`${p}:${i + 2} heading needs a blank line below`);
      }
    }
  }

  // MD032, as its own pass over list runs. A list item may wrap onto several
  // indented continuation lines, so "is this line an item" does not locate the
  // end of a list — membership has to carry forward, or every second line of a
  // wrapped bullet looks like the start of a new list. Judging each line
  // against its neighbour alone reported a violation for most wrapped bullets.
  const inRun = new Array(lines.length).fill(false);
  const runs = [];
  let run = null;
  for (let i = 0; i < lines.length; i++) {
    if (fenced[i]) continue;
    const indented = /^\s+\S/.test(lines[i]) && lines[i].trim() !== "";
    const belongs = isListAt(i) || (indented && inRun[i - 1] === true);
    inRun[i] = belongs;
    if (belongs === false) {
      if (run) {
        runs.push(run);
        run = null;
      }
      continue;
    }
    if (run) run.last = i;
    else run = { first: i, last: i };
  }
  if (run) runs.push(run);

  for (const r of runs) {
    const before = r.first - 1;
    const after = r.last + 1;
    if (before >= 0 && !isBlankAt(before) && fencedAt(before) === false) {
      problems.push(`${p}:${r.first + 1} list needs a blank line above`);
    }
    if (after < lines.length && !isBlankAt(after) && fencedAt(after) === false) {
      problems.push(`${p}:${after + 1} list needs a blank line below`);
    }
  }

  // MD007: a nested list aligns to the content column of its parent item. The
  // guides now say two spaces for a bullet under a bullet, and nothing here
  // checked it — a document could contradict the rule it was told to follow.
  const stack = [];
  for (let i = 0; i < lines.length; i++) {
    if (fenced[i]) continue;
    const m = lines[i].match(/^(\s*)([-*+]|\d+[.)])(\s+)\S/);
    if (!m) {
      // A blank line ends the current nesting level but keeps the outer ones.
      if (isBlankAt(i)) stack.length = Math.min(stack.length, 1);
      continue;
    }
    const indent = m[1].replace(/\t/g, "  ").length;
    // Where the item's text starts. A child aligns to that, not to a fixed
    // two: a bullet under `1. ` needs three spaces, because the ordered marker
    // is three characters wide. Requiring two everywhere reports every such
    // list in the repository.
    const content = indent + m[2].length + m[3].length;
    while (stack.length > 0 && stack[stack.length - 1].indent > indent) stack.pop();
    const parent = stack.length > 0 ? stack[stack.length - 1] : null;
    // Equal indent means a sibling of the open item, not a child of it.
    if (parent === null || parent.indent === indent) {
      stack.push({ indent, content });
      continue;
    }
    if (indent !== parent.content) {
      problems.push(`${p}:${i + 1} list indent ${indent}, expected ${parent.content} (MD007)`);
    }
    stack.push({ indent, content });
  }

  // MD049 / MD050: one emphasis marker and one strong marker per document.
  // They are checked separately because they are separate rules, which is
  // exactly the trap: `___text___` satisfies one and breaks the other.
  let emphStyle = null;
  let strongStyle = null;
  for (let i = 0; i < lines.length; i++) {
    if (fenced[i]) continue;
    const text = stripInline(lines[i]);
    if (text.trim() === "") continue;

    // MD036: a whole paragraph in emphasis is a heading that was not marked up
    // as one. It renders as body text and disappears from the document outline.
    // Two exemptions, both matching markdownlint: the inner text may not
    // contain the marker, so `**Label:** text **more**` is an ordinary
    // paragraph; and emphasis ending in punctuation is a labelled sentence,
    // not a heading.
    const trim = text.trim();
    const PUNCT = /[.,;:!?]$/;
    const aloneAsterisk = trim.match(/^(\*{1,3})(\S[^*]*?\S)\1$/);
    const aloneUnderscore = trim.match(/^(_{1,3})(\S[^_]*?\S)\1$/);
    const asHeading = [aloneAsterisk, aloneUnderscore].find((m) => m && PUNCT.test(m[2]) === false);
    if (asHeading) {
      problems.push(`${p}:${i + 1} emphasis used instead of a heading (MD036)`);
      continue;
    }

    // Mask strong spans first so `**text**` is not also read as emphasis.
    let masked = text;
    const strongAsterisk = /\*\*(?!\s)([^*]+?)(?<!\s)\*\*/g;
    const strongUnderscore = /(?<![A-Za-z0-9_])__(?!\s)([^_]+?)(?<!\s)__(?![A-Za-z0-9_])/g;
    for (const [re, kind] of [[strongAsterisk, "asterisk"], [strongUnderscore, "underscore"]]) {
      if (re.test(masked) === false) continue;
      if (strongStyle === null) strongStyle = kind;
      else if (strongStyle !== kind) {
        problems.push(`${p}:${i + 1} strong style is ${kind}, document uses ${strongStyle} (MD050)`);
      }
      masked = masked.replace(re, " ");
    }

    // A marker escaped with a backslash is literal text, not emphasis: the line
    // explaining `\*not emphasis\*` must not be read as using the wrong style.
    const emphAsterisk = /(?<![A-Za-z0-9*\\])\*(?!\s)([^*\n]+?)(?<!\s)\*(?![A-Za-z0-9*\\])/g;
    const emphUnderscore = /(?<![A-Za-z0-9_])_(?!\s)([^_\n]+?)(?<!\s)_(?![A-Za-z0-9_])/g;
    for (const [re, kind] of [[emphAsterisk, "asterisk"], [emphUnderscore, "underscore"]]) {
      if (re.test(masked) === false) continue;
      if (emphStyle === null) emphStyle = kind;
      else if (emphStyle !== kind) {
        problems.push(`${p}:${i + 1} emphasis style is ${kind}, document uses ${emphStyle} (MD049)`);
      }
      masked = masked.replace(re, " ");
    }
  }

  // MD047: exactly one trailing newline. stylecheck enforces this for .js
  // only, so a Markdown file could end without one and nothing would say so.
  if (src.length > 0) {
    if (src.endsWith("\n\n")) {
      problems.push(`${p}: more than one trailing newline at end of file`);
    } else if (src.endsWith("\n") === false) {
      problems.push(`${p}: missing final newline`);
    }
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
