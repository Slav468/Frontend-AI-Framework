#!/usr/bin/env node
// apply-tiers — write the `tier` (and, when listed, `pack`) metadata from
// scripts/tiers.json into the frontmatter of every skill it names.
//
// The edit is surgical: only the `tier:` / `pack:` lines are touched, every
// other line of the block keeps its position, order, quoting and formatting.
// That is deliberate. The previous parse-and-rewrite implementation handed the
// whole block to a stringifier, so the day its key regex stopped matching it
// replaced the frontmatter of 222 skills with a single `tier:` line — name,
// description, tags, category, allowed-tools, composes, requires and
// anti-patterns all gone, and nothing in the gate set noticed. A script that
// can only add or change one key cannot do that again.
//
// Usage:
//   node scripts/apply-tiers.js            apply to the skills tiers.json lists
//   node scripts/apply-tiers.js --dry-run  report what would change
//
// Exit codes: 0 = done, 1 = a listed skill is missing or has no frontmatter.

const fs = require('fs');
const path = require('path');

const SKILLS_ROOT = path.join(__dirname, '..', 'skills');
const TIERS_FILE = path.join(__dirname, 'tiers.json');

// Locate the frontmatter block: line 0 must be `---` and the block closes on
// the next `---` line. Returns the raw line array plus the index of the
// closing marker, or null when the file carries no block.
function readFrontmatter(content) {
    const lines = content.split('\n');
    if (lines[0].trim() !== '---') return null;
    for (let i = 1; i < lines.length; i++) {
        if (lines[i].trim() === '---') return { lines: lines, endIndex: i };
    }
    return null;
}

// Index of the top-level `key:` line inside the block, or -1. The pattern is
// anchored at column 0 on purpose: indented lines belong to the value of the
// key above them (folded descriptions, tag lists) and must never be mistaken
// for a key of their own.
function keyLineIndex(fmLines, key) {
    const re = new RegExp('^' + key + ':\\s*(.*)$');
    for (let i = 0; i < fmLines.length; i++) {
        if (re.test(fmLines[i])) return i;
    }
    return -1;
}

function keyValue(line, key) {
    const m = line.match(new RegExp('^' + key + ':\\s*(.*)$'));
    if (!m) return '';
    return m[1].trim().replace(/^['"]|['"]$/g, '');
}

// Rewrite the value while keeping the quoting the file already uses, so a
// skill written as `tier: "core"` stays that way.
function withValue(line, key, value) {
    const quoted = /:\s*['"]/.test(line);
    return key + ': ' + (quoted ? '"' + value + '"' : value);
}

// Pure edit: takes the file text, returns the same text with only the `tier:`
// and `pack:` lines touched. Kept separate from the file IO so the test suite
// can assert the "everything else survives" property directly.
function planContent(content, tier, pack) {
    const fm = readFrontmatter(content);
    if (!fm) return { error: 'no frontmatter block' };

    const fmLines = fm.lines.slice(1, fm.endIndex);
    const changes = [];

    const tierIdx = keyLineIndex(fmLines, 'tier');
    if (tierIdx === -1) {
        fmLines.push('tier: ' + tier);
        changes.push('tier=' + tier);
    } else if (keyValue(fmLines[tierIdx], 'tier') !== tier) {
        fmLines[tierIdx] = withValue(fmLines[tierIdx], 'tier', tier);
        changes.push('tier=' + tier);
    }

    const packIdx = keyLineIndex(fmLines, 'pack');
    if (pack) {
        if (packIdx === -1) {
            fmLines.push('pack: ' + pack);
            changes.push('pack=' + pack);
        } else if (keyValue(fmLines[packIdx], 'pack') !== pack) {
            fmLines[packIdx] = withValue(fmLines[packIdx], 'pack', pack);
            changes.push('pack=' + pack);
        }
    } else if (packIdx !== -1) {
        fmLines.splice(packIdx, 1);
        changes.push('pack removed');
    }

    if (changes.length === 0) return { changes: changes };
    const next = [fm.lines[0]].concat(fmLines, fm.lines.slice(fm.endIndex));
    return { changes: changes, content: next.join('\n') };
}

function planFile(ref, tier, pack) {
    const skillPath = path.join(SKILLS_ROOT, ref + '.md');
    if (!fs.existsSync(skillPath)) return { ref: ref, error: 'missing file' };
    const result = planContent(fs.readFileSync(skillPath, 'utf8'), tier, pack);
    if (result.error) return { ref: ref, error: result.error };
    const changed = result.changes.length > 0;
    return {
        ref: ref,
        changes: result.changes,
        content: result.content,
        path: changed ? skillPath : undefined,
    };
}

function loadTiers() {
    return JSON.parse(fs.readFileSync(TIERS_FILE, 'utf8'));
}

function main() {
    const dryRun = process.argv.includes('--dry-run');
    const tiers = loadTiers();
    const core = tiers.core || [];
    const extended = tiers.extended || [];
    const packOf = {};
    for (const [packName, refs] of Object.entries(tiers.pack || {})) {
        for (const ref of refs) packOf[ref] = packName;
    }

    console.log(
        'Loaded ' +
            core.length +
            ' core, ' +
            extended.length +
            ' extended, ' +
            Object.keys(tiers.pack || {}).length +
            ' packs',
    );
    console.log(dryRun ? '\n--- DRY RUN ---' : '\n--- APPLYING ---');

    const errors = [];
    let updated = 0;
    for (const ref of core.concat(extended)) {
        const tier = core.includes(ref) ? 'core' : 'extended';
        const result = planFile(ref, tier, packOf[ref]);
        if (result.error) {
            errors.push(result.ref + ': ' + result.error);
            continue;
        }
        if (result.changes.length === 0) continue;
        if (!dryRun) fs.writeFileSync(result.path, result.content);
        console.log((dryRun ? '[DRY] ' : '') + result.ref + ': ' + result.changes.join(', '));
        updated++;
    }

    for (const e of errors) console.error('skip ' + e);
    console.log('\n' + (dryRun ? 'DRY RUN' : 'DONE') + ': ' + updated + ' updated');
    if (errors.length > 0) process.exit(1);
}

if (require.main === module) main();

module.exports = {
    readFrontmatter: readFrontmatter,
    keyLineIndex: keyLineIndex,
    keyValue: keyValue,
    withValue: withValue,
    planContent: planContent,
    planFile: planFile,
    main: main,
};
