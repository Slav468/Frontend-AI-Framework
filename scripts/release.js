// release.js — turn "unreleased" CHANGELOG sections into a real release.
//
// Usage:
//   node scripts/release.js [--dry-run]
//   node scripts/release.js --changelog <section> [--dry-run]
//
// --changelog: parse git commits since the last release tag and prepend
//   conventional-commit entries to the specified section of the topmost
//   unreleased heading (Added | Changed | Fixed | Removed | Breaking).
//   Falls back to raw commit messages when conventional format is absent.
//
// What it does (no flags):
//   1. parses `## X.Y.Z (unreleased)` headings in CHANGELOG.md (they must
//      lead the file, newest first, strictly descending, no duplicates);
//   2. stamps every unreleased section with today's date (batch release);
//   3. bumps package.json to the topmost section's version;
//   4. syncs MANIFEST.json and updates "vX.Y.Z" mentions in README.md,
//      USAGE.md and USAGE.en.md so docs can't drift behind the release;
//   5. commits all touched files and tags `vX.Y.Z` (skipped outside a git repo).

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const HEADING = /^## (\d+\.\d+\.\d+)\s*(\(unreleased\))?.*$/;

function cmp(a, b) {
    const [a1, a2, a3] = a.split('.').map(Number);
    const [b1, b2, b3] = b.split('.').map(Number);
    return a1 - b1 || a2 - b2 || a3 - b3;
}

function fail(msg) {
    console.log(`release: ${msg}`);
    process.exit(1);
}

function git(args, opts = {}) {
    return spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', ...opts });
}

function getLastTag(cwd) {
    const r = git(['describe', '--tags', '--abbrev=0', '--match=v*'], { cwd });
    if (r.status !== 0) return null;
    const tag = r.stdout.trim();
    return tag.startsWith('v') ? tag.slice(1) : tag;
}

function parseCommits(cwd, tag) {
    // NOTE: --since expects a DATE, not a tag name. Passing the raw tag
    // (e.g. "1.0.0") makes git's approxidate guess an arbitrary timestamp —
    // sometimes in the future — silently yielding zero commits. Resolve the
    // tag to its committer date instead so the range is deterministic.
    let since = '';
    if (tag) {
        const d = git(['log', '-1', '--format=%cI', `v${tag}`], { cwd });
        if (d.status === 0) since = d.stdout.trim();
    }
    const args = [
        'log',
        '--pretty=format:%H|%s|%b||',
        since ? `--since=${since}` : '',
        '--no-merges',
    ].filter(Boolean);

    const r = git(args, { cwd });
    if (r.status !== 0) return [];

    return (
        r.stdout
            .split('||\n')
            .filter(Boolean)
            .map((entry) => {
                const firstBar = entry.indexOf('|');
                const secondBar = entry.indexOf('|', firstBar + 1);
                if (firstBar === -1 || secondBar === -1) return null;

                const hash = entry.slice(0, firstBar);
                const subject = entry.slice(firstBar + 1, secondBar).trim();
                const body = entry.slice(secondBar + 1).trim();

                const conventionalMatch = subject.match(/^(\w+)(\([^)]+\))?[!]?:\s*(.+)/);
                if (!conventionalMatch) {
                    return { type: null, scope: null, breaking: false, subject, hash, body };
                }

                const [, type, scopePart = '', subjectRest] = conventionalMatch;
                const scope = scopePart ? scopePart.replace(/[()]/g, '') : null;
                const breaking = subject.includes('!') || body.includes('BREAKING CHANGE:');

                return { type, scope, breaking, subject: subjectRest, hash, body };
            })
            // A record split by a "||\n" inside a commit message leaves fragments with
            // no separator to parse, and those map to null. Left in the array they reach
            // categorizeCommit and take the whole run down with a TypeError — on a
            // message that merely documents the shell operator.
            .filter(Boolean)
    );
}

function categorizeCommit(commit) {
    if (commit.breaking) return 'Breaking';
    switch (commit.type) {
        case 'feat':
            return 'Added';
        case 'fix':
            return 'Fixed';
        case 'refactor':
        case 'perf':
        case 'ci':
        case 'build':
            return 'Changed';
        case 'docs':
            return 'Changed';
        case 'chore':
            return 'Changed';
        case 'test':
            return null;
        case 'revert':
            return 'Changed';
        default:
            return commit.type ? 'Changed' : null;
    }
}

function formatCommit(commit) {
    const scope = commit.scope ? `**${commit.scope}**: ` : '';
    const short = commit.hash ? ` (${commit.hash.slice(0, 7)})` : '';
    return `- ${scope}${commit.subject}${short}`;
}

function addChangelogEntries(cwd, targetSection) {
    const validSections = ['Added', 'Changed', 'Fixed', 'Removed', 'Breaking'];
    if (!validSections.includes(targetSection)) {
        fail(`Unknown section "${targetSection}". Use: ${validSections.join(' | ')}`);
    }

    if (git(['rev-parse', '--git-dir'], { cwd }).status !== 0) {
        fail('not a git repository — cannot generate changelog.');
    }

    const clPath = path.join(cwd, 'CHANGELOG.md');
    const lines = fs.readFileSync(clPath, 'utf8').split('\n');

    // Find the topmost unreleased heading
    let headingIdx = -1;
    for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(HEADING);
        if (m && m[2]) {
            headingIdx = i;
            break;
        }
    }
    if (headingIdx === -1) {
        fail('no unreleased section found — run without --changelog first.');
    }

    const version = lines[headingIdx].match(HEADING)[1];
    const headingEnd = findHeadingEnd(lines, headingIdx);

    // Find or create the target section within this heading's block
    let sectionIdx = -1;
    for (let i = headingIdx + 1; i < headingEnd; i++) {
        const m = lines[i].match(/^### (\w+)/);
        if (m && m[1] === targetSection) {
            sectionIdx = i;
            break;
        }
    }

    // Collect commits from the cwd git repo
    const lastTag = getLastTag(cwd);
    const commits = parseCommits(cwd, lastTag);
    const entries = commits.filter((c) => categorizeCommit(c) === targetSection).map(formatCommit);

    if (entries.length === 0) {
        console.log(
            `release: no commits found for section "${targetSection}"${lastTag ? ` since ${lastTag}` : ''}.`,
        );
        return;
    }

    const newLines = [...entries];

    if (sectionIdx === -1) {
        const insertAt = headingEnd;
        newLines.unshift(`### ${targetSection}`, '');
        lines.splice(insertAt, 0, ...newLines);
    } else {
        let insertAt = sectionIdx + 1;
        while (insertAt < headingEnd) {
            if (lines[insertAt].match(/^### /)) break;
            insertAt++;
        }
        lines.splice(insertAt, 0, ...newLines);
    }

    fs.writeFileSync(clPath, lines.join('\n'));
    console.log(
        `release: added ${entries.length} entry(ies) to "${targetSection}" in v${version}.`,
    );
}

function findHeadingEnd(lines, startIdx) {
    for (let i = startIdx + 1; i < lines.length; i++) {
        if (lines[i].match(/^## /)) return i;
    }
    return lines.length;
}

function main() {
    const dryRun = process.argv.includes('--dry-run');
    const changelogIdx = process.argv.indexOf('--changelog');
    const changelogSection = changelogIdx !== -1 ? process.argv[changelogIdx + 1] : null;

    if (changelogSection) {
        if (dryRun) {
            console.log('dry run: --changelog would add entries to the unreleased section.');
            return;
        }
        return addChangelogEntries(ROOT, changelogSection);
    }

    const today = new Date().toISOString().slice(0, 10);

    const pkgPath = path.join(ROOT, 'package.json');
    const clPath = path.join(ROOT, 'CHANGELOG.md');
    const manifestPath = path.join(ROOT, 'MANIFEST.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    const prevVersion = pkg.version;
    const lines = fs.readFileSync(clPath, 'utf8').split('\n');

    const headings = [];
    for (const [i, line] of lines.entries()) {
        const m = line.match(HEADING);
        if (m) headings.push({ version: m[1], raw: line, unreleased: Boolean(m[2]) });
    }
    const unreleased = [];
    for (const h of headings) {
        if (!h.unreleased) break;
        unreleased.push(h);
    }
    if (unreleased.length === 0) {
        fail('no "## X.Y.Z (unreleased)" sections found — nothing to release.');
    }

    for (let i = 0; i < unreleased.length; i++) {
        if (i > 0) {
            if (unreleased[i].version === unreleased[i - 1].version)
                fail(`duplicate unreleased version ${unreleased[i].version}.`);
            if (cmp(unreleased[i].version, unreleased[i - 1].version) >= 0)
                fail(
                    `unreleased versions must descend; got ${unreleased[i - 1].version} then ${unreleased[i].version}.`,
                );
        }
    }
    const target = unreleased[0].version;
    if (cmp(target, pkg.version) <= 0) {
        fail(`topmost unreleased version ${target} is not ahead of package.json (${pkg.version}).`);
    }

    const stamped = unreleased.map((s) => ({
        from: s.raw,
        to: s.raw.replace('(unreleased)', `(${today})`),
    }));
    console.log(
        `releasing ${target} (package.json: ${pkg.version} -> ${target}), stamping ${stamped.length} section(s) with ${today}:`,
    );
    stamped.forEach((s) => console.log(`  ${s.to.trim()}`));

    if (dryRun) {
        console.log('dry run: no files written, no commit, no tag.');
        return;
    }

    let next = lines;
    for (const s of stamped) {
        next = next.map((l) => (l === s.from ? s.to : l));
    }
    fs.writeFileSync(clPath, next.join('\n'));
    pkg.version = target;
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

    // Keep MANIFEST.json version in sync with package.json so the two can't drift.
    // Guarded: not all copies/fixtures ship a manifest.
    if (fs.existsSync(manifestPath)) {
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        if (manifest.version !== target) {
            manifest.version = target;
            fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
        }
    }

    // Keep "vX.Y.Z" mentions in docs in sync so they can't drift behind a release.
    // Guarded per file: fixtures and partial checkouts may not ship them.
    const bumpedDocs = [];
    for (const doc of ['README.md', 'USAGE.md', 'USAGE.en.md']) {
        const docPath = path.join(ROOT, doc);
        if (!fs.existsSync(docPath)) continue;
        const text = fs.readFileSync(docPath, 'utf8');
        if (text.includes(`v${prevVersion}`)) {
            fs.writeFileSync(docPath, text.split(`v${prevVersion}`).join(`v${target}`));
            bumpedDocs.push(doc);
        }
    }
    console.log(
        'CHANGELOG.md stamped, package.json and MANIFEST.json bumped' +
            (bumpedDocs.length ? `, version mentions updated in: ${bumpedDocs.join(', ')}.` : '.'),
    );

    if (git(['rev-parse', '--git-dir']).status !== 0) {
        console.log('not a git repository — skipping commit and tag.');
        return;
    }
    const gitAddFiles = ['CHANGELOG.md', 'package.json'];
    if (fs.existsSync(manifestPath)) gitAddFiles.push('MANIFEST.json');
    gitAddFiles.push(...bumpedDocs);
    git(['add', ...gitAddFiles]);
    const commit = git(['commit', '-m', `release v${target}`]);
    if (commit.status !== 0) {
        console.log(
            `git commit failed (nothing to commit?): ${commit.stderr.trim().split('\n')[0]}`,
        );
        return;
    }
    const tag = git(['tag', `v${target}`]);
    console.log(
        tag.status === 0
            ? `committed and tagged v${target}.`
            : `committed; tag failed: ${tag.stderr.trim().split('\n')[0]}`,
    );
}

main();
