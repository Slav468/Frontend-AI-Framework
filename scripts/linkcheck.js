// linkcheck — verify internal markdown links and inline-code .md references.
//
// refscheck verifies triggers/*.yaml includes; this closes the gap for the
// markdown body itself: a typo'd `[x](skills/foo.md)` or a backticked
// `skills/typo.md` that no longer exists anywhere in the docs.
//
// Checks against the filesystem:
//   1. markdown links `[text](target)` — resolved relative to the file's
//      directory, then against the repo root;
//   2. fragment links `#anchor` / `file.md#anchor` — the anchor must resolve
//      to a heading slug (GitHub style) or an explicit `<a id=...>/<a
//      name=...>` in the target file (per docs/markdown-basics.md);
//   3. inline-code tokens that look like a root-relative layer path ending
//      in `.md` ( `` `skills/react/create-custom-hook.md` `` ).
//
// Code is excluded from all scans: fenced blocks (examples) and inline
// spans (illustrative placeholders like `[text](url)`) are stripped.
//
// External links (http/https/mailto) and generated files are skipped.
// Legacy docs/foundation/ is skipped (kept as archive).
//
// Usage: node scripts/linkcheck.js
// Exit 0 = clean, 1 = broken links found.

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

const SCAN_DIRS = [
    '.github',
    'adapters',
    'checklists',
    'commands',
    'context',
    'docs',
    'examples',
    'policies',
    'personas',
    'playbooks',
    'prompts',
    'rules',
    'skills',
    'snippets',
    'standards',
    'templates',
    'workflows',
];
// Root documents, derived from git rather than listed. See the note in
// mdcheck.js: a hardcoded list is how CONTRIBUTING, CODE_OF_CONDUCT, USAGE and
// the audit reports ended up unchecked — none of them are inside SCAN_DIRS.
// The same fallback applies: this gate must work outside a git repository.
let ROOT_FILES = [];
try {
    ROOT_FILES = execFileSync('git', ['ls-files', '-z', '--', '*.md'], {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 8 << 20,
    })
        .split('\0')
        .filter((f) => f && !f.includes('/'));
} catch {
    ROOT_FILES = ['README.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md'];
}
const SKIP_SUBTREE = path.join('docs', 'foundation');

const EXTERNAL = /^[a-zA-Z][a-zA-Z0-9+.-]*:|^\/\//;

// Blank out fenced code blocks, line by line, keeping the line count intact so a
// later problem is still reported against the line the author actually wrote.
//
// This used to be a regex that matched ``` only, and it was wrong twice over.
// It ignored ~~~, so the contents of a tilde fence were scanned as prose — a
// link written as an example inside one was reported as broken. And it replaced
// the whole block with a single space, collapsing the newlines, which left the
// line-oriented reader in collectAnchors free-ranging over a mangled string.
//
// Tracked per CommonMark, the same way scripts/mdcheck.js tracks it: the closing
// fence carries the same character as the opener and is at least as long, so ```
// cannot close ```` and a backtick fence is never closed by a tilde one. The
// old code compared neither, which misread every fence after the first.
function stripFences(raw) {
    const lines = raw.split(/\r?\n/);
    let fenceChar = '';
    let fenceLen = 0;
    for (let i = 0; i < lines.length; i++) {
        const fm = lines[i].trim().match(/^(`{3,}|~{3,})(.*)$/);
        if (fm) {
            const ch = fm[1][0];
            const len = fm[1].length;
            const info = fm[2].trim();
            if (!fenceChar) {
                fenceChar = ch;
                fenceLen = len;
            } else if (ch === fenceChar && len >= fenceLen && info === '') {
                fenceChar = '';
                fenceLen = 0;
            }
        }
        // The marker is part of the fenced region, both the opening and the closing
        // one. Leaving a closing ``` in the text changes how many backticks are left
        // over, which re-pairs stripInline below and uncovers the code spans it was
        // meant to hide — a real regression, found by CHANGELOG.md's `[](...)`.
        if (fenceChar || fm) lines[i] = '';
    }
    return lines.join('\n');
}
// Inline code spans, blanked per line.
//
// Pairs backticks on the whole document at once and an odd count anywhere —
// one stray backtick in a table cell like `` ` `` — shifts every later pair, and
// prose that was never in code comes back as if it were a link. Confining the
// pairing to a line keeps that damage local, and it is where a span is anyway.
function stripInline(raw) {
    return raw
        .split(/\r?\n/)
        .map((line) => line.replace(/`[^`]*`/g, ' '))
        .join('\n');
}

// GitHub-style heading slug: lowercase, punctuation stripped (except - and _),
// each space becomes a dash. Duplicates get -1, -2 … suffixes at lookup time.
function headingSlug(text) {
    return text
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, '')
        .replace(/ /g, '-');
}

// Collect the set of anchors a file exposes: heading slugs (duplicates get
// -N suffixes, as GitHub renders them) plus explicit <a id>/<a name>.
function collectAnchors(file) {
    const anchors = new Set();
    if (!fs.existsSync(file)) return anchors;
    const raw = fs.readFileSync(file, 'utf8');
    const text = stripFences(raw);
    const counts = {};
    // No fence toggle here: stripFences already blanked every fenced region. A
    // second tracker is not free — when the two disagreed, headings inside a
    // ``` block were collected as if they were real, and the anchors they
    // produced never matched anything a reader could actually link to.
    for (const line of text.split(/\r?\n/)) {
        const t = line.trim();
        const h = t.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
        if (h) {
            const slug = headingSlug(h[1]);
            if (slug) {
                const n = counts[slug] || 0;
                counts[slug] = n + 1;
                anchors.add(n === 0 ? slug : `${slug}-${n}`);
            }
        }
        for (const m of line.matchAll(/\b(?:id|name)\s*=\s*["']([^"']+)["']/g)) {
            anchors.add(m[1]);
        }
    }
    return anchors;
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
                    if (e.name === 'node_modules' || e.name === '.git') continue;
                    if (p.endsWith(SKIP_SUBTREE)) continue;
                    walk(p);
                } else if (e.name.endsWith('.md')) files.push(p);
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
    if (!t) return;
    const hash = t.indexOf('#');
    let fragment = null;
    if (hash >= 0) {
        fragment = t.slice(hash + 1);
        t = t.slice(0, hash);
    }
    if (!t && !fragment) return; // empty
    if (t && EXTERNAL.test(t)) return; // external
    if (t && /^(data|javascript|vbscript|tel|mailto):/i.test(t)) return;

    // Resolve the base file: same-directory, then repo root, then anchor-only.
    let baseFile = null;
    if (t) {
        const candidates = [path.resolve(path.dirname(file), t), path.resolve(root, t)];
        baseFile = candidates.find((c) => fs.existsSync(c)) || null;
        if (!baseFile) {
            problems.push(`${file}: broken link target "${target.trim()}"`);
            return;
        }
    } else {
        baseFile = file; // fragment-only link resolves within the same file
    }

    // Anchor validation (GitHub heading slugs + explicit id/name).
    if (fragment) {
        const anchors = collectAnchors(baseFile);
        if (anchors.size === 0 || !anchors.has(fragment)) {
            const rel = t ? target.trim() : `#${fragment}`;
            problems.push(`${file}: unresolved anchor "${fragment}" in "${rel}"`);
        }
    }
}

const files = collect();
const problems = [];

for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8');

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
        const layer = ref.split('/')[0];
        if (!SCAN_DIRS.includes(layer) && layer !== 'triggers') continue;
        if (layer === 'docs' && ref.startsWith('docs/foundation')) continue;
        if (!fs.existsSync(path.join(root, ref))) {
            problems.push(`${file}: missing inline ref "${ref}"`);
        }
    }
}

console.log('linkcheck:', files.length, 'md files scanned');
if (problems.length === 0) {
    console.log('OK: no broken internal links.');
} else {
    console.log(`PROBLEMS (${problems.length}):`);
    problems.slice(0, 80).forEach((x) => console.log(' - ' + x));
    const extra = problems.length - 80;
    if (extra > 0) console.log(`   … and ${extra} more.`);
}
process.exit(problems.length ? 1 : 0);
