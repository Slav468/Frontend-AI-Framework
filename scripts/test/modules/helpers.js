// scripts/test/modules/helpers.js
// Shared test helpers extracted from scripts/test/run-tests.js.
// Zero-dependency, built on Node's built-in `node:test`.

const { spawnSync, spawn, execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

// Adjust paths for modules/ location: __dirname = .../scripts/test/modules
const ROOT = path.resolve(__dirname, '..', '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const node = process.execPath;

function git(args, opts = {}) {
    return spawnSync('git', args, { encoding: 'utf8', ...opts });
}

function run(script, args = [], opts = {}) {
    // Normalize: allow passing opts object as second arg without args array
    if (args && !Array.isArray(args)) {
        opts = args;
        args = [];
    }
    const argsArray = Array.isArray(args) ? args : [];
    // Use fixture copy from tmp when cwd is set, so __dirname inside the script
    // resolves to the fixture root instead of the real repo scripts/ directory.
    let scriptPath = path.join(SCRIPTS, script);
    if (opts.cwd && fs.existsSync(path.join(opts.cwd, 'scripts', script))) {
        scriptPath = path.join(opts.cwd, 'scripts', script);
    }
    return spawnSync(node, [scriptPath, ...argsArray], {
        cwd: opts.cwd || ROOT,
        encoding: 'utf8',
        input: opts.input,
        env: opts.env || process.env,
    });
}

function runServer(script, env = {}) {
    const child = spawn(node, [path.join(SCRIPTS, script)], {
        detached: true,
        stdio: 'ignore',
        cwd: ROOT,
        env: { ...process.env, ...env },
    });
    child.unref();
    return child;
}

function httpGet(url) {
    return new Promise((resolve, reject) => {
        http.get(url, (res) => {
            let data = '';
            res.on('data', (chunk) => (data += chunk));
            res.on('end', () => resolve({ status: res.statusCode, body: data }));
        }).on('error', reject);
    });
}

function makeTmp() {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'faif-tests-'));
}

// Copy a validator into <tmp>/scripts/ so its __dirname-based root resolves
// to the fixture instead of the real repo.
function fixtureScript(tmp, script) {
    fs.mkdirSync(path.join(tmp, 'scripts'), { recursive: true });
    const dest = path.join(tmp, 'scripts', script);
    fs.copyFileSync(path.join(SCRIPTS, script), dest);
    copyScriptDeps(tmp, script);
    return dest;
}

// Copy whatever the script requires from scripts/ alongside it.
function copyScriptDeps(tmp, script, seen) {
    const visited = seen || new Set();
    const file = path.join(SCRIPTS, script);
    if (visited.has(file) || fs.existsSync(file) === false) return;
    visited.add(file);
    const text = fs.readFileSync(file, 'utf8');
    const re = /require\((["'])(\.\/[^"']+)\1\)/g;
    let m;
    while ((m = re.exec(text)) !== null) {
        const dep = m[2].replace(/^\.\//, '');
        const candidates = [dep, dep + '.js', path.join(dep, 'index.js')];
        const found = candidates.find((c) => fs.existsSync(path.join(SCRIPTS, c)));
        if (!found) continue;
        fs.mkdirSync(path.dirname(path.join(tmp, 'scripts', found)), {
            recursive: true,
        });
        fs.copyFileSync(path.join(SCRIPTS, found), path.join(tmp, 'scripts', found));
        copyScriptDeps(tmp, found, visited);
    }
}

// Create a minimal fixture root for mdcheck/linkcheck tests that need
// the scanned subdirectories plus README.md/CHANGELOG.md.
function initMdFixture(tmp) {
    fs.mkdirSync(path.join(tmp, 'skills'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'README.md'), '# Fixture\n');
    fs.writeFileSync(path.join(tmp, 'CHANGELOG.md'), '# Changelog\n');
}

// A per-project install still exports skills to the agent home (~/.cline) and
// prunes stale skill dirs there; point HOME/USERPROFILE at a throwaway dir so
// tests never read or mutate the developer's real agent home. CLINE_HOME is
// not usable here: resolveAgentHome() prefers it over the per-project target.
function isolatedHomeEnv(tmp) {
    const home = path.join(tmp, 'home');
    return { ...process.env, HOME: home, USERPROFILE: home };
}

function releaseFixture(sections) {
    const tmp = makeTmp();
    fs.writeFileSync(path.join(tmp, 'CHANGELOG.md'), '# Changelog\n' + sections.join('\n'));
    return tmp;
}

module.exports = {
    assert,
    fs,
    http,
    os,
    path,
    test,
    ROOT,
    SCRIPTS,
    node,
    spawnSync,
    spawn,
    git,
    run,
    runServer,
    httpGet,
    makeTmp,
    fixtureScript,
    copyScriptDeps,
    initMdFixture,
    isolatedHomeEnv,
    releaseFixture,
};
