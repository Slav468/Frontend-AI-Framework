const fs = require("fs");
const path = require("path");
const root = "e:/AI/Settings/Frontend-AI-Framework-v1.1.0";
const files = [];
(function walk(d) {
  fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".md")) files.push(p);
  });
})("skills");

let bad = 0;
for (const f of files) {
  const raw = fs.readFileSync(f, "utf8");
  const t = raw.replace(/\r\n/g, "\n");
  const fm = t.match(/^---\n([\s\S]*?)\n---/);
  const hasName = fm && /^name:/m.test(fm[1]);
  const hasDesc = fm && /^description:/m.test(fm[1]);
  if (!hasName || !hasDesc) {
    console.log("bad fm:", path.basename(f), { name: hasName, desc: hasDesc });
    bad++;
  }
}
console.log("skills checked:", files.length, "bad fm:", bad);