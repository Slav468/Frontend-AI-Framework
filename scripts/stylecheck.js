// stylecheck — zero-dependency style gate for the validator scripts themselves
// (scripts/**/*.js, the test suite included).
//
// The repo deliberately carries two generations of script style — the older
// advisory scripts are written entirely with single quotes, the newer gates
// with double quotes. The gate therefore does NOT mandate one quote style; it
// freezes consistency: an editor that rewrites only SOME requires/imports
// (the exact churn this suite has seen) mixes the two and fails the check.
//
// Rules (per file):
//   1. no-tabs-in-indent      — leading whitespace is spaces only
//   2. no-trailing-whitespace — no spaces/tabs at the end of a line
//   3. lf-only                — LF line endings (.gitattributes pins eol=lf)
//   4. final-newline          — exactly one \n at EOF (empty files exempt)
//   5. no-bom                 — no U+FEFF prefix (Windows editors add one)
//   6. require-quote-consistency — the quotes around require()/import
//      specifiers do not mix ' and " inside one file. Sample code inside
//      string literals, comments, template literals and regex literals is
//      skipped, so fixtures embedded in scripts/test/run-tests.js can't
//      trip the rule.
//
// Usage:
//   node scripts/stylecheck.js        check; exit 0 clean / 1 problems
//   node scripts/stylecheck.js --fix  repair rules 2–5 in place, then re-check
//                                     (tabs and mixed quotes need a human)
//
// Exit codes: 0 = clean, 1 = problems found.

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const scriptsDir = path.join(root, 'scripts');
const fixMode = process.argv.includes('--fix');

const RULES = [
    'no-tabs-in-indent',
    'no-trailing-whitespace',
    'lf-only',
    'final-newline',
    'no-bom',
    'require-quote-consistency',
];

function walk(dir, arr) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
            if (e.name !== 'node_modules' && e.name !== '.git') walk(p, arr);
        } else if (e.name.endsWith('.js')) {
            arr.push(p);
        }
    }
}

// ------------------------------------------------- specifier quote scanner
// One pass over the file that skips comments, strings, template literals and
// regex literals, and records the quote character of every require()/import
// specifier written in code (not inside any of those spans).

// A `/` starts a regex literal after these — the same heuristic real
// tokenizers use (a division cannot follow an operator or opening bracket).
const REGEX_AFTER = new Set([
    '(',
    ',',
    '=',
    ':',
    '[',
    '!',
    '&',
    '|',
    '?',
    '{',
    '}',
    ';',
    '+',
    '-',
    '*',
    '%',
    '<',
    '>',
    '^',
    '~',
]);
const REGEX_KEYWORDS = new Set([
    'return',
    'typeof',
    'instanceof',
    'in',
    'of',
    'case',
    'do',
    'else',
    'new',
    'delete',
    'void',
    'throw',
    'yield',
    'await',
]);

function isRegexPosition(lastSig, word) {
    return REGEX_AFTER.has(lastSig) || (word !== '' && REGEX_KEYWORDS.has(word));
}

// Index just past the closing `/` (+flags) of a regex literal starting at i,
// or -1 when there is none on this line (then the `/` is a division).
function regexEnd(src, i) {
    let j = i + 1;
    let inClass = false;
    while (j < src.length) {
        const c = src[j];
        if (c === '\\') {
            j += 2;
            continue;
        }
        if (c === '\n') return -1;
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
            j += 1;
            while (j < src.length && /[a-z]/i.test(src[j])) j += 1;
            return j;
        }
        j += 1;
    }
    return -1;
}

// Does the code right before position i end with `require(` / `import(` /
// the `from` keyword of an import statement? The lookbehind keeps property
// access (Array.from) and longer identifiers out; `from` needs a space.
function isSpecifierQuote(src, i) {
    const back = src.slice(Math.max(0, i - 40), i);
    return /(?:(?<![\w$.])require\(\s*|(?<![\w$.])import\(\s*|(?<![\w$.])from\s+)$/.test(back);
}

function scanSpecifierQuotes(src) {
    const sq = [];
    const dq = [];
    const stack = []; // open `${` expressions, each with a brace-depth counter
    let mode = 'code'; // code | line | block | sq | dq | tpl
    let lastSig = '';
    let word = '';
    let line = 1;
    let i = 0;
    while (i < src.length) {
        const c = src[i];
        const n = src[i + 1];
        if (mode === 'line') {
            if (c === '\n') {
                mode = 'code';
                line += 1;
            }
            i += 1;
            continue;
        }
        if (mode === 'block') {
            if (c === '*' && n === '/') {
                mode = 'code';
                i += 2;
                continue;
            }
            if (c === '\n') line += 1;
            i += 1;
            continue;
        }
        if (mode === 'sq' || mode === 'dq') {
            const quote = mode === 'sq' ? "'" : '"';
            if (c === '\\') {
                if (n === '\n') line += 1;
                i += 2;
                continue;
            }
            if (c === '\n') line += 1; // unterminated string — keep lines truthful
            if (c === quote) mode = 'code';
            i += 1;
            continue;
        }
        if (mode === 'tpl') {
            if (c === '\\') {
                if (n === '\n') line += 1;
                i += 2;
                continue;
            }
            if (c === '\n') line += 1;
            if (c === '`') mode = 'code';
            else if (c === '$' && n === '{') {
                stack.push({ depth: 0 });
                mode = 'code';
                i += 2;
                continue;
            }
            i += 1;
            continue;
        }
        // mode === "code"
        if (c === '/' && n === '/') {
            mode = 'line';
            i += 2;
            continue;
        }
        if (c === '/' && n === '*') {
            mode = 'block';
            i += 2;
            continue;
        }
        if (c === '/' && isRegexPosition(lastSig, word)) {
            const end = regexEnd(src, i);
            if (end !== -1) {
                i = end;
                lastSig = '/';
                word = '';
                continue;
            }
        }
        if (c === "'" || c === '"') {
            if (isSpecifierQuote(src, i)) (c === "'" ? sq : dq).push(line);
            mode = c === "'" ? 'sq' : 'dq';
            lastSig = c;
            word = '';
            i += 1;
            continue;
        }
        if (c === '`') {
            mode = 'tpl';
            lastSig = c;
            word = '';
            i += 1;
            continue;
        }
        if (c === '{') {
            if (stack.length > 0) stack[stack.length - 1].depth += 1;
            lastSig = c;
            word = '';
            i += 1;
            continue;
        }
        if (c === '}') {
            if (stack.length > 0 && stack[stack.length - 1].depth === 0) {
                stack.pop();
                mode = 'tpl';
            } else if (stack.length > 0) {
                stack[stack.length - 1].depth -= 1;
            }
            lastSig = c;
            word = '';
            i += 1;
            continue;
        }
        if (c === '\n') {
            line += 1;
            i += 1;
            continue;
        }
        if (!/\s/.test(c)) {
            if (/[\w$]/.test(c)) word += c;
            else word = '';
            lastSig = c;
        }
        i += 1;
    }
    return { sq, dq };
}

// ------------------------------------------------------------- raw checks

function checkFile(rel, src, problems) {
    if (src.charCodeAt(0) === 0xfeff) {
        problems.push({ rel, line: 1, rule: 'no-bom', detail: 'U+FEFF BOM prefix' });
    }
    if (src.includes('\r')) {
        const firstCr = src.slice(0, src.indexOf('\r')).split('\n').length;
        problems.push({
            rel,
            line: firstCr,
            rule: 'lf-only',
            detail: 'CR byte — .gitattributes pins eol=lf',
        });
    }
    const lines = src.split('\n');
    lines.forEach((raw, idx) => {
        const text = raw.replace(/\r$/, '');
        if (/^[ \t]*\t/.test(text)) {
            problems.push({
                rel,
                line: idx + 1,
                rule: 'no-tabs-in-indent',
                detail: 'tab in leading whitespace',
            });
        }
        if (/[ \t]+$/.test(text)) {
            problems.push({
                rel,
                line: idx + 1,
                rule: 'no-trailing-whitespace',
                detail: 'trailing whitespace',
            });
        }
    });
    if (src.length > 0) {
        if (!src.endsWith('\n')) {
            problems.push({
                rel,
                line: lines.length,
                rule: 'final-newline',
                detail: 'missing final newline',
            });
        } else if (src.endsWith('\n\n')) {
            problems.push({
                rel,
                line: lines.length,
                rule: 'final-newline',
                detail: 'multiple trailing newlines',
            });
        }
    }
    const { sq, dq } = scanSpecifierQuotes(src);
    if (sq.length > 0 && dq.length > 0) {
        problems.push({
            rel,
            line: sq[0],
            rule: 'require-quote-consistency',
            detail: `mixed specifier quotes — ${sq.length}×' (first at line ${sq[0]}) vs ${dq.length}×" (first at line ${dq[0]})`,
        });
    }
}

// --fix repairs: BOM, CRLF, trailing whitespace, the final newline. Tabs and
// mixed quotes are deliberately left alone (both need a human decision).
function fixContent(src) {
    let s = src;
    if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
    if (s.includes('\r')) s = s.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    s = s
        .split('\n')
        .map((l) => l.replace(/[ \t]+$/, ''))
        .join('\n');
    if (s.length > 0) s = s.replace(/\n+$/, '') + '\n';
    return s;
}

// ------------------------------------------------------------------- main

const files = [];
walk(scriptsDir, files);
files.sort();

function checkAll() {
    const problems = [];
    for (const file of files) {
        const rel = path.relative(root, file).split(path.sep).join('/');
        checkFile(rel, fs.readFileSync(file, 'utf8'), problems);
    }
    problems.sort((a, b) =>
        a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : (a.line || 0) - (b.line || 0),
    );
    return problems;
}

if (fixMode) {
    let repaired = 0;
    for (const file of files) {
        const src = fs.readFileSync(file, 'utf8');
        const fixed = fixContent(src);
        if (fixed !== src) {
            fs.writeFileSync(file, fixed);
            repaired += 1;
        }
    }
    console.log(`stylecheck: --fix rewrote ${repaired} file(s)`);
}

const problems = checkAll();
console.log(`stylecheck: ${files.length} file(s), ${RULES.length} rule(s)`);
if (problems.length === 0) {
    console.log('stylecheck: OK');
    process.exit(0);
}
const fileCount = new Set(problems.map((p) => p.rel)).size;
console.log(`stylecheck: FAIL — ${problems.length} problem(s) in ${fileCount} file(s)`);
for (const p of problems) {
    const at = p.line ? `${p.rel}:${p.line}` : p.rel;
    console.log(`  ${at}  [${p.rule}]${p.detail ? ` — ${p.detail}` : ''}`);
}
console.log(
    'stylecheck: --fix repairs trailing whitespace, line endings, the final newline and the BOM; tabs and mixed quotes stay manual.',
);
process.exit(1);
