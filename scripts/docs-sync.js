// docs-sync.js — health check: documentation stays in sync with the code and configs.
//
// Usage: node scripts/docs-sync.js [root]
// Exit 0 when healthy, 1 otherwise.
//
// Checks:
//   C1  eval catalog is non-empty (docs/evals has eval files besides README.md/TREND.md);
//   C2  the `evals:ci` gate is documented in docs/evals/README.md;
//   C3  Node.js >=22.13.0 contract in docs/GREENFIELD-COMPATIBLE-SET.md is DECLARED
//       and matches engines.node in package.json (>=22.13.0);
//   C4  docs/IMPROVEMENT-PLAN.md contains the P1..P4 recommended sections.

const fs = require('node:fs');
const path = require('node:path');

function parseArgs(argv) {
    let root = null;
    for (const a of argv) {
        if (root === null) root = a;
        else {
            console.error(`docs-sync: unexpected argument: ${a}`);
            process.exit(1);
        }
    }
    return { root: path.resolve(root || process.env.FAIF_ROOT || path.join(__dirname, '..')) };
}

const { root } = parseArgs(process.argv.slice(2));

const problems = [];

function check(name, ok, detail) {
    if (ok) {
        console.log(`docs-sync: OK  [${name}] ${detail}`);
    } else {
        problems.push(`${name}: ${detail}`);
        console.error(`docs-sync: FAIL [${name}] ${detail}`);
    }
}

function readFile(filePath, label) {
    try {
        return fs.readFileSync(filePath, 'utf8');
    } catch (err) {
        problems.push(`${label} read failed: ${err.message}`);
        return '';
    }
}

const evalsDir = path.join(root, 'docs', 'evals');
const evalFiles = fs.existsSync(evalsDir)
    ? fs
          .readdirSync(evalsDir)
          .filter((f) => f.endsWith('.md') && f !== 'README.md' && f !== 'TREND.md')
    : [];
check(
    'eval-catalog',
    evalFiles.length > 0,
    `docs/evals has ${evalFiles.length} eval file(s) (excluding README.md, TREND.md)`,
);

const readme = readFile(path.join(root, 'docs', 'evals', 'README.md'), 'docs/evals/README.md');
check(
    'evals-ci-documented',
    /evals:ci/.test(readme),
    'docs/evals/README.md documents the `evals:ci` gate',
);

const gf = readFile(
    path.join(root, 'docs', 'GREENFIELD-COMPATIBLE-SET.md'),
    'docs/GREENFIELD-COMPATIBLE-SET.md',
);
check(
    'greenfield-node-declared',
    /\| Node\.js[\s\S]{0,40}>=22\.13\.0/.test(gf) && /DECLARED/.test(gf),
    'GREENFIELD node row is DECLARED for Node.js >=22.13.0',
);

let pkg = {};
try {
    pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
} catch (err) {
    problems.push(`package.json read failed: ${err.message}`);
}
check(
    'engines-node-floor',
    pkg.engines && typeof pkg.engines.node === 'string' && /^>=?22\.13\.0/.test(pkg.engines.node),
    `package.json engines.node = ${(pkg.engines && pkg.engines.node) || 'missing'}`,
);

const imp = readFile(path.join(root, 'docs', 'IMPROVEMENT-PLAN.md'), 'docs/IMPROVEMENT-PLAN.md');
for (const n of ['P1', 'P2', 'P3', 'P4']) {
    check(
        `improvement-plan-${n}`,
        new RegExp(`^## ${n}`, 'm').test(imp),
        `IMPROVEMENT-PLAN.md has section for ${n}`,
    );
}

if (problems.length) {
    console.error(`docs-sync: ${problems.length} problem(s)`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
}
console.log('docs-sync: OK.');
