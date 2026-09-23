// One-off maintenance helper: remove standards stubs superseded by
// the consolidated subdomain files. Safe to re-run; harmless when clean.
const fs = require("fs");
const path = require("path");

const KEEP = new Set([
  "accessibility/accessibility.md",
  "architecture/architecture.md",
  "git/git.md",
  "javascript/javascript.md",
  "nextjs/nextjs.md",
  "performance/performance.md",
  "react/react.md",
  "scss/scss.md",
  "security/security.md",
  "seo/seo.md",
  "testing/testing.md",
  "typescript/typescript.md",
  "ui/ui.md",
  "README.md",
]);

const root = path.join(__dirname, "..", "standards");
let deleted = 0;
for (const entry of fs.readdirSync(root)) {
  const p = path.join(root, entry);
  if (fs.statSync(p).isDirectory()) {
    for (const f of fs.readdirSync(p)) {
      if (!f.endsWith(".md")) continue;
      const rel = entry + "/" + f;
      if (!KEEP.has(rel)) {
        fs.unlinkSync(path.join(p, f));
        console.log("removed", rel);
        deleted++;
      }
    }
  } else if (!KEEP.has(entry)) {
    fs.unlinkSync(p);
    console.log("removed", entry);
    deleted++;
  }
}
console.log("deleted stubs:", deleted);
