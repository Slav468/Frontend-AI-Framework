// scripts/onboard.js — interactive interview for a new project: asks about the
// stack the auto-detector could not determine, then runs detect-context.js.
//
// Usage:
//   node scripts/onboard.js [project-root]
//
// Defaults to the current working directory. Writes/updates:
//   <root>/context/stack.md  (confirmed from: user (<date>)) and
//   runs detect-context.js --deep for everything code can prove.
//
// The script only touches lines carrying the `confirmed from:` marker, exactly
// like detect-context.js; human-entered facts are preserved.

const fs = require('fs');
const path = require('path');
const readline = require('readline/promises');
const { spawnSync } = require('child_process');

const cwd = process.cwd();
const root = process.argv[2] ? path.resolve(process.argv[2]) : cwd;
// Same layout fallback as detect-context.js: repo-root context/ or the
// agent layout installed by install-agent (<root>/.cline/context).
const CONTEXT_CANDIDATES = ['context', '.cline/context'];
const contextDir = CONTEXT_CANDIDATES.map((d) => path.join(root, d)).find((d) => fs.existsSync(d));
const stackFile = contextDir
    ? path.join(contextDir, 'stack.md')
    : path.join(root, 'context', 'stack.md');

function isoDate() {
    return new Date().toISOString().slice(0, 10);
}

function pad(n, width) {
    return String(n).padStart(width, '0');
}

function todayStamp() {
    const d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
}

const QUESTIONS = [
    {
        key: 'Framework',
        label: 'Фреймворк (React | Vue | Next.js | Svelte | vanilla)',
        hint: 'e.g. Next.js App Router / Vite + React / Vue',
    },
    {
        key: 'Language',
        label: 'Язык (TypeScript strict | TypeScript | JavaScript)',
        hint: 'e.g. TypeScript (strict)',
    },
    {
        key: 'Styling',
        label: 'Стилизация (Tailwind | CSS Modules | SCSS | plain CSS)',
        hint: 'e.g. Tailwind + CSS Modules',
    },
    {
        key: 'State',
        label: 'Управление состоянием (локальное | Zustand | Redux | TanStack Query | none)',
        hint: 'e.g. TanStack Query + Zustand',
    },
    {
        key: 'Testing',
        label: 'Тестирование (Vitest | Jest | Playwright | none)',
        hint: 'e.g. Vitest + Testing Library',
    },
    {
        key: 'Package manager',
        label: 'Пакетный менеджер (npm | yarn | pnpm | bun)',
        hint: 'e.g. pnpm',
    },
    {
        key: 'Versions policy',
        label: 'Политика версий (follow package.json | pinned by user | latest stable)',
        hint: 'e.g. follow package.json / pinned by user: <pkg>@<version> / latest stable',
    },
];

// ── stack.md update ─────────────────────────────────────────────────────────

function ensureStackFile() {
    fs.mkdirSync(path.dirname(stackFile), { recursive: true });
    if (!fs.existsSync(stackFile)) {
        const template =
            '# Stack Context\n\n' +
            'Record the canonical framework, language, styling, testing, validation, package manager and runtime choices.\n\n' +
            '| Area | Value | Source |\n' +
            '| --- | --- | --- |\n' +
            QUESTIONS.map((q) => `| ${q.key} | ${q.hint} | needs human |`).join('\n') +
            '\n';
        fs.writeFileSync(stackFile, template, 'utf8');
        return true;
    }
    return false;
}

function updateStackLine(key, value) {
    if (!fs.existsSync(stackFile)) return false;
    const lines = fs.readFileSync(stackFile, 'utf8').split(/\r?\n/);
    let changed = false;
    // A user-typed answer carrying a version number ("React 19") is a claim, not
    // a verified fact — mark it so detect-context/package.json visibly wins
    // (rules/general/tech-versions.md). The Versions policy row legitimately
    // contains version syntax ("pinned by user: node@20") and is exempt.
    const versiony = /^versions policy$/i.test(key) ? false : /\d/.test(value);
    for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(/^\|\s*(\w[\w/ ]*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|$/);
        if (!m) continue;
        const area = m[1].trim();
        if (area.toLowerCase() !== key.toLowerCase()) continue;
        let src = 'confirmed from: user (' + todayStamp() + ')';
        if (versiony) src += ' — version unverified, package.json wins';
        lines[i] = '| ' + area + ' | ' + value.replace(/\|/g, '\\|') + ' | ' + src + ' |';
        changed = true;
    }
    if (changed) fs.writeFileSync(stackFile, lines.join('\n'), 'utf8');
    return changed;
}

function summary() {
    if (!fs.existsSync(stackFile)) return 'no stack.md';
    const lines = fs.readFileSync(stackFile, 'utf8').split(/\r?\n/);
    const picks = [];
    for (const line of lines) {
        const m = line.match(
            /^\|\s*([\w/ ]+?)\s*\|\s*([^|]+?)\s*\|\s*(confirmed from:|needs human)/,
        );
        if (m) picks.push(m[1].trim() + ' => ' + m[2].trim());
    }
    return picks.join('\n') || 'stack.md is empty';
}

// ── interactive loop ─────────────────────────────────────────────────────────

async function run() {
    ensureStackFile();
    let answered = 0;
    let skipped = 0;

    // Interactive TTY → real prompts. Piped input (agents, scripts) → readline
    // races: 'line' events fire before the first question() awaits them, so
    // answers would be silently lost. Read the whole pipe upfront instead.
    const interactive = Boolean(process.stdin.isTTY);
    const piped = interactive ? [] : fs.readFileSync(0, 'utf8').split(/\r?\n/);
    if (!interactive && piped.length && piped[piped.length - 1] === '') piped.pop();
    const rl = interactive
        ? readline.createInterface({ input: process.stdin, output: process.stdout })
        : null;

    try {
        for (const q of QUESTIONS) {
            const existing = summary();
            let ans = '';
            if (interactive) {
                try {
                    ans = (
                        await rl.question(
                            q.label +
                                ' (' +
                                q.hint +
                                ') [' +
                                (existing.includes(q.key) ? 'update' : 'set') +
                                ']: ',
                        )
                    ).trim();
                } catch (err) {
                    // stdin closed (EOF) — stop the interview gracefully.
                    skipped += QUESTIONS.length - QUESTIONS.indexOf(q);
                    break;
                }
            } else {
                ans = (piped[QUESTIONS.indexOf(q)] ?? '').trim();
            }
            if (!ans) {
                skipped++;
                continue;
            }
            const updated = updateStackLine(q.key, ans);
            if (updated) answered++;
        }
    } finally {
        if (rl) rl.close();
    }

    console.log('\nAnswers recorded: ' + answered + ', skipped: ' + skipped);

    // Run the auto-detector for everything code can prove (idempotent).
    const detector = path.resolve(__dirname, 'detect-context.js');
    if (fs.existsSync(detector)) {
        const r = spawnSync(process.execPath, [detector, root, '--deep'], { encoding: 'utf8' });
        if (r.status === 0) console.log(r.stdout);
        else console.error('detect-context.js failed:\n' + r.stderr);
    }

    console.log('\nFinal stack.md:\n' + summary());
    return 0;
}

module.exports = {
    QUESTIONS: QUESTIONS,
    run: run,
    updateStackLine: updateStackLine,
    ensureStackFile: ensureStackFile,
    summary: summary,
};

if (require.main === module) {
    run()
        .then(function (code) {
            process.exit(code);
        })
        .catch(function (err) {
            console.error(err);
            process.exit(1);
        });
}
