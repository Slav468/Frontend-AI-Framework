// agent-paths.js — cross-platform path resolution for all supported AI agents.
//
// Adapter identity (ids, display names, env overrides, default homes, adapter
// roots) lives in `adapter-registry.js`. The AGENTS table below is a derived
// view of it, kept because callers destructure this shape. To add an adapter,
// edit the registry, not this file.
//
// Priority order (highest first):
//   1. CLI argument (--global)
//   2. ENV variable (CLINE_HOME, CLAUDE_HOME, etc.)
//   3. Platform-specific default
//   4. Hardcoded fallback
//
// Usage:
//
//   const { resolveAgentHome, AGENTS } = require("./agent-paths");
//   const home = resolveAgentHome("cline");           // respects ENV + CLI
//   const home = resolveAgentHome("cline", { global: true });  // force global
//   const home = resolveAgentHome("cline", { cwd: "/my/project" });  // per-project

const fs = require('fs');
const path = require('path');
const adapterRegistry = require('./adapter-registry');

// ——— Registry (derived view of adapter-registry.js) ———

const AGENTS = adapterRegistry.agentsView();

// ─── CLI argument parser ───────────────────────────────────────────────────────
// Parses argv for global/cwd flags, returns { global, cwd, positional }.

function parseArgs(argv) {
    const result = { global: false, cwd: null, mode: null, positional: [] };
    const args = argv.slice(2); // skip node + script
    for (const arg of args) {
        if (arg === '--global' || arg === '-g') {
            result.global = true;
        } else if (arg === '--cwd') {
            // next arg is path
        } else if (arg.startsWith('--cwd=')) {
            result.cwd = arg.slice(6);
        } else if (arg.startsWith('--mode=')) {
            // explicit install profile; validated by the installer, never inferred
            result.mode = arg.slice(7);
        } else if (!arg.startsWith('-')) {
            result.positional.push(arg);
        }
    }
    return result;
}

// ─── Main resolver ─────────────────────────────────────────────────────────────

/**
 * Resolve the agent home directory.
 *
 * @param {string} agent  - agent key (e.g. "cline")
 * @param {object} opts   - { global, cwd }
 *   global: true  → force global (agent home), ignore cwd
 *   global: false  → force per-project (cwd/.cline)
 *   cwd: <path>   → use this as project dir for per-project installs
 * @returns {string} absolute path
 */
function resolveAgentHome(agent, opts = {}) {
    const cfg = AGENTS[agent];
    if (!cfg) {
        throw new Error(`unknown agent: ${agent}. Known: ${Object.keys(AGENTS).join(', ')}`);
    }

    const { global = false, cwd = process.cwd() } = opts;

    // Global scope may be redirected with the agent HOME environment variable.
    // Project scope must remain anchored to the requested project: otherwise a
    // process-level CLINE_HOME would accidentally turn a project install into a
    // global install. This distinction is essential for reproducible multi-project
    // setup and for `--both`.
    if (global) {
        const envPath = process.env[cfg.env];
        return envPath ? path.resolve(envPath) : cfg.default();
    }

    // Per-project → cwd / agent-root. The project path is authoritative.
    return path.resolve(cwd, cfg.adapterRoot);
}

/**
 * Resolve the skills output directory for an agent.
 * For Cline: ~/.cline/skills (not ~/.cline/.cline/skills)
 * For others: <home>/skills or <home>/<adapter-root>/skills
 */
function resolveSkillsDir(agent, opts = {}) {
    const home = resolveAgentHome(agent, opts);
    const cfg = AGENTS[agent];

    if (agent === 'cline' || agent === 'claude' || agent === 'cursor') {
        // These agents read skills directly from home/skills
        return path.join(home, 'skills');
    }

    // Others: skills inside the adapter root
    return path.join(home, 'skills');
}

/**
 * List all supported agent names.
 */
function listAgents() {
    return Object.entries(AGENTS).map(([key, cfg]) => ({
        key,
        name: cfg.name,
        env: cfg.env,
        default: cfg.default(),
        skillsDir:
            key === 'cline' || key === 'claude' || key === 'cursor'
                ? path.join(cfg.default(), 'skills')
                : path.join(cfg.default(), 'skills'),
    }));
}

// ─── Framework location (canonical FAIF checkout) ─────────────────────────────
// A host must never hardcode an absolute framework path. install-agent records
// a *relative* locator plus package identity in
// <project>/.faif/config/framework-location.json; the canonical checkout is
// resolved at runtime in this order:
//   1. FAIF_ROOT env   — explicit override (developer / CI)
//   2. FAIF_HOME env   — legacy alias used by the feedback flow
//   3. .faif/config/framework-location.json — relative locator, verified
//   4. .faif/config/feedback.json          — legacy locator (pre-location hosts)
//   5. discovery: a sibling of the project whose package.json is FAIF
//   6. null → NOT CONFIGURED (callers degrade; feedback export keeps data)
// Env overrides only require the directory to exist (a host may point at a
// checkout fixture); file locators and discovery are verified by package name.

const FRAMEWORK_PACKAGE = 'frontend-ai-framework';

function frameworkLocationPath(projectRoot) {
    return path.join(path.resolve(projectRoot), '.faif', 'config', 'framework-location.json');
}

function readJsonSafe(file) {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
        return null;
    }
}

function frameworkIdentity(dir) {
    const pkg = readJsonSafe(path.join(dir, 'package.json'));
    if (!pkg || pkg.name !== FRAMEWORK_PACKAGE) return null;
    return { name: pkg.name, version: pkg.version || null };
}

function isFrameworkRoot(dir) {
    return !!dir && fs.existsSync(dir) && frameworkIdentity(dir) !== null;
}

// Relative locator from the host to the framework checkout. Never returns an
// absolute path: hosts stay portable, and relocation is handled by the
// resolver chain instead of a stale hardcoded value.
function relativeFrameworkLocator(projectRoot, frameworkRoot) {
    const rel = path.relative(path.resolve(projectRoot), path.resolve(frameworkRoot));
    if (!rel || path.isAbsolute(rel)) return null;
    return rel.split(path.sep).join('/');
}

function discoverFrameworkNear(projectRoot) {
    const parent = path.dirname(path.resolve(projectRoot));
    // Never "discover" the running checkout itself: a host project is never the
    // framework, and the framework repo must resolve to null (or env/file) —
    // otherwise the repo would silently treat itself as its own neighbour.
    const self = path.resolve(__dirname, '..');
    let entries = [];
    try {
        entries = fs.readdirSync(parent, { withFileTypes: true });
    } catch (err) {
        return null;
    }
    for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const candidate = path.join(parent, entry.name);
        if (path.resolve(candidate) === self) continue;
        if (isFrameworkRoot(candidate)) return candidate;
    }
    return null;
}

function readFrameworkLocation(projectRoot) {
    return readJsonSafe(frameworkLocationPath(projectRoot));
}

function writeFrameworkLocation(projectRoot, data) {
    const file = frameworkLocationPath(projectRoot);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
    return file;
}

function resolveFrameworkRoot(cwd) {
    const project = path.resolve(cwd || process.cwd());
    for (const name of ['FAIF_ROOT', 'FAIF_HOME']) {
        const envPath = process.env[name];
        if (envPath) {
            const resolved = path.resolve(envPath);
            if (fs.existsSync(resolved))
                return { root: resolved, via: 'env:' + name, verified: isFrameworkRoot(resolved) };
        }
    }
    const location = readFrameworkLocation(project);
    const candidates = [];
    if (location && typeof location.root === 'string' && location.root) {
        candidates.push(
            path.isAbsolute(location.root) ? location.root : path.resolve(project, location.root),
        );
    }
    const legacy = readJsonSafe(path.join(project, '.faif', 'config', 'feedback.json'));
    if (legacy && typeof legacy.frameworkRoot === 'string' && legacy.frameworkRoot) {
        candidates.push(legacy.frameworkRoot);
    }
    for (const candidate of candidates) {
        if (isFrameworkRoot(candidate)) {
            return {
                root: candidate,
                via:
                    location && location.root
                        ? 'file:framework-location.json'
                        : 'file:feedback.json(legacy)',
                packageName: (location && location.packageName) || FRAMEWORK_PACKAGE,
                version: (location && location.version) || null,
                gitSha: (location && location.gitSha) || null,
            };
        }
    }
    const discovered = discoverFrameworkNear(project);
    if (discovered) return { root: discovered, via: 'discovery:sibling' };
    return null;
}

// ─── Layout resolution (repository vs installed adapter) ───────────────────
// Two supported layouts, and their roots are NOT the same directory:
//
//   repository:   <framework>/scripts/*.js
//                 <framework>/{triggers,rules,personas,skills,…,config,memory}
//   installed:    <adapter>/runtime/scripts/*.js   +  <adapter>/runtime/config
//                 <adapter>/{triggers,rules,personas,skills,…}
//
// So `path.resolve(__dirname, "..")` means "framework root" in a checkout and
// "runtime root" inside an installed host. Layer content and runtime content
// therefore need two independent roots; guessing one from the other is what
// broke installed hosts (ENOENT …/<adapter>/runtime/triggers).
const LAYER_DIRS = [
    'triggers',
    'rules',
    'policies',
    'skills',
    'standards',
    'personas',
    'workflows',
    'playbooks',
    'checklists',
    'commands',
    'context',
    'memory',
    'examples',
    'templates',
    'profiles',
    'prompts',
];

function countPresent(dir, names) {
    if (!dir) return 0;
    let found = 0;
    for (const name of names) {
        try {
            if (fs.existsSync(path.join(dir, name))) found += 1;
        } catch (err) {
            // unreadable candidate simply does not contribute
        }
    }
    return found;
}

const layoutCache = new Map();

// Locate <project>/.agent for an installed host.
//
// Two structural facts replace a "walk N levels up" heuristic, which was wrong:
// a bounded walk still reaches a PARENT project when the host sits one level
// down, so a host could silently start reading a neighbour's content.
//
//   1. Only a host qualifies. An installed host's runtime directory is literally
// Deterministic candidate order:
//   1. explicit configuration (env FAIF_LAYER_ROOT or opts.layerRoot)
//   2. project-owned canonical layer root (<project>/.agent)
//   3. installed adapter layer root (the parent of the runtime root)
//   4. repository layer root (the runtime root itself, as in a checkout)
//   5. legacy-compatible fallback (runtime root, flagged as fallback)
//   6. NOT_FOUND — a diagnosable result, never a guess
function resolveLayout(opts = {}) {
    const scriptDir = opts.scriptDir || __dirname;
    const cacheKey = `${scriptDir}|${opts.layerRoot || ''}|${process.env.FAIF_LAYER_ROOT || ''}`;
    if (!opts.noCache && layoutCache.has(cacheKey)) return layoutCache.get(cacheKey);

    const runtimeRoot = opts.runtimeRoot || path.resolve(scriptDir, '..');
    const adapterRoot = path.dirname(runtimeRoot);
    const explicit = opts.layerRoot || process.env.FAIF_LAYER_ROOT || null;

    const candidates = [];
    if (explicit)
        candidates.push({
            via: explicit === process.env.FAIF_LAYER_ROOT ? 'env:FAIF_LAYER_ROOT' : 'explicit',
            layerRoot: path.resolve(explicit),
        });
    // The adapter directory is where the agent's layers actually live. A separate
    // canonical project root was tried and removed: it duplicated the whole tree
    // per project and only changed which of two identical copies won.
    candidates.push({ via: 'adapter-parent-of-runtime', layerRoot: adapterRoot });
    candidates.push({ via: 'repository-root', layerRoot: runtimeRoot });

    let picked = null;
    for (const candidate of candidates) {
        const score = countPresent(candidate.layerRoot, LAYER_DIRS);
        if (score > 0) {
            picked = {
                ...candidate,
                score: score,
                layers: LAYER_DIRS.filter((l) => fs.existsSync(path.join(candidate.layerRoot, l))),
            };
            break;
        }
    }
    if (!picked) {
        const fallbackScore = countPresent(runtimeRoot, LAYER_DIRS);
        const result = {
            layout: fallbackScore > 0 ? 'fallback' : 'not-found',
            layerRoot: fallbackScore > 0 ? runtimeRoot : null,
            runtimeRoot: runtimeRoot,
            layerScore: fallbackScore,
            layers:
                fallbackScore > 0
                    ? LAYER_DIRS.filter((l) => fs.existsSync(path.join(runtimeRoot, l)))
                    : [],
            via: 'legacy-fallback',
            diagnostic:
                fallbackScore > 0
                    ? `no layer directory found; falling back to the runtime root (${runtimeRoot})`
                    : `no framework layer directory found near ${runtimeRoot} (checked ${adapterRoot}, ${runtimeRoot})`,
        };
        if (!opts.noCache) layoutCache.set(cacheKey, result);
        return result;
    }
    const LAYOUT_BY_VIA = {
        'adapter-parent-of-runtime': 'adapter',
    };
    const result = {
        layout: LAYOUT_BY_VIA[picked.via] || 'repository',
        layerRoot: picked.layerRoot,
        runtimeRoot: runtimeRoot,
        layerScore: picked.score,
        layers: picked.layers,
        via: picked.via,
        diagnostic: null,
    };
    if (!opts.noCache) layoutCache.set(cacheKey, result);
    return result;
}

function resolveLayerRoot(opts = {}) {
    return resolveLayout(opts).layerRoot;
}

function resolveLayerPath(layer, opts = {}) {
    const root = resolveLayerRoot(opts);
    return root ? path.join(root, layer) : null;
}

function resolveRuntimeRoot(opts = {}) {
    return resolveLayout(opts).runtimeRoot;
}

function resolveRuntimePath(relative, opts = {}) {
    return path.join(resolveRuntimeRoot(opts), relative);
}

function resolveRuntimeScript(name, opts = {}) {
    return path.join(resolveRuntimeRoot(opts), 'scripts', name);
}

function clearLayoutCache() {
    layoutCache.clear();
}

module.exports = {
    AGENTS,
    resolveAgentHome,
    resolveSkillsDir,
    listAgents,
    parseArgs,
    LAYER_DIRS,
    resolveLayout,
    resolveLayerRoot,
    resolveLayerPath,
    resolveRuntimeRoot,
    resolveRuntimePath,
    resolveRuntimeScript,
    clearLayoutCache,
    FRAMEWORK_PACKAGE,
    frameworkLocationPath,
    frameworkIdentity,
    isFrameworkRoot,
    relativeFrameworkLocator,
    discoverFrameworkNear,
    readFrameworkLocation,
    writeFrameworkLocation,
    resolveFrameworkRoot,
};
