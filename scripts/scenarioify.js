// scenarioify — replace the identical generic body shared by all playbooks with
// scenario-specific content (purpose, specifics, pitfalls) while keeping each
// file self-contained. The generic Discovery/Design/Verification skeleton lives
// once in playbooks/README.md. Usage: node scripts/scenarioify.js [--dry-run].

const fs = require('fs');
const path = require('path');
const { SCENARIOS } = require('./scenarioify-data.js');

const root = path.resolve(__dirname, '..');
const playbooksDir = path.join(root, 'playbooks');

function parseFm(raw, fallback) {
    const m = raw.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
    if (!m) return { fmBlock: null, body: raw, name: fallback };
    return { fmBlock: m[1], body: raw.slice(m[0].length), name: fallback };
}

function buildPlaybook(fmBlock, name) {
    const sc = SCENARIOS[name] || {
        purpose: `Deliver the **${name}** scenario end-to-end within the project's conventions.`,
        specifics: [
            "Map the scenario's data model and key user flows before implementation.",
            'Define the async states (loading/empty/error/success) for each view.',
            'Reuse project components/services from the design system layer.',
        ],
        pitfalls: ['Skipping the discovery step and building the wrong abstraction.'],
    };
    const title = name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const fm = fmBlock || `name: ${title}\ntype: playbook`;
    const lines = [
        '---',
        fm,
        '---',
        '',
        `# ${title}`,
        '',
        '## Purpose',
        '',
        sc.purpose,
        '',
        '## Scenario specifics',
        '',
    ];
    sc.specifics.forEach((s) => lines.push(`- ${s}`));
    lines.push('', '## Common pitfalls', '');
    sc.pitfalls.forEach((p) => lines.push(`- ${p}`));
    lines.push(
        '',
        '## Process',
        '',
        'Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/CONTRACT.md` for the step-level process. Apply the scenario specifics above at each step.',
        '',
        '## Done-when',
        '',
        "- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.",
        '',
    );
    return lines.join('\n');
}

const dryRun = process.argv.includes('--dry-run');
let rewritten = 0;
let missing = 0;

for (const f of fs.readdirSync(playbooksDir)) {
    if (!f.endsWith('.md') || f === 'README.md') continue;
    const key = f.replace(/\.md$/, '');
    if (!SCENARIOS[key]) missing++;
    const p = path.join(playbooksDir, f);
    const raw = fs.readFileSync(p, 'utf8');
    const { fmBlock } = parseFm(raw, key);
    const out = buildPlaybook(fmBlock, key);
    if (!dryRun) fs.writeFileSync(p, out);
    rewritten++;
}

console.log('scenarioify:', dryRun ? 'DRY-RUN' : 'written');
console.log('  playbooks rewritten:', rewritten);
console.log('  scenarios without hand-written data (generic fallback):', missing);
