// simcheck — content-honesty validator.
//
// Catches what structural validators (mdcheck/fmcheck/refscheck) cannot:
//   a) stub files — thin placeholders with no real content;
//   b) lazy frontmatter — descriptions like "Skill reference for: **X**";
//   c) redistributed boilerplate — duplicate bodies (e.g. the old generic
//      8-step skill workflow that now lives once in skills/CONTRACT.md);
//   d) near-duplicate files with identical normalized content.
//
// Usage: node scripts/simcheck.js [dirs...]      (default: authored content layers)
// Exit 0 = clean, 1 = problems found.

const fs = require('fs');
const path = require('path');

// Prose layers where a file must carry real content. Scaffold layers
// (snippets/, templates/) and short-form layers (policies/, context/,
// docs/) are intentionally excluded: stubs there are a non-goal, not a bug.
const DEFAULT_DIRS = [
    'skills',
    'standards',
    'playbooks',
    'rules',
    'workflows',
    'commands',
    'checklists',
    'personas',
];
const BOILERPLATE_SENTINEL = '1. Inspect the relevant existing implementation';
const LAZY_DESC = /description:\s*Skill reference for:|Skill reference for:/;
// Content (non-fence, non-heading, non-blank) lines below this = stub.
const STUB_THRESHOLD = 4;
// Files allowed to be intentionally tiny.
const ALLOWLIST = ['standards/README.md'];

function walk(dir, arr, root) {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, arr, root);
        else if (e.name.endsWith('.md')) {
            const rel = path.relative(root, p).replace(/\\/g, '/');
            if (e.name !== 'README.md' || ALLOWLIST.includes(rel)) arr.push({ p, rel });
        }
    }
}

function normalizeBody(raw) {
    // Strip frontmatter, fences, headings, punctuation, whitespace — keep words.
    let body = raw.replace(/^---\n[\s\S]*?\n---\n/, '');
    body = body.replace(/```[\s\S]*?```/g, ' ');
    body = body.replace(/^#{1,6}.*$/gm, ' ');
    body = body
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .toLowerCase()
        .trim();
    return body;
}

function contentLineCount(raw) {
    const lines = raw.replace(/^---\n[\s\S]*?\n---\n/, '').split(/\r?\n/);
    let inFence = false;
    let count = 0;
    for (const line of lines) {
        const t = line.trim();
        if (/^(`{3,}|~{3,})/.test(t)) {
            inFence = !inFence;
            continue;
        }
        if (inFence) continue;
        if (!t || /^#{1,6}\s/.test(t) || /^\|/.test(t)) continue;
        count++;
    }
    return count;
}

// Parse CLI arguments: --dir/-d <dir> scans the specified directory
// Usage: node scripts/simcheck.js [--dir <dir> | -d <dir>]
// If --dir/-d is provided, only that directory is scanned.
// If omitted, scans the framework's default directories.
const dirArgument = process.argv.find((arg) => arg === '--dir' || arg === '-d');
let dirs;
let root;

if (dirArgument && process.argv[process.argv.indexOf(dirArgument) + 1]) {
    // --dir/-d was provided - scan only the specified directory
    const dirValue = process.argv[process.argv.indexOf(dirArgument) + 1];
    root = path.resolve(dirValue);
    // Scan the root directory directly
    dirs = ['']; // Empty string marker: scan root directory directly
} else {
    // No --dir/-d provided, use DEFAULT_DIRS from framework root
    dirs = DEFAULT_DIRS;
    root = path.resolve(__dirname, '..');
}
const problems = [];
const bodies = new Map();
let filesTotal = 0;

for (const d of dirs) {
    const files = [];
    const scanDir = d === '' ? root : path.join(root, d);
    walk(scanDir, files, path.join(root, d));
    for (const { p, rel } of files) {
        filesTotal++;
        const raw = fs.readFileSync(p, 'utf8');

        if (/(skills|workflows)\/CONTRACT\.md$/.test(rel)) continue; // the shared contract itself

        // (b) lazy frontmatter
        if (LAZY_DESC.test(raw)) {
            problems.push(`${d}/${rel}: lazy frontmatter ("Skill reference for")`);
        }

        // (a) stub detection
        const content = contentLineCount(raw);
        if (content < STUB_THRESHOLD) {
            problems.push(`${d}/${rel}: stub (only ${content} content lines)`);
        }

        // (c) redistributed boilerplate (generic workflow that lives in CONTRACT)
        if (raw.includes(BOILERPLATE_SENTINEL)) {
            problems.push(
                `${d}/${rel}: boilerplate (generic 8-step workflow — use skills/CONTRACT.md)`,
            );
        }

        // (d) near-duplicate detection
        const sig = normalizeBody(raw);
        if (sig.length > 40) {
            if (!bodies.has(sig)) bodies.set(sig, []);
            bodies.get(sig).push(`${d}/${rel}`);
        }
    }
}

for (const [sig, files] of bodies) {
    if (files.length > 1) {
        const dupNames = files.map((f) => f.replace(/^(skills|standards|playbooks)\//, ''));
        if (dupNames.some((n) => ALLOWLIST.includes(n))) continue;
        problems.push(`duplicate content (${files.length}): ${dupNames.join(', ')}`);
    }
}

console.log('simcheck scanned:', filesTotal, 'md files in', dirs.join(', '));
if (problems.length === 0) {
    console.log('OK: no stubs, lazy frontmatter, boilerplate or duplicates.');
} else {
    console.log('PROBLEMS (' + problems.length + '):');
    problems.slice(0, 80).forEach((x) => console.log(' - ' + x));
    const extra = problems.length - 80;
    if (extra > 0) console.log(`   … and ${extra} more.`);
}
process.exit(problems.length ? 1 : 0);
