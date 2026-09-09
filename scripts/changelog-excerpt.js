// changelog-excerpt.js — print the newest release section from CHANGELOG.md.
//
// Usage: node scripts/changelog-excerpt.js [changelogPath]
// Prints everything from the first "## X.Y.Z ..." heading up to (excluding)
// the next "## " heading — the body of the latest release, for GitHub Releases.
// Exits 1 if no versioned section is found.

const fs = require("fs");
const path = require("path");

const file = process.argv[2] || path.join(__dirname, "..", "CHANGELOG.md");
const text = fs.readFileSync(file, "utf8");
const lines = text.split(/\r?\n/);

const start = lines.findIndex((l) => /^## \d+\.\d+\.\d+/.test(l));
if (start === -1) {
  console.error("changelog-excerpt: no '## X.Y.Z' section found.");
  process.exit(1);
}

let end = lines.length;
for (let i = start + 1; i < lines.length; i++) {
  if (/^## /.test(lines[i])) {
    end = i;
    break;
  }
}

console.log(lines.slice(start, end).join("\n").trim());
