const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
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

function check(p) {
  const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);
  let inFence = false;
  let fenceChar = "";
  let h1count = 0;
  const hLevels = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    const ln = i + 1;

    // fence open/close
    const fm = trimmed.match(/^(`{3,}|~{3,})/);
    if (fm) {
      if (!inFence) { inFence = true; fenceChar = fm[1][0]; }
      else if (fm[1][0] === fenceChar) { inFence = false; fenceChar = ""; }
      continue;
    }
    if (inFence) continue;

    // ATX headings (skip setext underline lines like --- or ===)
    const h = trimmed.match(/^(#{1,6})\s+\S/);
    if (h) {
      const lvl = h[1].length;
      if (lvl === 1) h1count++;
      const prev = hLevels[hLevels.length - 1];
      if (prev && lvl > prev + 1) {
        problems.push(`${p}:${ln} skip heading H${prev}->H${lvl}`);
      }
      hLevels.push(lvl);
    }

    // table separator vs content: check column-count mismatch
    // (a line starting/containing | and another | in code handled by inFence)
    if (/^\|/.test(trimmed)) {
      // count unescaped pipes
      const cols = (trimmed.match(/\|/g) || []).length - 1;
      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        // fine; real alignment check needs the block — skip strict table check here
      }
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