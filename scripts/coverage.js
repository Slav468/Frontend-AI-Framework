// coverage.js — skill reachability + trigger token budget.
//
// The framework's promise is "load only the relevant slice via triggers".
// refscheck verifies every include *resolves*, but not the reverse: that
// every skill is actually reachable, or how much a trigger costs in tokens.
// This script closes that gap:
//
//   1. REACHABILITY — every skills/*.md (except README/CONTRACT meta) must be
//      listed in at least one trigger's `skills:` section, and every
//      playbooks/*.md (except README) in some trigger's `playbooks:` section.
//      A file no trigger can load is dead weight for an agent, period.
//   2. TOKEN BUDGET — each trigger's resolved include set (rules + skills +
//      standards + personas + workflows, plus skills/CONTRACT.md once) is
//      measured as a rough token estimate (chars / 4). A trigger that would
//      blow a whole context window defeats the "stay lean" policy.
//
// Usage:
//   node scripts/coverage.js            // report (exit 0)
//   node scripts/coverage.js --check    // CI gate: exit 1 on unallowed orphans
//                                       // or over-budget triggers
//
// Per-trigger budget override: put a comment at the top of the yaml:
//   # budget: 50000
//
// Orphan allowlist: a skill may be intentionally unreachable (e.g. kept as
// canonical knowledge, superseded, or reachable only via a command). Add it
// here with a reason — never silently.

const fs = require('fs');
const { parseInclude, fileTokens } = require('./shared/layout-parse');
const path = require('path');

const root = path.resolve(__dirname, '..');
const SKILLS_META = new Set(['README.md', 'CONTRACT.md']);
const DEFAULT_BUDGET_TOKENS = 35000; // ~140 KB of include text per trigger
const BUDGET_WARNING_RATIO = 0.8;

// skill (relative, no ext) -> why it may stay unreachable by triggers
const ORPHAN_ALLOWLIST = new Map([
    // skills available for explicit agent invocation (command, handoff, direct
    // reference) but not trigger-routed — each entry has a reason.
    // ---- anthropic ----
    [
        'anthropic/anthropic-prompt-engineering',
        'explicit invocation only — Claude prompt engineering patterns',
    ],
    [
        'anthropic/anthropic-streaming',
        'explicit invocation only — Claude streaming response patterns',
    ],

    // ---- api ----
    ['api/mcp-builder', 'explicit invocation only — MCP server tooling and scaffolding'],
    [
        'api/supabase-postgres-best-practices',
        'explicit invocation only — Supabase/Postgres security and schema patterns',
    ],

    // ---- architecture ----
    ['architecture/codebase-design', 'explicit invocation only — codebase architecture evaluation'],
    [
        'architecture/domain-modeling',
        'explicit invocation only — domain modeling and bounded contexts',
    ],
    [
        'architecture/implement',
        'explicit invocation only — implementation planning from design specs',
    ],
    [
        'architecture/improve-codebase-architecture',
        'explicit invocation only — architecture refactoring guidance',
    ],

    // ---- automation ----
    ['automation/agent-browser', 'explicit invocation only — agent-driven browser automation'],
    [
        'automation/browser-use-qa',
        'explicit invocation only — browser-use QA and testing workflows',
    ],
    [
        'automation/dispatching-parallel-agents',
        'explicit invocation only — parallel agent dispatch orchestration',
    ],
    ['automation/executing-plans', 'explicit invocation only — plan-to-execution workflows'],
    ['automation/find-skills', 'explicit invocation only — skill discovery automation'],
    [
        'automation/lazy-dev-mode',
        'explicit invocation only — lean development with minimal new code',
    ],
    ['automation/mcp-builder', 'explicit invocation only — MCP builder utilities and templates'],
    ['automation/ponytail', 'explicit invocation only — CSS-in-JS styling tool (ponytail)'],
    ['automation/prototype', 'explicit invocation only — rapid prototyping workflows'],
    ['automation/remote-browser', 'explicit invocation only — remote cloud browser control'],
    ['automation/skill-creator', 'explicit invocation only — custom skill creation tooling'],
    [
        'automation/subagent-driven-development',
        'explicit invocation only — subagent-driven development patterns',
    ],

    // ---- behavior ----
    ['behavior/grill-me', 'explicit invocation only — interactive skill practice'],
    ['behavior/tdd', 'explicit invocation only — test-driven development coaching'],
    ['behavior/teach', 'explicit invocation only — concept explanation coaching'],

    // ---- context ----
    ['context/find-skills', 'explicit invocation only — skill discovery from task context'],
    ['context/grill-with-docs', 'explicit invocation only — docs-based plan verification'],
    ['context/handoff', 'explicit invocation only — context handoff between agents'],
    ['context/research', 'explicit invocation only — research synthesis workflows'],
    ['context/to-spec', 'explicit invocation only — requirements-to-spec conversion'],
    ['context/to-tickets', 'explicit invocation only — spec-to-ticket breakdown'],
    ['context/wayfinder', 'explicit invocation only — codebase navigation guidance'],

    // ---- debugging ----
    ['debugging/diagnosing-bugs', 'explicit invocation only — bug diagnosis methodology'],
    [
        'debugging/diagnosing-superpowers',
        'explicit invocation only — debugging capability assessment',
    ],
    ['debugging/systematic-debugging', 'explicit invocation only — systematic debugging process'],

    // ---- design ----
    ['design/brandkit', 'explicit invocation only — brand kit extraction and application'],
    ['design/design-taste-frontend', 'explicit invocation only — frontend design evaluation'],
    ['design/frontend-design', 'explicit invocation only — visual design guidance and principles'],
    [
        'design/image-to-code',
        'explicit invocation only — design image/screenshot to code conversion',
    ],
    ['design/shadcn', 'explicit invocation only — shadcn/ui component usage guidance'],
    ['design/ui-ux-pro-max', 'explicit invocation only — advanced UI/UX design patterns'],
    [
        'design/web-design-guidelines',
        'explicit invocation only — web design standards and conventions',
    ],

    // ---- documents ----
    ['documents/doc-coauthoring', 'explicit invocation only — document coauthoring workflows'],
    ['documents/docx', 'explicit invocation only — DOCX generation and editing'],
    ['documents/pdf', 'explicit invocation only — PDF processing and optimization'],
    ['documents/pptx', 'explicit invocation only — PPTX presentation generation'],
    ['documents/xlsx', 'explicit invocation only — XLSX spreadsheet generation'],

    // ---- git ----
    ['git/resolving-merge-conflicts', 'explicit invocation only — merge conflict resolution'],
    ['git/using-git-worktrees', 'explicit invocation only — git worktree workflows'],

    // ---- image ----
    ['image/optimization', 'explicit invocation only — image optimization and delivery'],

    // ---- javascript ----
    ['javascript/algorithmic-art', 'explicit invocation only — generative art patterns'],

    // ---- marketing ----
    ['marketing/ab-testing', 'explicit invocation only — A/B testing analysis and setup'],
    ['marketing/analytics', 'explicit invocation only — marketing analytics interpretation'],
    ['marketing/copywriting', 'explicit invocation only — conversion-focused copywriting'],
    ['marketing/cro', 'explicit invocation only — conversion rate optimization'],

    // ---- planning ----
    [
        'planning/finishing-a-development-branch',
        'explicit invocation only — branch completion checklist',
    ],
    ['planning/wayfinder', 'explicit invocation only — project navigation and orientation'],
    ['planning/writing-plans', 'explicit invocation only — development plan authoring'],

    // ---- popups ----
    ['popups/modals', 'explicit invocation only — modal and overlay UI patterns'],

    // ---- quality ----
    [
        'quality/verification-before-completion',
        'explicit invocation only — pre-completion quality gates',
    ],

    // ---- seo ----
    ['seo/ai-seo', 'explicit invocation only — AI-driven SEO strategies'],
    ['seo/copywriting', 'explicit invocation only — SEO-optimized content copywriting'],
    ['seo/link-building', 'explicit invocation only — link building strategies'],
    ['seo/programmatic-seo', 'explicit invocation only — programmatic SEO tactics'],
    ['seo/schema', 'explicit invocation only — structured data and schema markup'],
    ['seo/seo-audit', 'explicit invocation only — comprehensive SEO auditing'],
    ['seo/site-architecture', 'explicit invocation only — site architecture optimization'],

    // ---- social ----
    ['social/social', 'explicit invocation only — social media content creation'],

    // ---- testing ----
    [
        'testing/verification-before-completion',
        'explicit invocation only — testing verification gates',
    ],
    ['testing/webapp-testing', 'explicit invocation only — web application testing methodology'],

    // ---- ui ----
    ['ui/brand-guidelines', 'explicit invocation only — brand guideline adherence'],
    ['ui/image-to-code', 'explicit invocation only — screenshot/image to code conversion'],
    ['ui/impeccable', 'explicit invocation only — impeccable UI component patterns'],
    ['ui/shadcn-migrate-radix-to-base', 'explicit invocation only — Radix to shadcn/ui migration'],
    ['ui/theme-factory', 'explicit invocation only — theme token and CSS variable generation'],
]);

const layouts = {
    root: {
        policies: ['policies'],
        rules: ['rules'],
        skills: ['skills'],
        standards: ['standards'],
        persona: ['personas'],
        personas: ['personas'],
        workflows: ['workflows'],
        commands: ['commands'],
        playbooks: ['playbooks'],
    },
    cline: {
        policies: ['rules/policies'],
        rules: ['rules'],
        skills: ['skills'],
        standards: ['standards'],
        persona: ['personas'],
        personas: ['personas'],
        workflows: ['workflows'],
        commands: ['prompts/commands'],
        playbooks: ['playbooks'],
    },
};

function walk(dir, arr, rootDir, ext = '.md') {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, arr, rootDir, ext);
        else if (e.name.endsWith(ext)) arr.push(path.relative(rootDir, p).replace(/\\/g, '/'));
    }
}

// ---------------------------------------------------------------- gather

const skills = [];
walk(path.join(root, 'skills'), skills, path.join(root, 'skills'));
const skillSet = new Set(
    skills.filter((f) => !SKILLS_META.has(f)).map((f) => f.replace(/\.md$/, '')),
);

const PLAYBOOKS_META = new Set(['README.md']);
const playbookFiles = [];
walk(path.join(root, 'playbooks'), playbookFiles, path.join(root, 'playbooks'));
const playbookSet = new Set(
    playbookFiles.filter((f) => !PLAYBOOKS_META.has(f)).map((f) => f.replace(/\.md$/, '')),
);

const triggers = fs
    .readdirSync(path.join(root, 'triggers'))
    .filter((f) => f.endsWith('.yaml'))
    .sort();

const rows = [];
const wired = new Set();
const wiredPlaybooks = new Set();

for (const t of triggers) {
    const yaml = fs.readFileSync(path.join(root, 'triggers', t), 'utf8');
    const include = parseInclude(yaml, layouts);
    const budgetMatch = yaml.match(/^#\s*budget:\s*(\d+)\s*$/m);
    const budget = budgetMatch ? Number(budgetMatch[1]) : DEFAULT_BUDGET_TOKENS;

    let tokens = 0;
    const counts = {};
    for (const section of Object.keys(include)) {
        const dirs = layouts.root[section];
        counts[section] = include[section].length || 0;
        for (const ref of include[section]) {
            const hit = dirs
                .map((d) => path.join(root, d, ref + '.md'))
                .find((p) => fs.existsSync(p));
            tokens += hit ? fileTokens(hit) : 0;
            if (section === 'skills') wired.add(ref);
            if (section === 'playbooks') wiredPlaybooks.add(ref);
        }
    }
    const anySkills = !!include.skills && include.skills.length > 0;
    if (anySkills) {
        const contract = path.join(root, 'skills', 'CONTRACT.md');
        if (fs.existsSync(contract)) tokens += fileTokens(contract);
    }
    rows.push({ name: t.replace(/\.yaml$/, ''), tokens, budget, counts });
}

const orphans = [...skillSet].filter((s) => !wired.has(s)).sort();

const playbookOrphans = [...playbookSet].filter((p) => !wiredPlaybooks.has(p)).sort();
const PLAYBOOK_ALLOWLIST = new Map([
    // playbook (no ext) -> why it may stay unreachable by triggers
]);

// ------------------------------------------------- persona reachability
// A persona is reachable if some trigger loads it (persona/personas section)
// or it is the documented default (triggers/INDEX.md). An unreachable persona
// is dead weight: the agent can never adopt it.
const personaAllowlist = new Map([
    // persona (no ext) -> why it may stay unreachable by triggers
    ['figma-implementation-specialist', 'explicit invocation only (design-to-code tasks)'],
]);

function parsePersonaRefs(yaml) {
    const refs = new Set();
    let section = null;
    for (const line of yaml.split(/\r?\n/)) {
        // Any key line ends the current list. Without this the section never closed,
        // so every `- item` after the persona key counted as a persona — 170 of them
        // in this repository, none of which happened to be a persona name, which is
        // the only reason the gate stayed correct.
        const key = line.match(/^\s*([A-Za-z_][\w-]*):/);
        if (key) {
            section = /^personas?$/.test(key[1]) ? key[1] : null;
            continue;
        }
        const item = line.match(/^\s*-\s*(.+?)\s*$/);
        if (!item || !section) continue;
        refs.add(item[1].replace(/^["']|["']$/g, '').replace(/\.md$/, ''));
    }
    return refs;
}

const personaDir = path.join(root, 'personas');
const personaFiles = fs.existsSync(personaDir)
    ? fs.readdirSync(personaDir).filter((f) => f.endsWith('.md') && f !== 'README.md')
    : [];

const indexMd = fs.existsSync(path.join(root, 'triggers', 'INDEX.md'))
    ? fs.readFileSync(path.join(root, 'triggers', 'INDEX.md'), 'utf8')
    : '';
const reachable = new Set();
for (const t of triggers) {
    for (const r of parsePersonaRefs(fs.readFileSync(path.join(root, 'triggers', t), 'utf8'))) {
        reachable.add(r);
    }
}
for (const m of indexMd.matchAll(/personas\/([a-z0-9-]+)\.md/g)) reachable.add(m[1]);

const unreachablePersonas = personaFiles
    .map((f) => f.replace(/\.md$/, ''))
    .filter((p) => !reachable.has(p))
    .sort();

// ------------------------------------------------- ownership report (info)
// Which skills are in some persona's PRIMARY kit (frontmatter `skills:`).
// Info-only: many skills are legitimately shared/global (markdown, api, html…).
const owned = new Set();
for (const f of personaFiles) {
    const text = fs.readFileSync(path.join(root, 'personas', f), 'utf8');
    const fmEnd = text.startsWith('---') ? text.indexOf('\n---', 3) : -1;
    if (fmEnd === -1) continue;
    let list = null;
    for (const line of text.slice(4, fmEnd).split(/\r?\n/)) {
        const li = line.match(/^\s{2}-\s*(.+?)\s*$/);
        if (li && list === 'skills') owned.add(li[1].trim());
        const kv = line.match(/^(\w+):\s*$/);
        if (kv) list = kv[1];
    }
}
const unowned = [...skillSet].filter((s) => !owned.has(s)).sort();

// ---------------------------------------------------------------- report

console.log(
    `coverage: ${skillSet.size} skills, ${triggers.length} triggers, ${personaFiles.length} personas`,
);
console.log(
    `reachability: ${skillSet.size - orphans.length}/${skillSet.size} skills wired to triggers`,
);
if (orphans.length) {
    console.log(`ORPHAN SKILLS (${orphans.length}) — not loadable by any trigger:`);
    for (const o of orphans) console.log('  - ' + o);
} else {
    console.log('OK: every skill is reachable by a trigger.');
}

const badPersonas = unreachablePersonas.filter((p) => !personaAllowlist.has(p));
console.log(
    `persona reachability: ${personaFiles.length - unreachablePersonas.length}/${personaFiles.length} personas wired to triggers/default`,
);
if (unreachablePersonas.length) {
    console.log(`UNREACHABLE PERSONAS (${unreachablePersonas.length}):`);
    for (const p of unreachablePersonas) {
        console.log(
            `  - ${p}${personaAllowlist.has(p) ? ` (allowed: ${personaAllowlist.get(p)})` : ''}`,
        );
    }
} else {
    console.log('OK: every persona is reachable by a trigger or documented default.');
}

console.log(
    `persona ownership (info): ${skillSet.size - unowned.length}/${skillSet.size} skills in some persona's primary kit`,
);

const badPlaybookOrphans = playbookOrphans.filter((p) => !PLAYBOOK_ALLOWLIST.has(p));
console.log(
    `playbook reachability: ${playbookSet.size - playbookOrphans.length}/${playbookSet.size} playbooks wired to triggers`,
);
if (playbookOrphans.length) {
    console.log(`ORPHAN PLAYBOOKS (${playbookOrphans.length}) — not loadable by any trigger:`);
    for (const o of playbookOrphans) {
        console.log(
            `  - ${o}${PLAYBOOK_ALLOWLIST.has(o) ? ` (allowed: ${PLAYBOOK_ALLOWLIST.get(o)})` : ''}`,
        );
    }
} else {
    console.log('OK: every playbook is reachable by a trigger.');
}

// ------------------------------------------- template references (info-only)
// Templates are consumed via prose links from skills/commands (no trigger
// section), so this stays informational: a template no file mentions is very
// likely an unreferenced duplicate or dead scaffolding worth removing.
const refCorpusDirs = [
    'skills',
    'playbooks',
    'workflows',
    'commands',
    'triggers',
    'personas',
    'rules',
    'standards',
    'docs',
    'scripts',
];
let corpusText = '';
for (const d of refCorpusDirs) {
    const fl = [];
    // scripts/ is scanned as .js: the installer wires templates programmatically
    // (path.join("templates", …, "name.md")) — prose-only scanning missed that.
    walk(path.join(root, d), fl, path.join(root, d), d === 'scripts' ? '.js' : '.md');
    for (const f of fl) corpusText += fs.readFileSync(path.join(root, d, f), 'utf8') + '\n';
}
const templateFiles = [];
walk(path.join(root, 'templates'), templateFiles, path.join(root, 'templates'));
const unreferencedTemplates = templateFiles
    .filter((f) => path.basename(f) !== 'README.md')
    .map((f) =>
        path.relative(path.join(root, 'templates'), f).replace(/\\/g, '/').replace(/\.md$/, ''),
    )
    .filter((t) => {
        const base = t.split('/').pop();
        // The dir prefix is optional: templates are also referenced by bare
        // basename ("project-health.md") or via path.join("templates", …) in scripts.
        return !new RegExp(
            '(templates/)?([a-z0-9-]+/)*' + base.replace(/[-]/g, '\\-') + '(\\.md)?\\b',
        ).test(corpusText);
    })
    .sort();
console.log(
    `template references (info): ${templateFiles.length - unreferencedTemplates.length - 1}/${templateFiles.length - 1} templates mentioned somewhere`,
);
if (unreferencedTemplates.length) {
    console.log(
        `UNREFERENCED TEMPLATES (${unreferencedTemplates.length}) — likely duplicates/dead scaffolding:`,
    );
    for (const t of unreferencedTemplates) console.log('  - templates/' + t);
}

console.log('\nper-trigger token budget:');
const over = [];
const warnings = [];
for (const r of rows) {
    const ratio = r.tokens / r.budget;
    const flag = r.tokens > r.budget ? '  OVER' : ratio >= BUDGET_WARNING_RATIO ? '  WARN' : '';
    if (r.tokens > r.budget) over.push(r);
    else if (ratio >= BUDGET_WARNING_RATIO) warnings.push(r);
    const parts = Object.entries(r.counts).map(([k, v]) => `${k}:${v}`);
    console.log(
        `  ${r.name.padEnd(16)} ${String(r.tokens).padStart(6)}/${r.budget}${flag}  [${parts.join(' ')}]`,
    );
}
if (warnings.length)
    console.log(
        `\nBUDGET WARNINGS (${warnings.length}) — triggers at or above ${Math.round(BUDGET_WARNING_RATIO * 100)}% of budget:`,
    );
for (const r of warnings)
    console.log(
        `  - ${r.name}: ${r.tokens}/${r.budget} (${Math.round((r.tokens / r.budget) * 100)}%)`,
    );
if (over.length)
    console.log(
        `\nOVER-BUDGET TRIGGERS (${over.length}) — raise the default or add '# budget:' to the yaml.`,
    );

// ---------------------------------------------------------------- gate

if (process.argv.includes('--check')) {
    const badOrphans = orphans.filter((o) => !ORPHAN_ALLOWLIST.has(o));
    let fail = false;
    if (badOrphans.length) {
        console.error(
            `\nFAIL: ${badOrphans.length} orphan skill(s) not allowlisted — wire them into a trigger or add a reason to ORPHAN_ALLOWLIST.`,
        );
        badOrphans.forEach((o) => console.error('  - ' + o));
        fail = true;
    }
    if (over.length) {
        console.error(`\nFAIL: ${over.length} trigger(s) over token budget.`);
        fail = true;
    }
    if (badPersonas.length) {
        console.error(
            `\nFAIL: ${badPersonas.length} unreachable persona(s) not allowlisted — wire into a trigger, document as default in INDEX.md, or add a reason to personaAllowlist.`,
        );
        badPersonas.forEach((p) => console.error('  - ' + p));
        fail = true;
    }
    if (badPlaybookOrphans.length) {
        console.error(
            `\nFAIL: ${badPlaybookOrphans.length} orphan playbook(s) not allowlisted — wire them into a trigger's playbooks: section or add a reason to PLAYBOOK_ALLOWLIST.`,
        );
        badPlaybookOrphans.forEach((p) => console.error('  - ' + p));
        fail = true;
    }
    if (!fail) console.log('\ncoverage check passed.');
    process.exit(fail ? 1 : 0);
}
