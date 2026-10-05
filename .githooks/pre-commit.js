#!/usr/bin/env node
// pre-commit hook: print the rules that apply to the files in this commit.
//
// Why this exists: the policy layers are passive. An agent or a person can edit
// `docs/x.md` all session without ever opening policies/markdown/markdown-policy,
// and nothing complains until a gate fails. This fires on the one moment that
// is already guaranteed to happen — the commit — and puts the applicable rules
// in front of the person who is holding the uncommitted change.
//
// It does not block. A hook that can be --no-verify'd and one that fails on a
// rule the reader has not read yet are both ways of teaching the same lesson by
// repetition, which is not a lesson. It prints; what happens next is a decision.
//
// Wired via `git config core.hooksPath .githooks`.

const { execFileSync } = require("child_process");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const changed = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR"], {
  cwd: ROOT, encoding: "utf8",
}).split(/\r?\n/).filter(Boolean);

if (!changed.length) process.exit(0);

// The task text matters and was found to be load-bearing. For the same file,
// docs/MODULE-AUDIT.md:
//   "review the changes in this commit"  -> triggers include markdown,
//                                          but markdown/markdown-policy and
//                                          format-markdown are NOT in include
//   "записать находку в docs/MODULE-AUDIT.md" -> both ARE in include
// So a generic sentence here silently drops the policy governing the very file
// being committed, and prints a longer-looking rule set that is missing the
// relevant one. Naming the paths is what makes the set complete.
const task = `edit ${changed.slice(0, 8).join(", ")}`;

let out;
try {
  out = execFileSync(process.execPath,
    [path.join(ROOT, "scripts", "context-engine.js"), task, "--project", ROOT,
      ...changed.flatMap((f) => ["--path", f]), "--json"],
    { cwd: ROOT, encoding: "utf8", maxBuffer: 16 << 20 });
} catch {
  // Never block a commit because the router could not answer.
  process.exit(0);
}

let r;
try { r = JSON.parse(out); } catch { process.exit(0); }

// r.route.triggers is candidateTriggers merged with selectedTriggers, so it
// lists up to 8 triggers that merely scored — including ones the router did not
// select. Printing those as "rules in play" shows a trigger with no policy, no
// rule and no skill beneath it, which reads as a lost rule rather than an
// unselected candidate. include is built from `selected`, so that is the only
// set whose contents the lines below can vouch for.
const selected = (r.route?.decisionTrace?.decisions?.selectedTriggers || []).map((t) => t.name);
const candidates = (r.route?.candidateTriggers || []).map((t) => t.name)
  .filter((n) => !selected.includes(n));

const inc = r.include || {};
const lines = [];
lines.push("");
lines.push(`  pre-commit — ${changed.length} file(s); rules in play for this change:`);
if (selected.length) lines.push(`    triggers : ${selected.join(", ")}`);
if (candidates.length) lines.push(`    scored   : ${candidates.join(", ")} (not selected)`);
for (const field of ["policies", "rules", "skills", "commands"]) {
  const v = inc[field];
  if (Array.isArray(v) && v.length) lines.push(`    ${(field + ":").padEnd(10)}${v.join(", ")}`);
}
const toRead = (r.selected || []).slice(0, 6);
if (toRead.length) lines.push(`    read      ${toRead.join(", ")}`);
lines.push("");
console.error(lines.join("\n"));
process.exit(0);
