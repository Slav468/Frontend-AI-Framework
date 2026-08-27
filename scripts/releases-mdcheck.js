const fs = require("fs");
const path = require("path");

const base = "e:/AI/Settings/Frontend-AI-Framework-v1.1.0/releases";
const dirs = fs.readdirSync(base).filter((n) => {
  const p = path.join(base, n);
  return fs.statSync(p).isDirectory();
});

const files = [];
for (const d of dirs) {
  (function walk(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(md|markdown)$/.test(e.name)) files.push(p);
    });
  })(path.join(base, d));
}

const problems = [];
function check(p) {
  const lines = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n").split("\n");
  let inFence = false, fenceChar = "";
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    const fm = trimmed.match(/^(`{3,}|~{3,})/);
    if (fm) {
      if (!inFence) { inFence = true; fenceChar = fm[1][0]; }
      else if (fm[1][0] === fenceChar) { inFence = false; fenceChar = ""; }
    }
  }
  if (inFence) problems.push(p.slice(base.length + 1) + ` (${fenceChar})`);
}
files.forEach(check);

console.log("unpacked md under releases/: " + files.length);
if (problems.length === 0) console.log("OK: no unbalanced fences.");
else { console.log("FENCE PROBLEMS (" + problems.length + "):"); problems.forEach((x) => console.log(" - " + x)); }