// adr.js — generate a new Architectural Decision Record from the template.
//
// Usage: node scripts/adr.js "ADR title here"
//
// Creates docs/adr/NNN-<kebab-title>.md from docs/adr/template.md,
// using the next available zero-padded number.
// Exits 0 on success, 1 if no title or template missing.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ADR_DIR = path.join(ROOT, 'docs', 'adr');
const TEMPLATE = path.join(ADR_DIR, 'template.md');

function main() {
    const title = process.argv.slice(2).join(' ').trim();
    if (!title) {
        console.error('usage: node scripts/adr.js "ADR title here"');
        process.exit(1);
    }

    const tmpl = fs.readFileSync(TEMPLATE, 'utf8');
    const kebab = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    if (!kebab) {
        console.error('error: title does not produce a valid kebab-case slug');
        process.exit(1);
    }

    const existing = fs.existsSync(ADR_DIR)
        ? fs.readdirSync(ADR_DIR).filter((f) => /^(\d{3})-.+\.md$/i.test(f))
        : [];
    const nextNum = existing.length
        ? Math.max(...existing.map((f) => Number(f.slice(0, 3)))) + 1
        : 1;
    const numStr = String(nextNum).padStart(3, '0');
    const filename = `${numStr}-${kebab}.md`;
    const dest = path.join(ADR_DIR, filename);

    if (fs.existsSync(dest)) {
        console.error(`error: ${filename} already exists`);
        process.exit(1);
    }

    const front = tmpl.replace(/# `TITLE`/, `# ADR-${numStr}: ${title}\n`);
    fs.writeFileSync(dest, front);
    console.log(`created ${dest}`);
    console.log(`next step: edit ${dest}, then add a row to docs/adr/README.md`);
}

main();
