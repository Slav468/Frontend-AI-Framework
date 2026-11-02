#!/usr/bin/env node
// runtime-payload.js — reproducible runtime payload closure.
//
// An installed host must be able to *run* its runtime, which means shipping the
// transitive `require('./x')` closure of the runtime entrypoints — not a
// hand-maintained list that silently rots (the previous payload shipped 24 files
// while the scripts actually required 60).
//
// Pipeline:
//
//   entrypoints → direct requires → transitive requires → payload
//                + child-process script edges
//                + config files referenced by the closure
//
// Two edge kinds, because FAIF reaches a sibling entrypoint in two ways:
//
//   require('./x')      — in-process, resolved by the module system
//   runJson(…)          — out-of-process: a local helper spawns
//                         `node <runtime-root>/scripts/<name>.js` and parses its JSON
//
// The second kind was invisible to the scanner, so `context-engine.js` was in the
// payload only because a human listed it — and so were the two scripts *it* spawns
// plus the three it requires. See `childProcessScripts`.
//
// Known limitation, shared with the `require` scan: this is a textual scan, so a
// commented-out `require`/spawn of a sibling is followed like a live one. Comments
// in this module therefore never spell a call with a literal `.js` argument.
//
// Documented exceptions (dynamic references that a static scan cannot follow):
//   - `config/agents/*.config.json` — agent ids are resolved at runtime, so the
//     whole (small, fixed) directory is included;
//   - `config/*.json` is discovered from `path.join(ROOT, "config", "<file>")`
//     shapes; a config read through an aliased variable is reported as `unknown`
//     so a test can fail instead of the host breaking at runtime.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// The Runtime Core: the programs a host must be able to execute to complete the
// mandatory lifecycle
//
//   Task → Context → Router → Agent Adapter → Verification → Rework → Evidence
//
// This is an architectural contract, not a size target, and it is deliberately
// narrower than ENTRYPOINTS. Determined from actual runtime usage:
//
//   runtime.js            the orchestrator; the command every adapter README
//                         documents the host running
//   host-agent-adapter.js the host-agent bridge (docs/AGENT-ADAPTER-CONTRACT.md);
//                         the implement/rework commands are built around it
//   context-engine.js     the Context stage, executed as a child process by
//                         `runJson` rather than required — a dependency the
//                         require-closure cannot see
//
// The core is a superset check, not a filter: nothing is removed from the
// payload. `coreScripts()` answers "what does the mandatory lifecycle actually
// need?", which is what makes the boundary observable and testable.
const CORE_ENTRYPOINTS = ['runtime.js', 'host-agent-adapter.js', 'context-engine.js'];

// The three tiers of a shipped script, in dependency order:
//
//   CORE_ENTRYPOINTS     mandatory: everything the lifecycle above needs
//   OPTIONAL_ENTRYPOINTS host capabilities the bootstrap or a host command may
//                        invoke, but that the lifecycle itself never touches
//   not listed here      framework-repo / operator tooling (npm scripts, CI gates)
//
// Optional modules are shipped so no host loses a documented capability; what this
// split buys is that "mandatory" is a provable set instead of an assumption. A
// host that wants only the mandatory closure can read it from `plan().core` —
// installing exactly that is the separate lite-host task.
const OPTIONAL_ENTRYPOINTS = [
    'agent-executor.js', // named by the host bootstrap: the execution bridge
    'feedback-command.js', // named by the bootstrap: framework-level operations
    'feedback-store.js', // store behind feedback-command
    'memory.js', // knowledge store read by regression/learning
    'rework-loop.js', // standalone rework CLI (the runtime reworks inline)
    'report-gap.js', // the /report-gap host command
];

// `dependency-guardrail.js` is deliberately absent from both lists: it backs
// `npm run verify:dependencies` in the framework repository and is referenced by
// no bootstrap instruction, host command or runtime module. Shipping it to every
// host handed the host a policy gate it never invokes.
const ENTRYPOINTS = [
    ...CORE_ENTRYPOINTS,
    ...OPTIONAL_ENTRYPOINTS,
    'repo-intel.js',
    'conventions.js',
    'dependency-intel.js',
    'constraints.js',
    'self-review.js',
    'learning-loop.js',
    'regression.js',
    'experiment.js',
    'evidence.js',
    'replication.js',
    'validation-intel.js',
    'verification.js',
    'verification-judge.js',
    'impact.js',
    'risk.js',
    'version-resolver.js',
    'agent-paths.js',
];

const REQUIRE_LOCAL = /require\(['"]\.\/([^'"]+)['"]\)/g;
// Config is read two ways: `fs.readFileSync(path.join(ROOT, 'config', 'x.json'))`
// and `require('../config/x.json')`. The first hides the file name behind
// variables, the second embeds it in a path, so both are matched and the
// existence check under config/ is the only filter — over-approximating costs
// one extra file, missing one breaks the installed host at runtime.
const JSON_LITERAL = /['"]([^'"]+\.json)['"]/g;
const REQUIRE_CONFIG_PATH = /require\(['"][^'"]*config\/([^'"]+\.json)['"]\)/g;
// Not every `config` is a framework config the runtime must ship. A read belongs
// to one of three shapes, and only the first two are install payload:
//   <framework>/config/*.json         → payload.configs
//   <framework>/config/agents/*.json  → payload.agentConfigs (the whole fixed set)
//   <project>/.faif/config/*.json     → host-owned, created in the consumer project
// A host-owned read is not a missing dependency — the file is never shipped and
// must not be, or a host would receive someone else's project config. These two
// patterns name those shapes so the scan can classify a read instead of guessing,
// and so a host-only read can never widen a lite payload.
const HOST_CONFIG_JOIN = /\.faif['"]\s*,\s*['"]config['"]/g;
const AGENT_CONFIG_JOIN = /['"]config['"]\s*,\s*['"]agents['"]/g;
// `<project>/.faif/config/agents/<id>.config.json` matches both shapes above. It is
// host-owned (the consumer project's copy, never shipped), so it is counted once,
// as a host read, and discounted from the agent count instead of being counted
// twice — otherwise a host read would be credited as a shipped agent config.
const HOST_AGENT_JOIN = /\.faif['"]\s*,\s*['"]config['"]\s*,\s*['"]agents['"]/g;

// ---------------------------------------------- child-process (script) edges
//
// FAIF runs a sibling entrypoint out-of-process: a small local helper builds
// `node <runtime-root>/scripts/<name>.js …` and parses its JSON. Two resolution
// shapes are in use today and both are covered without naming either file or
// agent:
//
//   runtime.js        spawnSync(process.execPath, [path.join(ROOT,'scripts',script), …])
//   context-engine.js spawnSync(process.execPath, [agentPaths.resolveRuntimeScript(script), …])
//
// A helper is recognised structurally: a declared function whose parameters are
// referenced inside the argument list of a spawn call. That keeps the rule
// general — a future `runStage(…)` is discovered with no code change — and
// agent-agnostic: nothing here branches on an agent id.
const FUNCTION_DECL = /function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*\{/g;
const SPAWN_CALL = /\b(?:spawnSync|spawn|execFileSync|execFile|execSync|fork)\s*\(/g;
// Direct shape, no helper: spawnSync(process.execPath, [ … ]) where the first argv
// element is a script literal. Kept narrow — a flag or `-e` snippet is not a script.
const EXEC_PATH_SCRIPT =
    /\b(?:spawnSync|spawn|execFileSync|execFile)\s*\(\s*process\.execPath\s*,\s*\[\s*['"]([^'"]+\.js)['"]/g;

// Text of a balanced `( … )` group whose opening paren is at or after `from`,
// or null when unbalanced. Locating the delimiter instead of assuming its exact
// offset keeps these helpers independent of the caller's match arithmetic.
function balancedGroup(source, from, open = '(', close = ')') {
    const start = source.indexOf(open, from);
    if (start < 0) return null;
    let depth = 0;
    for (let i = start; i < source.length; i += 1) {
        const ch = source[i];
        if (ch === open) depth += 1;
        else if (ch === close) {
            depth -= 1;
            if (depth === 0) return source.slice(start + 1, i);
        }
    }
    return null;
}

// Body of a `{ … }` block whose opening brace is at or after `from`.
function blockBody(source, from) {
    const start = source.indexOf('{', from);
    if (start < 0) return null;
    let depth = 0;
    for (let i = start; i < source.length; i += 1) {
        const ch = source[i];
        if (ch === '{') depth += 1;
        else if (ch === '}') {
            depth -= 1;
            if (depth === 0) return source.slice(start + 1, i);
        }
    }
    return null;
}

// Only a bare sibling file name is a legal edge: no path separators, no traversal,
// so nothing here can introduce a cwd-dependent or absolute machine path.
function siblingScriptName(value) {
    if (typeof value !== 'string') return null;
    if (!value.endsWith('.js') || /[\\/]/.test(value) || value.includes('..')) return null;
    return value;
}

// Helpers that spawn one of their own parameters, i.e. script executors.
function scriptExecutors(source) {
    const found = [];
    for (const match of source.matchAll(FUNCTION_DECL)) {
        // FUNCTION_DECL and SPAWN_CALL both end with their delimiter, so the
        // delimiter sits at the last offset of the match.
        const body = blockBody(source, match.index + match[0].length - 1);
        if (body === null) continue;
        const params = match[2]
            .split(',')
            .map((p) => p.trim())
            .filter((p) => /^[A-Za-z_$][\w$]*$/.test(p));
        if (!params.length) continue;
        for (const spawn of body.matchAll(SPAWN_CALL)) {
            const args = balancedGroup(body, spawn.index + spawn[0].length - 1);
            if (args === null) continue;
            const used = params.filter((p) => new RegExp(`\\b${p}\\b`).test(args));
            if (used.length && !found.some((f) => f.name === match[1]))
                found.push({ name: match[1] });
        }
    }
    return found;
}

// Sibling scripts this module executes as child processes.
function childProcessScripts(source) {
    const edges = new Set();
    for (const helper of scriptExecutors(source)) {
        const call = new RegExp(`\\b${helper.name}\\(\\s*['"]([^'"]+)['"]`, 'g');
        for (const match of source.matchAll(call)) {
            const name = siblingScriptName(match[1]);
            if (name) edges.add(name);
        }
    }
    for (const match of source.matchAll(EXEC_PATH_SCRIPT)) {
        const name = siblingScriptName(match[1]);
        if (name) edges.add(name);
    }
    return [...edges].sort();
}

function readSource(file) {
    try {
        return fs.readFileSync(file, 'utf8');
    } catch (err) {
        return null;
    }
}

// Transitive closure over relative requires AND child-process script edges,
// starting from the entrypoints. Both edge kinds resolve to a bare file name
// under `<root>/scripts`, so one queue serves them.
function scriptClosure(root, entrypoints = ENTRYPOINTS) {
    const included = new Set();
    const missing = new Set();
    const queue = [...entrypoints];
    while (queue.length) {
        const name = queue.shift();
        if (included.has(name)) continue;
        if (!fs.existsSync(path.join(root, 'scripts', name))) {
            missing.add(name);
            continue;
        }
        included.add(name);
        const source = readSource(path.join(root, 'scripts', name)) || '';
        for (const match of source.matchAll(REQUIRE_LOCAL)) {
            const dep = match[1].endsWith('.js') ? match[1] : `${match[1]}.js`;
            if (!included.has(dep)) queue.push(dep);
        }
        // out-of-process siblings: a runJson-style helper call, and the direct
        // execPath + argv-literal shape
        for (const dep of childProcessScripts(source)) {
            if (!included.has(dep)) queue.push(dep);
        }
    }
    return { scripts: [...included].sort(), missing: [...missing].sort() };
}

// The Runtime Core closure: what the mandatory lifecycle needs, derived — not a
// hand-written list. `coreMissing` is what a test asserts stays empty.
function coreScripts(root = ROOT, entrypoints = CORE_ENTRYPOINTS) {
    return scriptClosure(root, entrypoints);
}

// Config files referenced by the closure, plus the agent-config directory.
function configClosure(root, scripts) {
    const configs = new Set();
    const unknownConfigReads = [];
    const classes = { framework: 0, agent: 0, host: 0 };
    // Resolved before the scan so an agent-config read is credited only when the
    // agent-config closure actually exists. Crediting it blindly would hide a repo
    // that lost config/agents/ — the exact failure this scan exists to catch.
    const agentsDir = path.join(root, 'config', 'agents');
    const agentConfigs = fs.existsSync(agentsDir)
        ? fs
              .readdirSync(agentsDir)
              .filter((f) => f.endsWith('.json'))
              .map((f) => path.join('agents', f))
        : [];
    for (const name of scripts) {
        const source = readSource(path.join(root, 'scripts', name));
        if (source === null) continue;
        let matched = 0;
        const seen = new Set();
        for (const match of source.matchAll(JSON_LITERAL)) seen.add(path.posix.basename(match[1]));
        for (const match of source.matchAll(REQUIRE_CONFIG_PATH)) seen.add(match[1]);
        for (const file of seen) {
            if (fs.existsSync(path.join(root, 'config', file))) {
                configs.add(file);
                matched += 1;
            }
        }
        // Classify every `config` reference by the shape it resolves to. Only a
        // framework-shaped reference is a dependency this install must satisfy; a
        // `config` count left over here is a real gap, not a known shape.
        const configReads = (source.match(/['"]config['"]/g) || []).length;
        const hostReads = (source.match(HOST_CONFIG_JOIN) || []).length;
        const hostAgentReads = (source.match(HOST_AGENT_JOIN) || []).length;
        const agentReads =
            agentConfigs.length > 0
                ? Math.max(0, (source.match(AGENT_CONFIG_JOIN) || []).length - hostAgentReads)
                : 0;
        const frameworkReads = Math.max(0, configReads - hostReads - agentReads);
        classes.framework += frameworkReads;
        classes.agent += agentReads;
        classes.host += hostReads;
        if (frameworkReads > 0 && matched === 0) {
            unknownConfigReads.push({
                script: name,
                configReferences: configReads,
                frameworkReferences: frameworkReads,
            });
        }
    }
    return {
        configs: [...configs].sort(),
        agentConfigs: agentConfigs.sort(),
        unknownConfigReads: unknownConfigReads,
        configReads: classes,
    };
}

function plan(root = ROOT, entrypoints = ENTRYPOINTS) {
    const closure = scriptClosure(root, entrypoints);
    const configs = configClosure(root, closure.scripts);
    const core = scriptClosure(root, CORE_ENTRYPOINTS);
    const coreSet = new Set(core.scripts);
    // A lite host installs this closure, so its config closure must be derived from
    // it — not inherited from the full payload, which would quietly ship configs the
    // lite host has no code for.
    const coreConfigs = configClosure(root, core.scripts);
    return {
        entrypoints: [...entrypoints].sort(),
        scripts: closure.scripts,
        missingScripts: closure.missing,
        configs: configs.configs,
        agentConfigs: configs.agentConfigs,
        unknownConfigReads: configs.unknownConfigReads,
        // how the payload's `config` references resolved: framework (shipped above),
        // agent (shipped via agentConfigs), host (owned by the consumer project and
        // deliberately never shipped). Reported so a host-only read stays visible
        // instead of being quietly absorbed.
        configReads: configs.configReads,
        // The Runtime Core, reported alongside the payload. It is a subset by
        // construction and a diagnostic by intent: it never filters the payload.
        core: {
            entrypoints: [...CORE_ENTRYPOINTS].sort(),
            scripts: core.scripts,
            missingScripts: core.missing,
            // what a lite host must also receive, derived from the same closure
            configs: coreConfigs.configs,
            agentConfigs: coreConfigs.agentConfigs,
            unknownConfigReads: coreConfigs.unknownConfigReads,
            configReads: coreConfigs.configReads,
        },
        // Host capabilities that ship with the runtime but are not part of the
        // lifecycle. Reported so a host (or the future lite-host install) can tell
        // "what I must have" from "what I may use".
        optional: {
            entrypoints: [...OPTIONAL_ENTRYPOINTS].sort(),
            scripts: closure.scripts.filter((name) => !coreSet.has(name)).sort(),
        },
    };
}

function main() {
    const result = plan();
    console.log(JSON.stringify(result, null, 2));
    if (result.missingScripts.length > 0) {
        console.error('missing scripts: ' + result.missingScripts.join(', '));
        process.exit(1);
    }
    if (result.core.missingScripts.length > 0) {
        console.error('missing runtime core scripts: ' + result.core.missingScripts.join(', '));
        process.exit(1);
    }
}

if (require.main === module) main();

module.exports = {
    ENTRYPOINTS,
    CORE_ENTRYPOINTS,
    OPTIONAL_ENTRYPOINTS,
    plan,
    scriptClosure,
    coreScripts,
    configClosure,
    childProcessScripts,
    ROOT,
};
