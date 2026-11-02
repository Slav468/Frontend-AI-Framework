#!/usr/bin/env node
// Copilot Installation Contract v1 — what FAIF may actually write for GitHub Copilot,
// and how readiness/doctor verify exactly the same thing.
//
// EVIDENCE (this contract is not inferred from folder names or file extensions):
//   1. GitHub Docs, "Support for different types of custom instructions"
//      (https://docs.github.com/en/copilot/reference/custom-instructions-support)
//      lists, for Copilot CLI, the auto-loaded instruction sources:
//        📦 .github/copilot-instructions.md
//        📂 .github/instructions/**/*.instructions.md          (git root & cwd)
//        🤖 AGENTS.md / CLAUDE.md / GEMINI.md                  (git root & cwd)
//        👤 ~/.copilot/copilot-instructions.md
//           ~/.copilot/instructions/**/*.instructions.md
//   2. The installed Copilot CLI (@github/copilot 1.0.43, app.js) enumerates the same
//      locations in its own help output, and states for skills:
//        "Project: .github/skills/, .agents/skills/, or .claude/skills/"
//        "Personal: ~/.copilot/skills/, ~/.agents/skills/, or ~/.claude/skills/"
//      and exposes `copilot init` ("Initialize Copilot instructions") plus
//      `--no-custom-instructions` ("Disable loading of custom instructions from
//      AGENTS.md and related files").
//   3. The live user config directory (~/.copilot) contains `instructions/*.instructions.md`,
//      `agents/*.agent.md` and `skills/<name>/SKILL.md`, matching those paths.
//
// WHAT COPILOT DOES *NOT* DISCOVER — never written by FAIF:
//   - a FAIF-specific settings JSON. `faif.copilot.settings.json` (previously declared in
//     scripts/config-adapter-registry.js) has no counterpart in the Copilot CLI: writing
//     it proved nothing and is removed.
//   - `~/.copilot/config.json` — explicitly "managed automatically" by the CLI.
//   - `~/.copilot/settings.json` — the user's own Copilot settings, not FAIF's to touch.
//
// Auto-loaded vs explicit: the instructions files above are auto-loaded. A custom agent
// (.github/agents/*.agent.md) is NOT auto-loaded — it is selected explicitly with
// `copilot --agent <name>`. FAIF installs the agent file but never claims it auto-loads.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

// Every artifact FAIF may write, keyed by installation level. `autoLoaded` records
// whether Copilot applies the artifact without the user asking for it.
const ARTIFACTS = Object.freeze({
    global: Object.freeze([
        {
            id: 'personal-instructions',
            relativePath: 'copilot-instructions.md',
            purpose:
                'Framework baseline (policies, rules, workflows) applied to every Copilot request.',
            format: 'markdown',
            discovery: 'auto-loaded: ~/.copilot/copilot-instructions.md (personal instructions)',
            autoLoaded: true,
            write: 'create-or-update',
        },
        {
            id: 'global-skills',
            relativePath: 'skills/faif/SKILL.md',
            purpose: 'Entry-point skill that routes to the core FAIF skills Copilot can activate.',
            format: 'markdown + YAML frontmatter (name, description)',
            discovery: 'auto-loaded: ~/.copilot/skills/ (personal agent skills)',
            autoLoaded: true,
            write: 'create-or-update',
        },
        {
            id: 'global-agent',
            relativePath: 'agents/faif.agent.md',
            purpose:
                'FAIF runtime lifecycle (router -> implement -> verify -> judge) at the user level.',
            format: 'markdown + YAML frontmatter (name, description)',
            // The Copilot CLI agent picker offers both "Project (.github/agents/)" and
            // "User (~/.copilot/agents/)", so this path is real — but like every custom
            // agent it is selected explicitly, never auto-loaded.
            discovery: 'NOT auto-loaded: selected explicitly via `copilot --agent faif`',
            autoLoaded: false,
            write: 'create-or-update',
        },
    ]),
    project: Object.freeze([
        {
            id: 'repo-instructions',
            relativePath: '.github/copilot-instructions.md',
            purpose: 'Repository-wide custom instructions for the host project.',
            format: 'markdown',
            discovery: 'auto-loaded: .github/copilot-instructions.md (repository-wide)',
            autoLoaded: true,
            write: 'create-if-absent',
        },
        {
            id: 'project-instructions',
            relativePath: '.github/instructions/faif.instructions.md',
            purpose:
                'FAIF rules/policies/workflows scoped to this repository, kept separate from the file Copilot treats as repository-wide.',
            format: 'markdown + YAML frontmatter (name, description, applyTo)',
            discovery: 'auto-loaded: .github/instructions/**/*.instructions.md (git root & cwd)',
            autoLoaded: true,
            write: 'create-or-update',
        },
        {
            id: 'project-skills',
            relativePath: '.github/skills/faif/SKILL.md',
            purpose:
                'Entry-point skill that routes to the full FAIF skill catalog for this project.',
            format: 'markdown + YAML frontmatter (name, description)',
            discovery: 'auto-loaded: .github/skills/ (project agent skills)',
            autoLoaded: true,
            write: 'create-or-update',
        },
        {
            id: 'faif-agent',
            relativePath: '.github/agents/faif.agent.md',
            purpose: 'FAIF runtime lifecycle (router -> implement -> verify -> judge).',
            format: 'markdown + YAML frontmatter (name, description)',
            discovery: 'NOT auto-loaded: selected explicitly via `copilot --agent faif`',
            autoLoaded: false,
            write: 'create-or-update',
        },
    ]),
});

// FAIF marks every file it owns. A file without this marker is a human's file and is
// never overwritten — this is the "do not clobber foreign files" mechanism, and it is
// what makes `create-if-absent` and `create-or-update` behave identically for them.
const MARKER = 'faif-managed: copilot-installation-contract-v1';
const STAMP_FILE = 'faif-copilot-install.json';

function defaultCopilotHome(env = process.env) {
    const override = env.FAIF_COPILOT_HOME;
    if (override) return path.resolve(override);
    return path.join(os.homedir(), '.copilot');
}

function projectRootOf(base) {
    return path.resolve(base);
}

function artifactsFor(level) {
    const list = ARTIFACTS[level];
    if (!list) throw new Error(`COPILOT_INSTALL_LEVEL_UNKNOWN: ${level}`);
    return list;
}

function levelFor({ global }) {
    return global ? 'global' : 'project';
}

function resolveRoot(level, { base, env = process.env } = {}) {
    if (level === 'global') return defaultCopilotHome(env);
    return projectRootOf(base || process.cwd());
}

function artifactPath(level, artifact, options = {}) {
    return path.join(resolveRoot(level, options), artifact.relativePath);
}

function isManaged(content) {
    return typeof content === 'string' && content.includes(MARKER);
}

function readArtifact(level, artifact, options = {}) {
    const file = artifactPath(level, artifact, options);
    let exists = false;
    let content = null;
    let readable = true;
    try {
        exists = fs.existsSync(file);
        if (exists) {
            const stat = fs.statSync(file);
            if (!stat.isFile()) {
                readable = false;
            } else {
                content = fs.readFileSync(file, 'utf8');
            }
        }
    } catch (error) {
        readable = false;
    }
    return {
        id: artifact.id,
        level,
        relativePath: artifact.relativePath,
        path: file,
        purpose: artifact.purpose,
        format: artifact.format,
        discovery: artifact.discovery,
        autoLoaded: artifact.autoLoaded,
        exists,
        readable,
        managed: isManaged(content),
        bytes: content === null ? 0 : Buffer.byteLength(content, 'utf8'),
    };
}

// The single inspection used by doctor AND readiness. It reports what is on disk;
// it never writes and never guesses.
function inspect(level, options = {}) {
    const artifacts = artifactsFor(level).map((artifact) => readArtifact(level, artifact, options));
    const present = artifacts.filter((entry) => entry.exists);
    // Ownership and usability are separate facts. An existing but EMPTY file carries no
    // marker, so it cannot be attributed to FAIF — but it is also not a human's file
    // (nobody writes an empty configuration on purpose). It is reported as present but
    // unconfirmed, which is what keeps "installed" and "discoverable" distinct.
    const managed = present.filter((entry) => entry.managed).length;
    const foreign = present.filter((entry) => entry.readable && !entry.managed && entry.bytes > 0);
    const empty = present.filter((entry) => entry.readable && entry.bytes === 0);
    const unreadable = present.filter((entry) => !entry.readable);
    const missing = artifacts.filter((entry) => !entry.exists);

    let status;
    if (present.length === 0) status = 'NOT_INSTALLED';
    else if (missing.length > 0 || unreadable.length > 0) status = 'PARTIAL';
    else if (foreign.length > 0) status = 'FOREIGN_CONTENT';
    else status = 'INSTALLED';

    // An installation is only *confirmed* when the artifacts Copilot auto-loads are
    // present, FAIF-managed and non-empty. Anything else is reported, never upgraded to
    // READY by inference.
    const autoLoaded = artifacts.filter((entry) => entry.autoLoaded);
    const autoLoadedReady =
        autoLoaded.length > 0 &&
        autoLoaded.every((entry) => entry.exists && entry.managed && entry.bytes > 0);

    return {
        level,
        root: resolveRoot(level, options),
        status,
        statusMeaning: {
            NOT_INSTALLED: 'no FAIF Copilot configuration found at this level',
            PARTIAL: 'the declared artifacts are incomplete or unreadable — the install is broken',
            FOREIGN_CONTENT:
                'the artifacts exist but are not FAIF-managed (hand-written files); FAIF did not write them',
            INSTALLED: 'all declared artifacts are present and FAIF-managed',
        }[status],
        autoLoadedConfirmed: autoLoadedReady,
        counts: {
            total: artifacts.length,
            present: present.length,
            managed,
            foreign: foreign.length,
            empty: empty.length,
            unreadable: unreadable.length,
            missing: missing.length,
        },
        artifacts,
    };
}

function stampPath(level, options = {}) {
    return path.join(
        resolveRoot(level, options),
        level === 'global' ? STAMP_FILE : path.join('.github', STAMP_FILE),
    );
}

function readStamp(level, options = {}) {
    const file = stampPath(level, options);
    try {
        if (!fs.existsSync(file)) return null;
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
        return null;
    }
}

function listSources(frameworkRoot, layerNames) {
    const files = [];
    for (const layer of layerNames) {
        const dir = path.join(frameworkRoot, layer);
        if (!fs.existsSync(dir)) continue;
        (function walk(current) {
            let entries = [];
            try {
                entries = fs.readdirSync(current, { withFileTypes: true });
            } catch (error) {
                return;
            }
            for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
                const full = path.join(current, entry.name);
                if (entry.isDirectory()) walk(full);
                else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'README.md')
                    files.push(full);
            }
        })(dir);
    }
    return files;
}

function relativeToLayer(frameworkRoot, file) {
    return path.relative(frameworkRoot, file).split(path.sep).join('/');
}

function renderInstructions({ title, intro, sources, frameworkRoot, applyTo }) {
    const lines = [
        '---',
        `name: ${title}`,
        `description: ${intro}`,
        ...(applyTo ? [`applyTo: ${JSON.stringify(applyTo)}`] : []),
        ...(sources.length ? [`# ${MARKER}`] : []),
        '---',
        '',
        `# ${title}`,
        '',
        intro,
        '',
    ];
    if (!sources.length) {
        lines.push('> No framework sources were resolved for this installation.', '');
        return lines.join('\n');
    }
    lines.push('## Framework documents', '');
    for (const source of sources) {
        lines.push(`- ${source}`);
    }
    lines.push('', 'Read the documents above before implementing, and keep their constraints.', '');
    return lines.join('\n');
}

function renderSkill({ name, description, frameworkRoot, scope }) {
    return [
        '---',
        `name: ${name}`,
        `description: ${description}`,
        `# ${MARKER}`,
        '---',
        '',
        `# FAIF (${scope})`,
        '',
        'FAIF is the execution and quality-control layer for this project. Do not load the whole framework.',
        '',
        '## Mandatory task lifecycle',
        '',
        'Task → Task Model → Repository Intelligence → Context Engine → Router → Persona/Skills → Implement → Verify → Judge/Rework → Memory',
        '',
        '## How to use this skill',
        '',
        '1. Identify which part of the task you are performing (rules, skills, workflows, standards, personas, policies).',
        '2. Load only the documents relevant to that part; the full catalog is large and is not loaded wholesale.',
        '3. Apply the document constraints, then verify the result with the FAIF verification gate.',
        '',
        '## Completion gate',
        '',
        'Run FAIF verification after implementation. A deterministic FAIL is authoritative and cannot be overridden by an LLM Judge.',
        '',
        `Canonical framework: ${frameworkRoot}`,
        '',
    ].join('\n');
}

function buildArtifactContents(level, artifact, { frameworkRoot, project }) {
    if (artifact.id === 'personal-instructions' || artifact.id === 'repo-instructions') {
        const layers =
            level === 'global'
                ? ['policies', 'rules', 'workflows']
                : ['policies', 'rules', 'workflows'];
        const sources = listSources(frameworkRoot, layers);
        return renderInstructions({
            title: level === 'global' ? 'FAIF baseline (global)' : 'FAIF baseline (project)',
            intro: 'FAIF engineering rules, policies and workflows apply to this project. Treat them as binding constraints before writing code.',
            sources,
            frameworkRoot,
        });
    }
    if (artifact.id === 'project-instructions') {
        const sources = listSources(frameworkRoot, [
            'policies',
            'rules',
            'workflows',
            'standards',
            'personas',
            'playbooks',
            'checklists',
            'commands',
            'triggers',
        ]);
        return renderInstructions({
            title: 'FAIF framework documents (project)',
            intro: 'FAIF framework documents that apply to this repository.',
            sources,
            frameworkRoot,
            applyTo: '**',
        });
    }
    if (artifact.id === 'global-skills' || artifact.id === 'project-skills') {
        return renderSkill({
            name: 'faif',
            description:
                'FAIF framework rules, skills and standards. Use when planning, implementing, reviewing or verifying frontend work that must follow the project engineering contract.',
            frameworkRoot,
            scope: level,
        });
    }
    return null; // faif-agent is produced by adapter-runtime.js, not here
}

// Write exactly the artifacts of one level. Idempotent: identical content is left
// untouched. Foreign files are never modified.
function installLevel(level, options = {}) {
    const frameworkRoot = path.resolve(options.frameworkRoot || path.join(__dirname, '..'));
    const project = projectRootOf(options.project || options.base || process.cwd());
    const base = level === 'global' ? { env: options.env, base: project } : { base: project };
    const results = [];

    for (const artifact of artifactsFor(level)) {
        const file = artifactPath(level, artifact, base);
        const content = buildArtifactContents(level, artifact, { frameworkRoot, project });
        if (content === null) {
            results.push({
                id: artifact.id,
                relativePath: artifact.relativePath,
                path: file,
                action: 'delegated',
            });
            continue;
        }
        const current = readArtifact(level, artifact, base);
        if (current.exists && !current.managed) {
            results.push({
                id: artifact.id,
                relativePath: artifact.relativePath,
                path: file,
                action: 'skipped-foreign',
                reason: 'the file exists and is not FAIF-managed; FAIF never overwrites hand-written Copilot configuration',
            });
            continue;
        }
        let currentContent = null;
        if (current.exists && current.readable) {
            try {
                currentContent = fs.readFileSync(file, 'utf8');
            } catch (error) {
                currentContent = null;
            }
        }
        // Idempotency: byte-identical content is left untouched, so a reinstall does not
        // rewrite files and doctor stays green.
        if (current.exists && currentContent === content) {
            results.push({
                id: artifact.id,
                relativePath: artifact.relativePath,
                path: file,
                action: 'unchanged',
            });
            continue;
        }
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, content, 'utf8');
        results.push({
            id: artifact.id,
            relativePath: artifact.relativePath,
            path: file,
            action: current.exists ? 'updated' : 'created',
        });
    }
    return { level, root: resolveRoot(level, base), results };
}

function writeStamp(level, options = {}) {
    const frameworkRoot = path.resolve(options.frameworkRoot || path.join(__dirname, '..'));
    const project = projectRootOf(options.project || options.base || process.cwd());
    const base = level === 'global' ? { env: options.env, base: project } : { base: project };
    const report = inspect(level, base);
    const pkg = JSON.parse(fs.readFileSync(path.join(frameworkRoot, 'package.json'), 'utf8'));
    const stamp = {
        marker: MARKER,
        framework: pkg.version,
        level,
        root: report.root,
        installedAt: new Date().toISOString(),
        status: report.status,
        autoLoadedConfirmed: report.autoLoadedConfirmed,
        artifacts: report.artifacts.map((entry) => ({
            id: entry.id,
            relativePath: entry.relativePath,
            autoLoaded: entry.autoLoaded,
            discovery: entry.discovery,
        })),
    };
    const file = stampPath(level, base);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(stamp, null, 2) + '\n', 'utf8');
    return { path: file, stamp };
}

function install(options = {}) {
    const scope = options.scope || (options.global ? 'global' : 'project');
    const levels = scope === 'both' ? ['global', 'project'] : [scope];
    const out = [];
    for (const level of levels) {
        out.push(installLevel(level, options));
        out.push(writeStamp(level, options));
    }
    return { scope, levels: out };
}

module.exports = {
    ARTIFACTS,
    MARKER,
    STAMP_FILE,
    defaultCopilotHome,
    artifactsFor,
    levelFor,
    resolveRoot,
    artifactPath,
    inspect,
    readStamp,
    stampPath,
    install,
    installLevel,
    writeStamp,
    buildArtifactContents,
    listSources,
    renderInstructions,
    renderSkill,
};

if (require.main === module) {
    const global = process.argv.includes('--global');
    const level = process.argv.includes('--project') ? 'project' : global ? 'global' : 'project';
    const report = inspect(level, { base: process.cwd() });
    console.log(JSON.stringify(report, null, 2));
}
