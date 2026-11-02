// lib.js — programmatic API over the framework tooling (roadmap v1.4).
//
// External tools (CI jobs, editors, dashboards) can require this module
// instead of parsing CLI output. Every validator function returns a plain
// result object; catalog functions return data. No function writes to the
// repo unless explicitly asked (staleness --trend, install).
//
// Usage:
//   const lib = require("./scripts/lib.js");
//   const r = lib.validate.count();          // { ok, code, stdout, stderr }
//   const s = lib.catalog.summary();         // { name, version, counts }
//   const e = lib.catalog.evals();           // { releaseDate, rows }
//   lib.install.agents();                    // ["cline", "claude", ...]
//
// CLI behavior of the underlying scripts is unchanged — this module spawns
// them, so exit codes and output stay the single source of truth.

const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const { analyze, renderTrend } = require('./evals-staleness');
const { buildReport } = require('./verification');

const ROOT = path.resolve(__dirname, '..');

/** Run a repo script with node and capture status/output. */
function runScript(script, args = [], opts = {}) {
    const r = spawnSync(process.execPath, [path.join(__dirname, script), ...args], {
        encoding: 'utf8',
        cwd: opts.cwd || ROOT,
    });
    return {
        ok: r.status === 0,
        code: r.status,
        stdout: (r.stdout || '').trim(),
        stderr: (r.stderr || '').trim(),
    };
}

// --- validate: thin wrappers over the repo validators -----------------------

const validate = {
    mdcheck: (root) => runScript('mdcheck.js', root ? [root] : []),
    fmcheck: (root) => runScript('fmcheck.js', root ? [root] : []),
    yamlcheck: (root) => runScript('yamlcheck.js', root ? [root] : []),
    simcheck: (root) => runScript('simcheck.js', root ? [root] : []),
    linkcheck: (root) => runScript('linkcheck.js', root ? [root] : []),
    refscheck: (root, layer = 'root') => runScript('refscheck.js', [root || '.', layer]),
    coverage: (root) => runScript('coverage.js', ['--check', ...(root ? [root] : [])]),
    count: () => runScript('count.js', ['--check']),
    usageSync: () => runScript('usage-sync-check.js', []),
    evals: () => runScript('evals-check.js', []),
    staleness: (opts = {}) => {
        const a = [];
        if (opts.root) a.push(opts.root);
        if (opts.strict) a.push('--strict');
        if (opts.trend) a.push('--trend');
        if (opts.maxAgeDays != null) a.push(`--max-age-days=${opts.maxAgeDays}`);
        return runScript('evals-staleness.js', a);
    },
    /** Run every validator, in the same order as `npm run validate`. */
    all: () => {
        const steps = {
            mdcheck: () => validate.mdcheck(),
            fmcheck: () => validate.fmcheck(),
            refscheck: () => validate.refscheck(),
            yamlcheck: () => validate.yamlcheck(),
            simcheck: () => validate.simcheck(),
            linkcheck: () => validate.linkcheck(),
            coverage: () => validate.coverage(),
            count: () => validate.count(),
            usageSync: () => validate.usageSync(),
            evals: () => validate.evals(),
            staleness: () => validate.staleness(),
        };
        const results = {};
        for (const [name, fn] of Object.entries(steps)) results[name] = fn();
        return {
            ok: Object.values(results).every((r) => r.ok),
            results,
        };
    },
};

const verification = {
    run: (root, task, opts = {}) =>
        buildReport(path.resolve(root || process.cwd()), task || null, {
            noRun: !!opts.noRun,
            maxFiles: opts.maxFiles || 12,
        }),
};

// --- catalog: read-only data about the framework ----------------------------

const catalog = {
    /** Manifest summary: name, version and per-layer file counts. */
    summary(root = ROOT) {
        const m = JSON.parse(fs.readFileSync(path.join(root, 'MANIFEST.json'), 'utf8'));
        return { name: m.name, version: m.version, counts: m.content };
    },
    /** Eval-result freshness rows (same data as evals-staleness report). */
    evals(root = ROOT) {
        return analyze(root);
    },
    /** Rendered markdown trend table (without writing TREND.md). */
    trendMarkdown(root = ROOT) {
        return renderTrend(root, analyze(root));
    },
};

// --- install: programmatic access to the installer --------------------------

const install = {
    /** Known agent adapters (keys of agent-paths AGENTS). */
    agents() {
        return Object.keys(require('./agent-paths').AGENTS);
    },
    /**
     * Install the framework into an agent adapter layout.
     * Returns the spawn result; note this DOES write to the target.
     */
    installAgent(adapter, opts = {}) {
        const args = [adapter];
        if (opts.target) args.push(opts.target);
        if (opts.global) args.push('--global');
        return runScript('install-agent.js', args);
    },
};

module.exports = { validate, verification, catalog, install, runScript, ROOT };
