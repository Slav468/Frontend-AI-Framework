// scripts/test/host-layer.test.js — host layer resolution + runtime payload
// closure.
//
// Guarantees locked here:
//   T1  repository layout resolves layers from the checkout root
//   T2  installed adapter layout resolves layers from the adapter root
//   T3  the resolver exposes layer and runtime roots independently
//   T4  a missing layer directory yields a diagnosable result, not a guess
//   T5  the INSTALLED context-engine loads triggers/rules/personas/policies
//   T6  the INSTALLED route-task routes with version awareness
//   T7  the INSTALLED version-resolver detects the host's versions
//   T8  the installed payload is closed over relative requires (no missing deps)
//   T9  clean host: install → layer resolution → context → resolver → routing
//   T10 the repository layout keeps working unchanged
//
// Run: node --test scripts/test/host-layer.test.js

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'scripts');
const node = process.execPath;
const agentPaths = require(path.join(SCRIPTS, 'agent-paths.js'));
const payload = require(path.join(SCRIPTS, 'runtime-payload.js'));
const INSTALL = path.join(SCRIPTS, 'install-agent.js');

function tmpDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// A repository checkout puts scripts/ and the layers side by side.
function repositoryLike() {
    const root = tmpDir('faif-layout-repo-');
    for (const layer of ['triggers', 'rules', 'personas', 'skills', 'config']) {
        fs.mkdirSync(path.join(root, layer), { recursive: true });
    }
    fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
    return root;
}

// An installed host keeps runtime/ (scripts + config) and the layers apart.
function adapterLike() {
    const adapter = tmpDir('faif-layout-adapter-');
    for (const layer of ['triggers', 'rules', 'personas', 'skills', 'context']) {
        fs.mkdirSync(path.join(adapter, layer), { recursive: true });
    }
    fs.mkdirSync(path.join(adapter, 'runtime', 'scripts'), { recursive: true });
    fs.mkdirSync(path.join(adapter, 'runtime', 'config'), { recursive: true });
    return adapter;
}

function installHost(dependencies, resolved, name = 'clean-host') {
    const tmp = tmpDir('faif-layer-');
    const host = path.join(tmp, 'host');
    fs.mkdirSync(host, { recursive: true });
    fs.writeFileSync(
        path.join(host, 'package.json'),
        JSON.stringify(
            { name: name, version: '0.1.0', private: true, dependencies: dependencies },
            null,
            2,
        ) + '\n',
        'utf8',
    );
    const packages = { '': { dependencies: dependencies } };
    for (const [pkg, version] of Object.entries(resolved || {}))
        packages[`node_modules/${pkg}`] = { version: version };
    fs.writeFileSync(
        path.join(host, 'package-lock.json'),
        JSON.stringify({ name: name, lockfileVersion: 3, packages: packages }, null, 2) + '\n',
        'utf8',
    );
    const env = { ...process.env, CLINE_HOME: path.join(tmp, 'cline-home') };
    delete env.FAIF_ROOT;
    delete env.FAIF_HOME;
    delete env.FAIF_LAYER_ROOT;
    const install = spawnSync(node, [INSTALL, 'cline', `--cwd=${host}`], {
        cwd: ROOT,
        encoding: 'utf8',
        env: env,
    });
    assert.equal(install.status, 0, install.stdout + install.stderr);
    return host;
}

function runInstalled(host, script, args) {
    return spawnSync(node, [path.join(host, '.cline', 'runtime', 'scripts', script), ...args], {
        cwd: host,
        encoding: 'utf8',
    });
}

// ── T1–T4: the resolver itself ────────────────────────────────────────────

test('HL T1: repository layout resolves the layer root from the checkout', () => {
    const repo = repositoryLike();
    const layout = agentPaths.resolveLayout({
        scriptDir: path.join(repo, 'scripts'),
        noCache: true,
    });
    assert.equal(layout.layout, 'repository');
    assert.equal(layout.layerRoot, repo);
    assert.equal(layout.runtimeRoot, repo);
    assert.equal(layout.via, 'repository-root');
    assert.ok(layout.layers.includes('triggers') && layout.layers.includes('rules'));
});

test('HL T2: installed adapter layout resolves the layer root from the adapter', () => {
    const adapter = adapterLike();
    const layout = agentPaths.resolveLayout({
        scriptDir: path.join(adapter, 'runtime', 'scripts'),
        noCache: true,
    });
    assert.equal(layout.layout, 'adapter');
    assert.equal(layout.layerRoot, adapter, 'layers live next to runtime/, not inside it');
    assert.equal(
        layout.runtimeRoot,
        path.join(adapter, 'runtime'),
        'runtime content keeps its own root',
    );
    assert.equal(layout.via, 'adapter-parent-of-runtime');
});

test('HL T3: layer paths and runtime scripts resolve independently', () => {
    const adapter = adapterLike();
    const opts = { scriptDir: path.join(adapter, 'runtime', 'scripts'), noCache: true };
    assert.equal(agentPaths.resolveLayerPath('triggers', opts), path.join(adapter, 'triggers'));
    assert.equal(agentPaths.resolveLayerPath('personas', opts), path.join(adapter, 'personas'));
    assert.equal(
        agentPaths.resolveRuntimeScript('route-task.js', opts),
        path.join(adapter, 'runtime', 'scripts', 'route-task.js'),
    );
    assert.equal(
        agentPaths.resolveRuntimePath(path.join('config', 'routing-v2.json'), opts),
        path.join(adapter, 'runtime', 'config', 'routing-v2.json'),
    );
});

test('HL T4: a missing layer directory is diagnosable, never guessed', () => {
    const empty = tmpDir('faif-layout-empty-');
    fs.mkdirSync(path.join(empty, 'runtime', 'scripts'), { recursive: true });
    const layout = agentPaths.resolveLayout({
        scriptDir: path.join(empty, 'runtime', 'scripts'),
        noCache: true,
    });
    assert.equal(layout.layout, 'not-found');
    assert.equal(layout.layerRoot, null);
    assert.match(layout.diagnostic, /no framework layer directory found/);
    assert.equal(
        agentPaths.resolveLayerPath('triggers', {
            scriptDir: path.join(empty, 'runtime', 'scripts'),
            noCache: true,
        }),
        null,
    );
});

test('HL T10: the repository layout still resolves to itself', () => {
    const layout = agentPaths.resolveLayout({ scriptDir: SCRIPTS, noCache: true });
    assert.equal(layout.layout, 'repository');
    assert.equal(layout.layerRoot, ROOT);
    assert.ok(fs.existsSync(path.join(layout.layerRoot, 'triggers')));
    // and the repo's own router keeps working through the resolver
    const router = require(path.join(SCRIPTS, 'route-task.js'));
    const routed = router.resolveVersionRulesFromBaseline(ROOT, [
        'frontend/react-18',
        'frontend/react-19',
    ]);
    assert.deepEqual(
        routed,
        ['frontend/react'],
        'the framework repo has no react version → generic family only',
    );
});

// ── T11–T14: the project-owned canonical layer root (.agent) ───────────────

// A host that has a canonical <project>/.agent alongside its adapter projection.
function projectWithAgent(adapterRelative) {
    const project = tmpDir('faif-project-');
    const layers = ['triggers', 'rules', 'personas', 'skills', 'context'];
    for (const layer of layers) {
        fs.mkdirSync(path.join(project, '.agent', layer), { recursive: true });
    }
    const adapter = path.join(project, adapterRelative);
    for (const layer of layers) {
        fs.mkdirSync(path.join(adapter, layer), { recursive: true });
    }
    fs.mkdirSync(path.join(adapter, 'runtime', 'scripts'), { recursive: true });
    fs.mkdirSync(path.join(adapter, 'runtime', 'config'), { recursive: true });
    return { project, adapter };
}

test('HL T12: the runtime root is unchanged by the canonical layer', () => {
    // The canonical layer answers "which content"; it must not move the runtime.
    const { adapter } = projectWithAgent('.cline');
    const opts = { scriptDir: path.join(adapter, 'runtime', 'scripts'), noCache: true };
    assert.equal(
        agentPaths.resolveRuntimeScript('route-task.js', opts),
        path.join(adapter, 'runtime', 'scripts', 'route-task.js'),
    );
    assert.equal(
        agentPaths.resolveRuntimePath(path.join('config', 'routing-v2.json'), opts),
        path.join(adapter, 'runtime', 'config', 'routing-v2.json'),
    );
});

test('HL T14: the project root is found for every adapter root shape', () => {
    // The resolver identifies the project by walking to the adapter's outermost
    // dot-directory. If a future adapter's adapterRoot does not start with a
    // dot-directory, its canonical layer would be invisible — so fail here.
    const registry = require(path.join(SCRIPTS, 'adapter-registry.js'));
    for (const id of registry.ADAPTER_IDS) {
        const rel = registry.ADAPTERS[id].adapterRoot.split('/');
        assert.ok(
            rel[0].startsWith('.'),
            `adapter ${id} has adapterRoot "${registry.ADAPTERS[id].adapterRoot}" whose first segment is not a dot-directory`,
        );
    }
});

test('HL T15: a .agent belonging to a PARENT project is not adopted', () => {
    // The project root is the parent of the adapter's outermost dot-directory, so
    // a host nested inside a project cannot read that project's content.
    const outer = tmpDir('faif-outer-');
    for (const layer of ['triggers', 'rules']) {
        fs.mkdirSync(path.join(outer, '.agent', layer), { recursive: true });
    }
    const inner = path.join(outer, 'inner');
    const adapter = path.join(inner, '.cline');
    for (const layer of ['triggers', 'rules']) {
        fs.mkdirSync(path.join(adapter, layer), { recursive: true });
    }
    fs.mkdirSync(path.join(adapter, 'runtime', 'scripts'), { recursive: true });

    const layout = agentPaths.resolveLayout({
        scriptDir: path.join(adapter, 'runtime', 'scripts'),
        noCache: true,
    });
    assert.notEqual(layout.layout, 'project-agent', "must not adopt an ancestor's .agent");
    assert.equal(layout.layerRoot, adapter, "falls back to the host's own adapter root");
});

test('HL T16: a checkout never treats its parent as a project', () => {
    // The resolver only looks for a canonical layer when the runtime directory is
    // named `runtime`. Without that guard, running inside the framework repo would
    // consider the repo's PARENT as the project and adopt its .agent.
    const project = tmpDir('faif-checkout-parent-');
    for (const layer of ['triggers', 'rules']) {
        fs.mkdirSync(path.join(project, '.agent', layer), { recursive: true });
    }
    const checkout = path.join(project, 'framework');
    for (const layer of ['triggers', 'rules', 'personas', 'skills']) {
        fs.mkdirSync(path.join(checkout, layer), { recursive: true });
    }
    fs.mkdirSync(path.join(checkout, 'scripts'), { recursive: true });

    const layout = agentPaths.resolveLayout({
        scriptDir: path.join(checkout, 'scripts'),
        noCache: true,
    });
    assert.equal(layout.layout, 'repository');
    assert.equal(layout.layerRoot, checkout, 'a checkout is its own layer root');
});

// ── T8: payload closure ───────────────────────────────────────────────────

test('HL T8: the runtime payload is closed over relative requires', () => {
    const plan = payload.plan(ROOT);
    assert.deepEqual(plan.missingScripts, [], 'the closure must be complete in the repository');
    assert.ok(plan.scripts.length >= plan.entrypoints.length);
    const host = installHost({ react: '^18.3.1' }, { react: '18.3.1' });
    const installedScripts = path.join(host, '.cline', 'runtime', 'scripts');
    const present = new Set(fs.readdirSync(installedScripts));
    for (const name of present) {
        const source = fs.readFileSync(path.join(installedScripts, name), 'utf8');
        for (const match of source.matchAll(/require\(['"]\.\/([^'"]+)['"]\)/g)) {
            const dep = match[1].endsWith('.js') ? match[1] : `${match[1]}.js`;
            assert.ok(
                present.has(dep),
                `${name} requires ${dep}, which the installed payload does not contain`,
            );
        }
        // config is required directly in some modules (e.g. validation-intel.js);
        // a missing one breaks the host at require time, not at read time.
        for (const match of source.matchAll(/require\(['"][^'"]*config\/([^'"]+\.json)['"]\)/g)) {
            assert.ok(
                fs.existsSync(path.join(host, '.cline', 'runtime', 'config', match[1])),
                `${name} requires config/${match[1]}, which the installed payload does not contain`,
            );
        }
    }
    // entrypoints are actually present in the host
    for (const entry of plan.entrypoints) {
        assert.ok(present.has(entry), `entrypoint ${entry} missing from the installed payload`);
    }
});

// ── T8a: the Runtime Core boundary ─────────────────────────────────────────
//
// The core is a contract, not a size target: it answers "what does the mandatory
// lifecycle actually need?" so the boundary is observable instead of implied.
// Nothing is excluded from the payload here — the core must stay a subset of it.

test('HL T8a: the runtime core is declared, derived and complete', () => {
    const plan = payload.plan(ROOT);

    // A — an explicit, readable definition exists and states the real entrypoints
    assert.ok(Array.isArray(payload.CORE_ENTRYPOINTS), 'CORE_ENTRYPOINTS must be declared');
    assert.deepEqual(
        [...payload.CORE_ENTRYPOINTS].sort(),
        ['context-engine.js', 'host-agent-adapter.js', 'runtime.js'],
        'the core entrypoints are the orchestrator, the host-agent bridge and the child-process context entry',
    );
    assert.ok(
        payload.CORE_ENTRYPOINTS.length < payload.ENTRYPOINTS.length,
        'the core must be narrower than the full payload entrypoint contract',
    );
    assert.ok(
        typeof payload.coreScripts === 'function',
        'coreScripts() must expose the derived core closure',
    );

    // derived, not hand-written, and complete in the repository
    assert.deepEqual(plan.core.missingScripts, [], 'every core script must exist');
    assert.deepEqual(
        plan.core.scripts,
        payload.coreScripts(ROOT).scripts,
        'plan().core must be coreScripts()',
    );
    assert.ok(
        plan.core.scripts.length > payload.CORE_ENTRYPOINTS.length,
        'the core must be a closure, not just the entrypoint list',
    );

    // B — every declared core entrypoint is in the generated payload
    const host = installHost({ react: '^18.3.1' }, { react: '18.3.1' });
    const present = new Set(fs.readdirSync(path.join(host, '.cline', 'runtime', 'scripts')));
    for (const entry of payload.CORE_ENTRYPOINTS) {
        assert.ok(
            plan.scripts.includes(entry),
            `core entrypoint ${entry} missing from the payload`,
        );
        assert.ok(
            present.has(entry),
            `core entrypoint ${entry} missing from the installed payload`,
        );
    }
    // the core narrows the payload but never filters it: nothing was dropped
    for (const name of plan.scripts) {
        assert.ok(present.has(name), `payload script ${name} must still be installed`);
    }
});

test('HL T8b: child-process dependencies are discovered, not hand-listed', () => {
    // C — the proof is discovery, so the declared list is deliberately incomplete:
    // declaring ONLY the orchestrator must still pull in the whole chain, because
    // runtime.js reaches context-engine.js through `runJson`, not through require.
    const discovered = payload.scriptClosure(ROOT, ['runtime.js']);
    assert.deepEqual(discovered.missing, [], 'discovered child-process scripts must exist');

    assert.ok(
        discovered.scripts.includes('context-engine.js'),
        "context-engine.js must be discovered through runtime.js's child-process dependency, not through a declared entrypoint",
    );
    // second level: context-engine.js spawns these two, and neither is required by
    // any core module — they can only arrive through the child-process edge
    for (const spawned of ['repo-intel.js', 'route-task.js']) {
        assert.ok(
            discovered.scripts.includes(spawned),
            `${spawned} must be discovered through the child-process chain`,
        );
    }

    // …and nothing discovers route-task.js by `require`, which is what makes the
    // assertion above meaningful rather than incidental
    const requireRouteTask = discovered.scripts.filter((name) =>
        /require\(['"]\.\/route-task/.test(
            fs.readFileSync(path.join(ROOT, 'scripts', name), 'utf8'),
        ),
    );
    assert.deepEqual(requireRouteTask, [], 'route-task.js must not be require-discoverable');

    // the edge is recognised from the helper's shape, so both resolution styles in
    // the codebase are covered without naming either file
    const runtimeSource = fs.readFileSync(path.join(ROOT, 'scripts', 'runtime.js'), 'utf8');
    assert.deepEqual(payload.childProcessScripts(runtimeSource), ['context-engine.js']);

    // …and the discovery generalises: an unknown helper of the same shape is found
    const synthetic = [
        'function runStage(stageName) {',
        "  return spawnSync(process.execPath, [resolveRuntimeScript(stageName), '--json']);",
        '}',
        "const out = runStage('some-stage.js');",
    ].join('\n');
    assert.deepEqual(
        payload.childProcessScripts(synthetic),
        ['some-stage.js'],
        'the helper shape must be recognised generically',
    );

    // guards: no path traversal, no absolute or cwd-dependent names
    const unsafe =
        "function runStage(stageName) { return spawnSync(process.execPath, [resolveRuntimeScript(stageName)]); }\nrunStage('../outside.js');\nrunStage('C:\\\\abs\\\\x.js');\nrunStage('./rel.js');";
    assert.deepEqual(
        payload.childProcessScripts(unsafe),
        [],
        'only bare sibling script names are valid edges',
    );
});

// ── T8c: the Core does not depend on FAIF's own measurement tooling ────────
//
// The architecture is directed: Core (runtime, context, router, verification,
// rework, integrity, agent abstraction) may not depend on supporting tooling
// (tests, benchmarks, evals, audits, scenario/replay harnesses). Tooling may
// depend on Core — benchmark.js requiring runtime.js is correct, the reverse is
// not.
//
// Measurement tooling is listed explicitly rather than matched by a keyword
// regex, because a regex cannot tell production `verification-metrics.js` from
// `coverage.js` — both "measure" something, only the first belongs to a run.
const MEASUREMENT_TOOLING = [
    'benchmark.js',
    'benchmark-matrix.js',
    'run-evals.js',
    'evals-check.js',
    'evals-staleness.js',
    'prune-evals-results.js',
    'scenarioify.js',
    'scenarioify-data.js',
    'replay.js',
    'reproducibility.js',
    'reproducibility-compare.js',
    'architecture-audit.js',
    'security-audit.js',
    'hardening-audit.js',
    'layer-audit.js',
    'runtime-final-audit.js',
    'security-review-preflight.js',
    'coverage.js',
    'build-coverage.js',
    'knowledge-depth-metrics.js',
    'agent-adapter-smoke.js',
    'large-repo-smoke.js',
    'integration-suite.js',
    'runtime-long-run.js',
    'runtime-long-run-fixture.js',
    'stylecheck.js',
    'validate-parallel.js',
    'mdcheck.js',
    'yamlcheck.js',
    'linkcheck.js',
    'refscheck.js',
    'simcheck.js',
    'fmcheck.js',
    'usage-sync-check.js',
    'dev.js',
    'count.js',
];

test('HL T8c: the runtime core does not depend on measurement tooling', () => {
    const plan = payload.plan(ROOT);
    const core = new Set(plan.core.scripts);
    const shipped = new Set(plan.scripts);

    // the list must describe this repository, otherwise the check below is theatre
    const stale = MEASUREMENT_TOOLING.filter((n) => !fs.existsSync(path.join(SCRIPTS, n)));
    assert.deepEqual(
        stale,
        [],
        'MEASUREMENT_TOOLING lists files that no longer exist; update the list',
    );

    // 1. the directed invariant: no measurement tool inside the Core closure
    const inCore = MEASUREMENT_TOOLING.filter((n) => core.has(n));
    assert.deepEqual(
        inCore,
        [],
        `the runtime core must not depend on measurement tooling: ${inCore.join(', ')}`,
    );

    // 2. a host never receives benchmarking/eval/audit tooling at all
    const inPayload = MEASUREMENT_TOOLING.filter((n) => shipped.has(n));
    assert.deepEqual(
        inPayload,
        [],
        `measurement tooling must not be shipped to hosts: ${inPayload.join(', ')}`,
    );

    // 3. test infrastructure is not production runtime
    const testInfra = plan.scripts.filter((n) => n.startsWith('test/') || n.includes('test.js'));
    assert.deepEqual(
        testInfra,
        [],
        'scripts/test/* is not production runtime and must stay out of the payload',
    );

    // 4. the Core closure is self-closed: every direct require of every Core module
    //    is itself Core. This is what makes the boundary real — it cannot be propped
    //    up by the entrypoint list, because the entrypoints are the starting point.
    for (const name of core) {
        const source = fs.readFileSync(path.join(SCRIPTS, name), 'utf8');
        for (const match of source.matchAll(/require\(['"]\.\/([^'"]+)['"]\)/g)) {
            const dep = match[1].endsWith('.js') ? match[1] : `${match[1]}.js`;
            assert.ok(core.has(dep), `${name} requires ${dep}, which is outside the runtime core`);
        }
    }

    // 5. the Core needs no dynamic module resolution, so its dependency set is
    //    knowable at build time — the property the payload closure relies on
    for (const name of core) {
        const source = fs.readFileSync(path.join(SCRIPTS, name), 'utf8');
        const dynamic = [...source.matchAll(/require\(\s*([^'")][^)]{0,40})\)/g)];
        assert.deepEqual(
            dynamic.map(String),
            [],
            `${name} resolves a module dynamically; the core closure cannot be proven`,
        );
    }
});

// ── T8d: mandatory runtime vs optional host capability ─────────────────────
//
// The payload is the closure of every entrypoint a host may run. That single list
// conflated two different things: what the lifecycle *must* have, and what a host
// *may* invoke. CORE_ENTRYPOINTS is the former, OPTIONAL_ENTRYPOINTS the latter, and
// the split is a dependency fact rather than a label: an optional module is one the
// core closure never reaches.

test('HL T8d: the mandatory runtime and the optional host capabilities are separate', () => {
    const plan = payload.plan(ROOT);
    const core = new Set(plan.core.scripts);

    // the declared tiers are real and non-overlapping
    assert.ok(Array.isArray(payload.OPTIONAL_ENTRYPOINTS), 'OPTIONAL_ENTRYPOINTS must be declared');
    const overlap = payload.OPTIONAL_ENTRYPOINTS.filter((e) =>
        payload.CORE_ENTRYPOINTS.includes(e),
    );
    assert.deepEqual(overlap, [], 'a script cannot be both mandatory and optional');
    for (const entry of [...payload.CORE_ENTRYPOINTS, ...payload.OPTIONAL_ENTRYPOINTS]) {
        assert.ok(
            payload.ENTRYPOINTS.includes(entry),
            `${entry} must still be a declared entrypoint`,
        );
        assert.ok(plan.scripts.includes(entry), `${entry} must be shipped`);
    }

    // an optional capability is never a dependency of the lifecycle: if one were,
    // it would be core, and calling it "optional" would be a lie
    assert.deepEqual(
        plan.optional.scripts,
        [...plan.optional.scripts].filter((n) => !core.has(n)),
    );
    assert.deepEqual(
        plan.optional.scripts,
        plan.optional.entrypoints,
        'an optional entrypoint must add only itself',
    );
    for (const entry of payload.OPTIONAL_ENTRYPOINTS) {
        assert.equal(
            core.has(entry),
            false,
            `${entry} is declared optional, so the core must not depend on it`,
        );
    }

    // the reported split adds up: mandatory + optional == payload
    assert.deepEqual(
        [...plan.core.scripts, ...plan.optional.scripts].sort(),
        [...plan.scripts].sort(),
    );
    assert.deepEqual(plan.core.missingScripts, [], 'the mandatory closure stays complete');
    assert.deepEqual(plan.missingScripts, [], 'the shipped payload stays complete');

    // operator tooling is not handed to hosts: the dependency guardrail belongs to
    // the framework repository's npm scripts, not to a host runtime
    assert.equal(
        plan.scripts.includes('dependency-guardrail.js'),
        false,
        'dependency-guardrail backs `npm run verify:dependencies` and must not ship to a host',
    );

    // …and a fresh install really reflects the split
    const host = installHost({ react: '^18.3.1' }, { react: '18.3.1' });
    const present = new Set(fs.readdirSync(path.join(host, '.cline', 'runtime', 'scripts')));
    for (const name of plan.core.scripts)
        assert.ok(present.has(name), `mandatory ${name} must be installed`);
    for (const name of plan.optional.scripts)
        assert.ok(present.has(name), `optional ${name} must be installed`);
    assert.equal(
        present.has('dependency-guardrail.js'),
        false,
        'operator tooling must not be installed',
    );
});

// ── T5–T7, T9: the installed host, end to end ─────────────────────────────

test('HL T9/T5/T6/T7: clean host runs context, routing and version resolution', () => {
    const host = installHost(
        { react: '^18.3.1', next: '^15.0.0' },
        { react: '18.3.1', next: '15.1.0' },
    );

    // T5 — the previously failing step: the installed context engine must load
    // the host's own layers, not look for them under runtime/.
    const context = runInstalled(host, 'context-engine.js', [
        'fix the react form state',
        '--project',
        '.',
        '--json',
    ]);
    assert.equal(context.status, 0, context.stderr);
    assert.doesNotMatch(context.stderr, /ENOENT/);
    const contextJson = JSON.parse(context.stdout);
    const selected = contextJson.selected || [];
    // rules and policies are reported by the context engine itself; personas are
    // resolved by the router (same split as in a framework checkout)
    for (const kind of ['rules', 'policies']) {
        assert.ok(
            selected.some((entry) => String(entry).startsWith(`${kind}:`)),
            `context engine selected no ${kind} from the installed host`,
        );
    }

    // T6 — the installed router runs, stays version-aware, and loads host personas
    const route = runInstalled(host, 'route-task.js', ['fix the react form state']);
    assert.equal(route.status, 0, route.stderr);
    assert.doesNotMatch(route.stderr, /ENOENT/);
    assert.match(route.stdout, /Primary:/);
    assert.match(
        route.stdout,
        /Personas: \S/,
        'the router must load personas from the installed host',
    );
    assert.match(route.stdout, /personas: [1-9]/, 'the estimated slice must include personas');

    // T7 — the installed resolver detects the host's own versions
    const versions = runInstalled(host, 'version-resolver.js', ['.', '--json']);
    assert.equal(versions.status, 0, versions.stderr);
    const report = JSON.parse(versions.stdout);
    assert.equal(report.technologies.react.major, 18);
    assert.equal(report.routing.react.ruleFamily, 'frontend/react-18');
    assert.equal(report.packageManager, 'npm');
});

test('HL T9: a React 19 host routes to the React 19 family on the installed copy', () => {
    const host = installHost({ react: '^19.0.0' }, { react: '19.2.8' }, 'react-19-host');
    const versions = runInstalled(host, 'version-resolver.js', ['.', '--json']);
    assert.equal(versions.status, 0, versions.stderr);
    const report = JSON.parse(versions.stdout);
    assert.equal(report.technologies.react.major, 19);
    assert.equal(report.routing.react.ruleFamily, 'frontend/react-19');
    const route = runInstalled(host, 'route-task.js', ['update the react list']);
    assert.equal(route.status, 0, route.stderr);
});

test('HL T9: a host without react gets generic guidance and no guessed major', () => {
    const host = installHost({}, {}, 'no-react-host');
    const versions = runInstalled(host, 'version-resolver.js', ['.', '--json']);
    assert.equal(versions.status, 0, versions.stderr);
    const report = JSON.parse(versions.stdout);
    assert.equal(report.technologies.react.status, 'absent');
    assert.equal(report.routing.react.status, 'unresolved');
    assert.equal(report.routing.react.ruleFamily, 'frontend/react');
    const context = runInstalled(host, 'context-engine.js', [
        'tidy a component',
        '--project',
        '.',
        '--json',
    ]);
    assert.equal(context.status, 0, context.stderr);
});
