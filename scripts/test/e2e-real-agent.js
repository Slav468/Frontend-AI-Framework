#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const FRAMEWORK_ROOT = path.resolve(__dirname, '..', '..');
const INSTALL = path.join(FRAMEWORK_ROOT, 'scripts', 'install-agent.js');
const ARTIFACT = 'artifact.txt';
const quote = (v) => `"${String(v).replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;

// Known adapters and their standard directory / environment metadata.
//
// The harness keeps no private adapter table: it reads the canonical registry
// (scripts/adapter-registry.js) so it cannot drift from what install-agent and
// the runtime actually use. The registry is loaded in a CHILD process on
// purpose. `prepareHost` asserts that this harness loads zero framework-checkout
// modules while the host runtime executes (`foreignModules`), and a direct
// `require` here would populate require.cache and fail that invariant. A
// short-lived child keeps the harness's own module graph clean.
function readAdapterSpecsFromRegistry() {
    const registry = path.join(FRAMEWORK_ROOT, 'scripts', 'adapter-registry.js');
    const probe = [
        'const r = require(process.argv[1]);',
        'process.stdout.write(JSON.stringify(r.e2eSpecsView()));',
    ].join('');
    const r = spawnSync(process.execPath, ['-e', probe, registry], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`adapter registry probe failed: ${r.stderr || r.stdout}`);
    return JSON.parse(r.stdout);
}

const ADAPTER_SPECS = readAdapterSpecsFromRegistry();

function readInstallationManifest() {
    const manifestPath = path.join(FRAMEWORK_ROOT, 'config', 'agent-installation-v1.json');
    if (fs.existsSync(manifestPath)) {
        try {
            return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        } catch (_) {}
    }
    return { agents: {} };
}

function resolveAdapterRoot(adapter) {
    if (adapter && ADAPTER_SPECS[adapter]?.adapterRoot) return ADAPTER_SPECS[adapter].adapterRoot;
    if (adapter) {
        const agentConfigPath = path.join(
            FRAMEWORK_ROOT,
            'config',
            'agents',
            `${adapter}.config.json`,
        );
        if (fs.existsSync(agentConfigPath)) {
            try {
                const cfg = JSON.parse(fs.readFileSync(agentConfigPath, 'utf8'));
                if (cfg.agentSettings?.nativeConfigDir) return cfg.agentSettings.nativeConfigDir;
            } catch (_) {}
        }
        return `.${adapter}`;
    }
    return '.cline';
}

// The runtime under test is the FAIF copy INSTALLED INTO the temporary host, not
// the framework checkout. Everything the lifecycle needs (runtime, event schema,
// integrity, host-command adapter) is required from `<host>/<hostRuntimeDir>` after
// a real install, and the harness proves it: a checkout module being loaded while
// driving the host is a failure, not a detail.
function getInstalledRuntimeDir(root, fallbackAdapter) {
    const locFile = path.join(root, '.faif', 'config', 'framework-location.json');
    if (fs.existsSync(locFile)) {
        try {
            const loc = JSON.parse(fs.readFileSync(locFile, 'utf8'));
            if (loc && loc.hostRuntimeDir) return path.join(root, loc.hostRuntimeDir);
        } catch (_) {}
    }
    const defaultRoot = resolveAdapterRoot(fallbackAdapter);
    const candidates = [
        defaultRoot ? path.join(root, defaultRoot, 'runtime') : null,
        path.join(root, '.cline', 'runtime'),
        path.join(root, '.github', 'runtime'),
        path.join(root, '.cursor', 'runtime'),
        path.join(root, '.claude', 'runtime'),
        path.join(root, '.gemini', 'framework', 'runtime'),
        path.join(root, '.agents', 'framework', 'runtime'),
    ].filter(Boolean);
    for (const candidate of candidates) {
        if (fs.existsSync(path.join(candidate, 'scripts', 'runtime.js'))) {
            return candidate;
        }
    }
    return path.join(root, '.cline', 'runtime');
}

function installedScript(root, name, fallbackAdapter) {
    return path.join(getInstalledRuntimeDir(root, fallbackAdapter), 'scripts', name);
}

// A native-config-only installation (Copilot, by contract —
// config/agent-installation-v1.json + docs/COPILOT-INSTALLATION.md) ships the runtime
// and the agent-native configuration but deliberately writes no FAIF layer
// directories, so the host has no triggers/ of its own. Such a host reaches the
// canonical layers through the documented explicit-configuration channel —
// `FAIF_LAYER_ROOT`, the first priority in agent-paths.resolveLayout — so the harness
// supplies it and reports the fact instead of inventing a layer layout the installer
// would never write. An adapter that does install its layers (Cline and every other
// layer-based adapter) is left entirely alone: those runs never read the checkout.
function resolveHostLayerRoot(root, adapter) {
    const adapterRoot = path.join(root, resolveAdapterRoot(adapter));
    if (fs.existsSync(path.join(adapterRoot, 'triggers'))) {
        return { layerRoot: null, nativeConfigOnly: false };
    }
    return { layerRoot: FRAMEWORK_ROOT, nativeConfigOnly: true };
}

function resolveAgentSpec(requestedAgentId, requestedAdapter, command) {
    const manifest = readInstallationManifest();
    const installable = new Set([
        ...Object.keys(ADAPTER_SPECS),
        ...Object.keys(manifest.agents || {}),
    ]);

    let adapter = requestedAdapter ? String(requestedAdapter).trim().toLowerCase() : null;
    const rawId = (requestedAgentId || '').trim();
    const lowerId = rawId.toLowerCase();

    // If requested id matches an installable agent, default adapter to it
    if (!adapter && installable.has(lowerId)) {
        adapter = lowerId;
    }

    // Infer from command if not explicitly given (e.g. "copilot --prompt ..." or "cline.cmd ...")
    if (!adapter && command) {
        const trimmedCmd = command.trim().toLowerCase();
        for (const key of installable) {
            if (
                trimmedCmd.startsWith(key) ||
                trimmedCmd.includes(`/${key}`) ||
                trimmedCmd.includes(`\\${key}`)
            ) {
                adapter = key;
                break;
            }
        }
    }

    // Default fallback adapter: cline (preserves existing default for 'primary' or unset)
    if (!adapter || !installable.has(adapter)) {
        adapter = 'cline';
    }

    const agentId = rawId || adapter;
    return {
        agentId,
        adapter,
        adapterRoot: resolveAdapterRoot(adapter),
    };
}

function readAgentId() {
    const flag = process.argv.slice(2).find((a) => a.startsWith('--agent='));
    if (flag) {
        const value = flag.slice('--agent='.length).trim();
        if (value) return value;
    }
    // A bare positional argument is the agent id. The script path itself and any other
    // path-like argument are not: under `node --test scripts/test/…` the test runner's
    // own argv must never be mistaken for an agent.
    const positional = process.argv
        .slice(2)
        .find((a) => !a.startsWith('-') && !/[\\/]/.test(a) && !a.endsWith('.js'));
    if (positional) return positional.trim();
    // The documented default: an unset FAIF_REAL_AGENT_ID selects the fixture agent id
    // `primary`, while the *adapter* is still resolved from the command or the default.
    return String(process.env.FAIF_REAL_AGENT_ID || '').trim() || 'primary';
}

function readAgentLabel(agentId, adapter) {
    const custom = String(process.env.FAIF_REAL_AGENT_LABEL || '').trim();
    if (custom) return custom;
    if (agentId && ADAPTER_SPECS[agentId]?.name) return ADAPTER_SPECS[agentId].name;
    if (adapter && ADAPTER_SPECS[adapter]?.name) return ADAPTER_SPECS[adapter].name;
    return agentId || adapter || 'primary';
}

function readCommand(agentId, adapter) {
    const cliCmd = process.argv.find((a) => a.startsWith('--command='));
    if (cliCmd) return cliCmd.slice('--command='.length).trim();
    let c = String(process.env.FAIF_HOST_AGENT_COMMAND || '').trim();
    if (c) return c;
    const candidates = [agentId, adapter].filter(Boolean);
    for (const id of candidates) {
        const key = `FAIF_${id.toUpperCase().replaceAll('-', '_')}_COMMAND`;
        if (process.env[key] && String(process.env[key]).trim()) {
            return String(process.env[key]).trim();
        }
    }
    throw new Error('FAIF_HOST_AGENT_COMMAND is not configured');
}

// The command is tokenized by the INSTALLED copy of secure-command, after the
// install: the harness itself must not pull a framework-checkout module into the
// process, otherwise "the host runtime used the installed payload" is unverifiable.
//
// Placeholders are rendered BEFORE tokenizing, exactly as the runtime does it
// (host-agent-adapter.js `render()` -> `tokenize()`; agent-adapter-contract
// `renderTemplate()` -> `buildInvocation()`): `{task}` and `{project}` are template
// slots, not shell syntax. Tokenizing the raw template rejected every command whose
// placeholder is not quoted — commands the runtime executes without complaint — so
// the pre-flight now inspects the invocation that will actually be spawned, using the
// run's own task text. That is also what catches a task whose text carries shell
// syntax, one stage before the agent would otherwise fail.
function renderCommandTemplate(command, values = {}) {
    const table = {
        task: values.task || 'FAIF_E2E_TASK',
        project: values.project || '',
        handoff: values.handoff || '',
    };
    return String(command).replace(/\{(task|project|handoff)\}/g, (match, key) => table[key]);
}
function assertCommandIsSafe(root, command, fallbackAdapter, values = {}) {
    const { tokenize } = require(installedScript(root, 'secure-command.js', fallbackAdapter));
    tokenize(renderCommandTemplate(command, values));
    return true;
}
function stages(pass) {
    const v = pass ? 'PASS' : 'FAIL';
    return {
        realAgent: v,
        fullLifecycle: v,
        initialVerification: v,
        rework: v,
        secondAgentRun: v,
        finalVerification: v,
        lifecycleCompletion: v,
    };
}
function unavailable(reason) {
    return { status: 'FAIL', code: 'REAL_AGENT_UNAVAILABLE', reason, stages: stages(false) };
}

// Provider refusal classification — the single place that decides whether a real
// agent run stopped at the provider boundary (REAL_AGENT_UNAVAILABLE) instead of
// inside FAIF. Every pattern here means "the provider refused to serve this run";
// none of them describes a FAIF, configuration, runtime, verification, security or
// command failure — those keep their own codes and are classified elsewhere.
//
// A bare `402` is deliberately NOT a signal: a status number can appear in any agent
// output. It counts only next to a quota/billing word, which is how the refusal
// actually arrives (observed from Copilot CLI 1.0.43 during a real run:
//   402 {"error":{"message":"You have exceeded your monthly quota","code":"quota_exceeded"}}).
const QUOTA_OR_BILLING = '(?:quota|billing|payment|insufficient[\\s_-]?funds?|credit|limits?)';
const PROVIDER_REFUSAL_PATTERNS = [
    // Policy denial
    /Access denied by policy settings/i,
    /policy setting(s)? may be preventing access/i,
    // Free-model and usage/rate limits. Providers also say "free usage limit" with no
    // trailing "reached", so that word is not required here.
    /Daily free model limit reached/i,
    /free usage limit/i,
    /usage limit exceeded/i,
    /rate limit exceeded/i,
    // Quota refusals reported as an error code, or in prose with the words reversed
    // ("You have exceeded your monthly quota").
    /quota[_\s-]?exceeded/i,
    /exceeded[^.\n]{0,40}?quota/i,
    // HTTP 402 Payment Required — only in combination with a quota/billing word, in
    // either order.
    new RegExp(`\\b402\\b[^\\n]{0,160}?${QUOTA_OR_BILLING}`, 'i'),
    new RegExp(`${QUOTA_OR_BILLING}[^\\n]{0,160}?\\b402\\b`, 'i'),
    // Authentication
    /\b401 Unauthorized\b/,
    /\b403 Forbidden\b/,
    /not logged in/i,
];
function isProviderRefusal(text) {
    const value = String(text || '');
    return PROVIDER_REFUSAL_PATTERNS.some((pattern) => pattern.test(value));
}
function printResult(result) {
    for (const [k, v] of Object.entries(result.stages)) console.log(`${k}: ${v}`);
    console.log(JSON.stringify(result, null, 2));
}
function writeFixture(root, { agentId, agentLabel, adapter, adapterRoot, command }) {
    fs.mkdirSync(path.join(root, 'config'), { recursive: true });
    // All four gates FAIF verification runs (typecheck, lint, test, build) exist, so a
    // missing host script cannot manufacture a WARN and the accepted attempt is judged
    // on its real gate results. gates.js is the deterministic no-op stand-in for the
    // three gates irrelevant to this fixture; the `test` gate is the real one. Any other
    // verification WARN (this fixture trips the task-signal heuristic, which wants a
    // path hint in the task) stays visible through finalVerificationDetail instead of
    // being folded into the aggregate.
    fs.writeFileSync(
        path.join(root, 'package.json'),
        JSON.stringify(
            {
                private: true,
                scripts: {
                    typecheck: 'node gates.js typecheck',
                    lint: 'node gates.js lint',
                    test: 'node verify-fixture.js',
                    build: 'node gates.js build',
                },
            },
            null,
            2,
        ) + '\n',
    );
    fs.writeFileSync(
        path.join(root, 'gates.js'),
        "'use strict';\nconsole.log(process.argv[2] + ': OK');\n",
    );

    // The installed FAIF copy is host tooling, not implementation work.
    // Ignoring all known adapter roots keeps changed-file accounting about what the agent actually did.
    // The canonical `.agent/` root belongs here for the same reason: it is written by
    // the install, so without this the install's own ~270 files would be staged and
    // charged to the task. Its project records (config/, docs/, context/) are
    // re-included by install-agent.js, but the generated layers are not.
    //
    // The name is spelled out rather than imported from scripts/agent-paths.js on
    // purpose: this harness deliberately loads NO framework module, because the
    // e2e run asserts that the installed host executes from its own payload. The
    // literal is checked against that module's export by agent-installation.test.js.
    const ignorePatterns = [
        '.faif/',
        '.cline/',
        '.github/',
        '.cursor/',
        '.claude/',
        '.gemini/',
        '.agents/',
        'node_modules/',
        '.agent/',
    ];
    if (adapterRoot) {
        const top = adapterRoot.split('/')[0].split('\\')[0] + '/';
        if (!ignorePatterns.includes(top)) ignorePatterns.push(top);
    }
    fs.writeFileSync(path.join(root, '.gitignore'), [...new Set(ignorePatterns)].join('\n') + '\n');
    fs.writeFileSync(path.join(root, ARTIFACT), 'BROKEN\n');
    fs.writeFileSync(
        path.join(root, 'verify-fixture.js'),
        "const fs=require('fs');const events=fs.existsSync('.faif/runtime-events.jsonl')?fs.readFileSync('.faif/runtime-events.jsonl','utf8'):'';if(!events.includes('\\\"type\\\":\\\"runtime.verification\\\"')){console.error('FAIF_E2E_INITIAL_VERIFICATION_FAIL');process.exit(1)}if(!fs.existsSync('initial-agent.txt')){console.error('FAIF_E2E_INITIAL_AGENT_OUTPUT_MISSING');process.exit(1)}if(fs.readFileSync('artifact.txt','utf8').trim()!=='PASS'){console.error('FAIF_E2E_FIXTURE_INVALID');process.exit(1)}console.log('FAIF_E2E_FIXTURE_PASS');\n",
    );

    // The registry entry mirrors the adapter the host was actually installed with and is
    // projected through the Agent Contract (descriptor.execution.adapterId). An adapter
    // declared nowhere falls back to the provider-neutral process-command adapter, which
    // always resolves — so a newly installed adapter needs no change here.
    const installable = new Set([
        ...Object.keys(ADAPTER_SPECS),
        ...Object.keys(readInstallationManifest().agents || {}),
    ]);
    const executionAdapterId = installable.has(adapter) ? adapter : 'process-command';
    const agentEntry = {
        id: agentId,
        role: 'primary',
        name: agentLabel,
        provider: agentId,
        command: command,
        enabled: true,
        capabilities: ['implement', 'verify', 'rework'],
        execution: { adapterId: executionAdapterId },
        detection: { detectorId: `executable:${agentId}` },
        readinessId: `${agentId}-readiness`,
        health: { status: 'unknown', maxConsecutiveFailures: 2 },
    };
    fs.writeFileSync(
        path.join(root, 'config', 'agent-registry-v1.json'),
        JSON.stringify(
            {
                version: 1,
                agents: [agentEntry],
                fallbackPolicy: { enabled: false, statusesAllowed: ['healthy', 'unknown'] },
            },
            null,
            2,
        ) + '\n',
    );
    if (spawnSync('git', ['init'], { cwd: root }).status !== 0)
        throw new Error('fixture git init failed');
}

// Install FAIF into the temporary host exactly as a real user would, then report
// the payload the lifecycle will execute from.
function installHost(root, tmpHome, adapter) {
    const env = { ...process.env };
    delete env.FAIF_ROOT;
    delete env.FAIF_HOME;
    delete env.FAIF_LAYER_ROOT;
    // Isolate agent home directories so installs never touch developer or global state
    for (const [key, spec] of Object.entries(ADAPTER_SPECS)) {
        if (spec.env) env[spec.env] = path.join(tmpHome, `${key}-home`);
    }
    if (adapter && !ADAPTER_SPECS[adapter]) {
        env[`${adapter.toUpperCase().replaceAll('-', '_')}_HOME`] = path.join(
            tmpHome,
            `${adapter}-home`,
        );
    }
    const r = spawnSync(process.execPath, [INSTALL, adapter, `--cwd=${root}`], {
        cwd: FRAMEWORK_ROOT,
        encoding: 'utf8',
        env,
    });
    if (r.status !== 0) throw new Error(`FAIF install failed: ${r.stdout}${r.stderr}`);
    const runtimeDir = getInstalledRuntimeDir(root, adapter);
    const scripts = path.join(runtimeDir, 'scripts');
    const required = [
        'runtime.js',
        'event-schema.js',
        'runtime-integrity.js',
        'host-agent-adapter.js',
        'context-engine.js',
        'route-task.js',
        'version-resolver.js',
    ];
    const missing = required.filter((n) => !fs.existsSync(path.join(scripts, n)));
    if (missing.length) throw new Error(`installed payload is incomplete: ${missing.join(', ')}`);
    return {
        scripts,
        hostRuntimeDir: path.relative(root, runtimeDir).split(path.sep).join('/'),
        adapter,
        installed: required.length,
        required,
    };
}

// Provenance: nothing from the framework checkout may be loaded while the host
// runtime runs. The harness itself (scripts/test) is excluded explicitly.
function assertInstalledProvenance(root, fallbackAdapter) {
    const harnessDir = path.join(FRAMEWORK_ROOT, 'scripts', 'test') + path.sep;
    const foreign = Object.keys(require.cache).filter(
        (f) =>
            f.startsWith(FRAMEWORK_ROOT + path.sep + 'scripts' + path.sep) &&
            !f.startsWith(harnessDir),
    );
    if (foreign.length)
        throw new Error(
            `framework checkout modules were loaded by the host runtime: ${foreign.join(', ')}`,
        );
    const runtime = installedScript(root, 'runtime.js', fallbackAdapter);
    if (!require.resolve(runtime).startsWith(root))
        throw new Error('the runtime under test does not resolve inside the host');
    return { runtime: require.resolve(runtime), foreignModules: foreign.length };
}

function adapter(root, fallbackAdapter) {
    return `${quote(process.execPath)} ${quote(installedScript(root, 'host-agent-adapter.js', fallbackAdapter))} --project=${quote(root)} --task="{task}"`;
}
function readState(root) {
    return JSON.parse(fs.readFileSync(path.join(root, '.faif', 'runtime-state.json')));
}
function ordered(rows) {
    const t = rows.map((x) => x.type),
        f = (x) => t.indexOf(x),
        l = (x) => t.lastIndexOf(x);
    const p = [
        f('runtime.start'),
        f('runtime.agent-selection'),
        f('runtime.routed'),
        f('runtime.implementation'),
        f('runtime.verification'),
        f('runtime.rework'),
        l('runtime.verification'),
        f('runtime.complete'),
    ];
    return p.every((x) => x >= 0) && p.every((x, i) => !i || x > p[i - 1]);
}

async function runE2E(options = {}) {
    const requestedAgentId = options.agentId || readAgentId();
    const requestedAdapter = options.adapter || process.env.FAIF_REAL_AGENT_ADAPTER || null;

    let command;
    try {
        command = options.command || readCommand(requestedAgentId, requestedAdapter);
    } catch (error) {
        return unavailable(error.message);
    }

    const spec = resolveAgentSpec(requestedAgentId, requestedAdapter, command);
    const { agentId, adapter: resolvedAdapter, adapterRoot } = spec;
    const agentLabel = options.agentLabel || readAgentLabel(agentId, resolvedAdapter);

    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-real-agent-e2e-'));
    const task =
        'Create initial-agent.txt containing INITIAL_AGENT_RAN. Leave artifact.txt containing BROKEN and do not modify verify-fixture.js.';
    const previous = process.env.FAIF_HOST_AGENT_COMMAND;
    process.env.FAIF_HOST_AGENT_COMMAND = command;
    writeFixture(root, { agentId, agentLabel, adapter: resolvedAdapter, adapterRoot, command });

    let payload, provenance, runtime, eventSchema, runtimeIntegrity;
    try {
        // The lifecycle runs from the installed payload, not from this checkout.
        payload = installHost(root, path.dirname(root), resolvedAdapter);
        runtime = require(installedScript(root, 'runtime.js', resolvedAdapter));
        eventSchema = require(installedScript(root, 'event-schema.js', resolvedAdapter));
        runtimeIntegrity = require(installedScript(root, 'runtime-integrity.js', resolvedAdapter));
        assertCommandIsSafe(root, command, resolvedAdapter, { task, project: root });
        provenance = assertInstalledProvenance(root, resolvedAdapter);
    } catch (error) {
        if (previous === undefined) delete process.env.FAIF_HOST_AGENT_COMMAND;
        else process.env.FAIF_HOST_AGENT_COMMAND = previous;
        return {
            status: 'FAIL',
            code: 'E2E_INSTALL_FAILED',
            reason: error.message,
            stages: stages(false),
        };
    }
    // See resolveHostLayerRoot(): a layer-based install routes from its own layers and
    // gets nothing; a native-config-only install (Copilot) reaches the canonical layers
    // through the documented FAIF_LAYER_ROOT channel.
    const hostLayer = resolveHostLayerRoot(root, resolvedAdapter);
    const previousLayerRoot = process.env.FAIF_LAYER_ROOT;
    if (hostLayer.layerRoot) process.env.FAIF_LAYER_ROOT = hostLayer.layerRoot;
    let result;
    try {
        result = await runtime.run(root, task, {
            paths: [ARTIFACT, 'initial-agent.txt'],
            implementCommand: adapter(root, resolvedAdapter),
            reworkCommand: `${quote(process.execPath)} ${quote(installedScript(root, 'host-agent-adapter.js', resolvedAdapter))} --project=${quote(root)} --task="{task} Read persisted FAIF verification evidence and repair the fixture artifact."`,
            maxAttempts: 2,
            maxFiles: 12,
            agentTimeoutMs: 10 * 60 * 1000,
            force: true,
        });
    } catch (error) {
        return {
            status: 'FAIL',
            code: 'E2E_EXECUTION_ERROR',
            reason: error.message,
            stages: stages(false),
            installedHost: payload,
            provenance,
        };
    } finally {
        if (previous === undefined) delete process.env.FAIF_HOST_AGENT_COMMAND;
        else process.env.FAIF_HOST_AGENT_COMMAND = previous;
        if (previousLayerRoot === undefined) delete process.env.FAIF_LAYER_ROOT;
        else process.env.FAIF_LAYER_ROOT = previousLayerRoot;
    }
    const persisted = readState(root),
        rows = eventSchema.read(root),
        eventResult = eventSchema.validateEvents(rows),
        integrityResult = runtimeIntegrity.check(root);
    const implementationOutput = `${persisted.implementation?.stdout || ''}\n${persisted.implementation?.stderr || ''}`;
    const reworkOutput = `${persisted.rework?.stdout || ''}\n${persisted.rework?.stderr || ''}`;
    const allAgentOutput = `${implementationOutput}\n${reworkOutput}`;
    if (isProviderRefusal(allAgentOutput)) {
        return {
            ...unavailable(
                'The configured host agent reported a provider access, authentication, or usage-limit refusal',
            ),
            workspace: root,
            runId: persisted.runId,
            agent: agentLabel,
            agentId,
            adapter: resolvedAdapter,
        };
    }
    const first = persisted.attempts?.[0] || {},
        second = persisted.attempts?.[1] || {};
    const artifactPass =
        fs.existsSync(path.join(root, ARTIFACT)) &&
        fs.readFileSync(path.join(root, ARTIFACT), 'utf8').trim() === 'PASS';
    const initialAgentRan =
        fs.existsSync(path.join(root, 'initial-agent.txt')) &&
        fs.readFileSync(path.join(root, 'initial-agent.txt'), 'utf8').trim() ===
            'INITIAL_AGENT_RAN';
    const finalVerificationAccepted =
        second.verification?.status === 'PASS' ||
        (second.verification?.status === 'WARN' &&
            (second.verification?.summary?.hardFailures || 0) === 0 &&
            second.verificationMetrics?.confidence?.accepted === true);
    // Reported separately: the strict-PASS case is what this fixture is built for,
    // so a tolerated WARN must be visible rather than hidden behind the aggregate.
    const finalVerificationStatus = second.verification?.status || null;
    // Why the accepted attempt ended where it did. A tolerated WARN must be
    // explained by the report itself, not discovered by hand afterwards.
    const finalVerificationDetail = second.verification
        ? {
              status: second.verification.status,
              hardFailures: second.verification.summary?.hardFailures ?? null,
              warnings: second.verification.summary?.warnings ?? null,
              gates: (second.verification.checks?.qualityGates || []).map(
                  (g) => `${g.id}:${g.status}`,
              ),
              changedFiles: second.verification.checks?.changedFiles?.changedFiles ?? null,
              changedFilesLimit: second.verification.checks?.changedFiles?.maxFiles ?? null,
              taskSignal: second.verification.checks?.taskSignal?.status || null,
              taskSignalReason: second.verification.checks?.taskSignal?.reason || null,
              selfReview: second.selfReview?.status || null,
              confidenceAccepted: second.verificationMetrics?.confidence?.accepted ?? null,
          }
        : null;
    const initialFail = first.verification?.status === 'FAIL',
        reworkCreated =
            Boolean(first.rework) &&
            rows.some((x) => x.type === 'runtime.rework' && x.attempt === 1),
        secondRun = first.rework?.status === 'PASS' && finalVerificationAccepted;
    const selectedAgent = persisted.agentSelection?.selected?.id === agentId,
        correlation =
            rows.length > 0 &&
            rows.every((x) => x.runId === persisted.runId) &&
            new Set(rows.map((x) => x.eventId)).size === rows.length;
    const complete =
        persisted.status === 'PASS' &&
        rows.at(-1)?.type === 'runtime.complete' &&
        eventResult.status === 'PASS' &&
        integrityResult.status === 'PASS';
    // Installed-host evidence, not an assumption: the payload the run executed from,
    // plus proof that no framework-checkout module took part in the lifecycle.
    const installedHost = {
        ...payload,
        provenance,
        layerRoot: {
            via: hostLayer.layerRoot ? 'env:FAIF_LAYER_ROOT' : 'installed-adapter-root',
            nativeConfigOnly: hostLayer.nativeConfigOnly,
        },
        changedFiles: persisted.impact?.changedFiles || [],
        verificationStatuses: (persisted.attempts || []).map((x) => x.verification?.status),
        finalVerificationStatus,
        finalVerificationDetail,
    };
    const passed =
        initialFail &&
        reworkCreated &&
        secondRun &&
        artifactPass &&
        initialAgentRan &&
        selectedAgent &&
        correlation &&
        ordered(rows) &&
        complete;
    return {
        status: passed ? 'PASS' : 'FAIL',
        code: passed ? 'REAL_AGENT_LIFECYCLE_PASS' : 'REAL_AGENT_LIFECYCLE_ASSERTION_FAILED',
        workspace: root,
        runId: persisted.runId,
        agent: agentLabel,
        agentId,
        adapter: resolvedAdapter,
        attempts: persisted.attempts?.length || 0,
        eventCount: rows.length,
        stages: stages(passed),
        installedHost,
        assertions: {
            selectedAgent,
            initialVerificationFailed: initialFail,
            reworkCreated,
            secondAgentRun: secondRun,
            artifactPass,
            initialAgentRan,
            finalVerificationPassed: finalVerificationAccepted,
            lifecycleComplete: complete,
            eventOrder: ordered(rows),
            correlation,
            eventSchema: eventResult.status,
            integrity: integrityResult.status,
        },
        eventSequence: rows.map((x) => x.type),
        eventProblems: eventResult.problems,
        integrityProblems: integrityResult.problems,
    };
}

if (require.main === module) {
    runE2E()
        .then((result) => {
            printResult(result);
            process.exitCode = result.status === 'PASS' ? 0 : 1;
        })
        .catch((error) => {
            printResult({
                status: 'FAIL',
                code: 'E2E_HARNESS_ERROR',
                reason: error.message,
                stages: stages(false),
            });
            process.exitCode = 1;
        });
}

module.exports = {
    runE2E,
    resolveAgentSpec,
    readAgentId,
    readCommand,
    readAgentLabel,
    resolveAdapterRoot,
    resolveHostLayerRoot,
    renderCommandTemplate,
    assertCommandIsSafe,
    isProviderRefusal,
    getInstalledRuntimeDir,
    installedScript,
    installHost,
    writeFixture,
    ADAPTER_SPECS,
};
