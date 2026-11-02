/**
 * wrap-md-lines.js — wrap markdown lines exceeding MD013 limit (170 chars)
 *
 * Tracks fenced code blocks + YAML front-matter, skips table rows
 * (tables: false in .markdownlint.json), and wraps prose / code-block
 * text at word boundaries, preserving list-item indentation.
 */
const fs = require('fs');
const path = require('path');

const MAX_LEN = 170;
const root = path.resolve(__dirname, '..');

// — read the list of files that still have MD013 / MD056 errors —
const errFile = path.join(root, '.md-remaining.txt');
const errorFiles = [];
if (fs.existsSync(errFile)) {
    for (const line of fs.readFileSync(errFile, 'utf8').split('\n')) {
        const m = line.match(/^([^:]+\.md):\d+/);
        if (m && !errorFiles.includes(m[1])) errorFiles.push(m[1]);
    }
}

let filesChanged = 0;
let totalLinesAdded = 0;

for (const file of errorFiles) {
    const filePath = path.join(root, file);
    if (!fs.existsSync(filePath)) continue;

    const src = fs.readFileSync(filePath, 'utf8');
    const lines = src.split('\n');
    const out = [];
    let inFence = false;
    let fenceChar = null;
    let inFrontMatter = false;
    let fileChanged = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // — front matter (--- at start of file → second ---) —
        if (i === 0 && line.trim() === '---') {
            inFrontMatter = true;
            out.push(line);
            continue;
        }
        if (inFrontMatter && line.trim() === '---') {
            inFrontMatter = false;
            out.push(line);
            continue;
        }

        // — fence open / close —
        if (!inFence) {
            const fm = line.match(/^(\s*)(`{3,}|~{3,})/);
            if (fm) {
                inFence = true;
                fenceChar = fm[2][0];
            }
        } else {
            const fm = line.match(/^(\s*)(`{3,}|~{3,})/);
            if (fm && fm[2][0] === fenceChar) {
                inFence = false;
                fenceChar = null;
            }
        }

        // — wrap long lines (skip tables) —
        if (line.length > MAX_LEN && !line.trim().startsWith('|')) {
            const wrapped = wrapLine(line, MAX_LEN);
            out.push(...wrapped);
            if (wrapped.length > 1) {
                fileChanged = true;
                totalLinesAdded += wrapped.length - 1;
            }
        } else {
            out.push(line);
        }
    }

    if (fileChanged) {
        fs.writeFileSync(filePath, out.join('\n'));
        filesChanged++;
        console.log(`  ${file}: wrapped`);
    }
}

console.log(`\n${filesChanged} files changed, ${totalLinesAdded} continuation lines added.`);

/**
 * Wrap a single long line at word boundaries.
 * Preserves list-marker prefix, indentation, and code-block indent.
 */
function wrapLine(line, maxLen) {
    if (line.length <= maxLen) return [line];

    const baseIndent = line.match(/^(\s*)/)[1];
    const afterIndent = line.slice(baseIndent.length);

    // detect list marker (1.  -  *  +)
    const listMatch = afterIndent.match(/^(\d{1,9}[.)] |[-*+] )/);
    const listMarker = listMatch ? listMatch[1] : '';
    const contentStart = baseIndent.length + listMarker.length;
    const contIndent = ' '.repeat(contentStart);

    const content = line.slice(contentStart);
    const words = content.split(/\s+/).filter((w) => w.length > 0);
    if (words.length === 0) return [line];

    const result = [];
    let cur = line.slice(0, contentStart); // prefix: indent + list marker

    for (const word of words) {
        const candidate = cur.length > contentStart ? cur + ' ' + word : cur + word;

        if (candidate.length <= maxLen) {
            cur = candidate;
            continue;
        }

        // can't fit — push current line (if it has content beyond prefix)
        if (cur.length > contentStart) {
            result.push(cur);
        }

        // handle a word that is itself too long for one line
        if (word.length > maxLen - contentStart) {
            let rem = word;
            while (rem.length > maxLen - contentStart) {
                result.push(contIndent + rem.slice(0, maxLen - contentStart));
                rem = rem.slice(maxLen - contentStart);
            }
            cur = contIndent + rem;
        } else {
            cur = contIndent + word;
        }
    }

    result.push(cur);
    return result.length > 0 ? result : [line];
}
