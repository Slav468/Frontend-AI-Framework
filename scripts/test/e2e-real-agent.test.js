// scripts/test/e2e-real-agent.test.js — test that the real-agent E2E harness
// is agent-agnostic and functions properly across Cline, Copilot, and other agents.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const harness = require('./e2e-real-agent.js');

function makeTmpDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), `faif-test-${prefix}-`));
}

// ----------------------------------------------------------- Spec Resolution

test('ERA 1: resolveAgentSpec correctly resolves known agents and roots', () => {
    const copilotSpec = harness.resolveAgentSpec('copilot', null, '');
    assert.equal(copilotSpec.agentId, 'copilot');
    assert.equal(copilotSpec.adapter, 'copilot');
    assert.equal(copilotSpec.adapterRoot, '.github');

    const clineSpec = harness.resolveAgentSpec('cline', null, '');
    assert.equal(clineSpec.agentId, 'cline');
    assert.equal(clineSpec.adapter, 'cline');
    assert.equal(clineSpec.adapterRoot, '.cline');

    const cursorSpec = harness.resolveAgentSpec('cursor', null, '');
    assert.equal(cursorSpec.agentId, 'cursor');
    assert.equal(cursorSpec.adapter, 'cursor');
    assert.equal(cursorSpec.adapterRoot, '.cursor');

    const claudeSpec = harness.resolveAgentSpec('claude', null, '');
    assert.equal(claudeSpec.agentId, 'claude');
    assert.equal(claudeSpec.adapter, 'claude');
    assert.equal(claudeSpec.adapterRoot, '.claude');

    const geminiSpec = harness.resolveAgentSpec('gemini', null, '');
    assert.equal(geminiSpec.agentId, 'gemini');
    assert.equal(geminiSpec.adapter, 'gemini');
    assert.equal(geminiSpec.adapterRoot, '.gemini/framework');

    const codexSpec = harness.resolveAgentSpec('codex', null, '');
    assert.equal(codexSpec.agentId, 'codex');
    assert.equal(codexSpec.adapter, 'codex');
    assert.equal(codexSpec.adapterRoot, '.agents/framework');
});

test('ERA 2: resolveAgentSpec infers adapter from command when agentId is primary or unset', () => {
    const fromCopilotCmd = harness.resolveAgentSpec('primary', null, 'copilot --prompt "{task}"');
    assert.equal(fromCopilotCmd.agentId, 'primary');
    assert.equal(fromCopilotCmd.adapter, 'copilot');
    assert.equal(fromCopilotCmd.adapterRoot, '.github');

    const fromClineCmd = harness.resolveAgentSpec('primary', null, 'cline.cmd --yolo "{task}"');
    assert.equal(fromClineCmd.agentId, 'primary');
    assert.equal(fromClineCmd.adapter, 'cline');
    assert.equal(fromClineCmd.adapterRoot, '.cline');

    const fallbackSpec = harness.resolveAgentSpec('primary', null, 'custom-agent "{task}"');
    assert.equal(fallbackSpec.agentId, 'primary');
    assert.equal(fallbackSpec.adapter, 'cline');
    assert.equal(fallbackSpec.adapterRoot, '.cline');
});

test('ERA 3: resolveAgentSpec honours explicit adapter override', () => {
    const customSpec = harness.resolveAgentSpec('my-custom-agent', 'copilot', 'node agent.js');
    assert.equal(customSpec.agentId, 'my-custom-agent');
    assert.equal(customSpec.adapter, 'copilot');
    assert.equal(customSpec.adapterRoot, '.github');
});

// ----------------------------------------------------------- Labels & Commands

test('ERA 4: readAgentLabel returns human-readable default labels or custom override', () => {
    assert.equal(harness.readAgentLabel('copilot', 'copilot'), 'GitHub Copilot');
    assert.equal(harness.readAgentLabel('cline', 'cline'), 'Cline');
    assert.equal(harness.readAgentLabel('cursor', 'cursor'), 'Cursor');
    assert.equal(harness.readAgentLabel('claude', 'claude'), 'Claude Code');
    assert.equal(harness.readAgentLabel('gemini', 'gemini'), 'Gemini CLI');
    assert.equal(harness.readAgentLabel('codex', 'codex'), 'Codex CLI');

    const prev = process.env.FAIF_REAL_AGENT_LABEL;
    process.env.FAIF_REAL_AGENT_LABEL = 'Custom Agent Label';
    try {
        assert.equal(harness.readAgentLabel('copilot', 'copilot'), 'Custom Agent Label');
    } finally {
        if (prev === undefined) delete process.env.FAIF_REAL_AGENT_LABEL;
        else process.env.FAIF_REAL_AGENT_LABEL = prev;
    }
});

test('ERA 4b: readAgentId ignores path-like argv and keeps the documented primary default', () => {
    const prev = process.env.FAIF_REAL_AGENT_ID;
    delete process.env.FAIF_REAL_AGENT_ID;
    try {
        // Under `node --test <file>` argv carries the test file path — a path-like
        // argument must never be mistaken for an agent id.
        assert.equal(harness.readAgentId(), 'primary');
        process.env.FAIF_REAL_AGENT_ID = 'copilot';
        assert.equal(harness.readAgentId(), 'copilot');
        process.env.FAIF_REAL_AGENT_ID = '';
        assert.equal(harness.readAgentId(), 'primary');
    } finally {
        if (prev === undefined) delete process.env.FAIF_REAL_AGENT_ID;
        else process.env.FAIF_REAL_AGENT_ID = prev;
    }
});

test('ERA 5: readCommand checks shared and agent-specific env vars', () => {
    const prevHost = process.env.FAIF_HOST_AGENT_COMMAND;
    const prevCopilot = process.env.FAIF_COPILOT_COMMAND;
    delete process.env.FAIF_HOST_AGENT_COMMAND;
    delete process.env.FAIF_COPILOT_COMMAND;

    try {
        assert.throws(
            () => harness.readCommand('copilot', 'copilot'),
            /FAIF_HOST_AGENT_COMMAND is not configured/,
        );

        process.env.FAIF_COPILOT_COMMAND = 'copilot --prompt "{task}"';
        assert.equal(harness.readCommand('copilot', 'copilot'), 'copilot --prompt "{task}"');

        process.env.FAIF_HOST_AGENT_COMMAND = 'shared-command "{task}"';
        assert.equal(harness.readCommand('copilot', 'copilot'), 'shared-command "{task}"');
    } finally {
        if (prevHost === undefined) delete process.env.FAIF_HOST_AGENT_COMMAND;
        else process.env.FAIF_HOST_AGENT_COMMAND = prevHost;
        if (prevCopilot === undefined) delete process.env.FAIF_COPILOT_COMMAND;
        else process.env.FAIF_COPILOT_COMMAND = prevCopilot;
    }
});

// ---------------------------------------------------- Provider refusal classification

test('ERA 5c: quota refusals are classified as provider refusals, not as lifecycle failures', () => {
    // The exact payload observed from Copilot CLI 1.0.43 during a real run. Before the
    // fix this produced REAL_AGENT_LIFECYCLE_ASSERTION_FAILED.
    const observed =
        '402 {"error":{"message":"You have exceeded your monthly quota","code":"quota_exceeded"}} (Request ID: 3BBD:C6EC2)';
    assert.equal(
        harness.isProviderRefusal(observed),
        true,
        '402 + quota_exceeded must be a provider refusal',
    );

    // The error code on its own, with or without the HTTP status.
    assert.equal(harness.isProviderRefusal('{"code":"quota_exceeded"}'), true);
    assert.equal(harness.isProviderRefusal('quota-exceeded'), true);
    assert.equal(harness.isProviderRefusal('Quota exceeded for this account.'), true);
    // Prose form, where the words appear in the opposite order.
    assert.equal(harness.isProviderRefusal('You have exceeded your monthly quota'), true);
    // HTTP 402 combined with a billing word, in either order.
    assert.equal(
        harness.isProviderRefusal('HTTP 402 Payment Required: insufficient credits'),
        true,
    );
    assert.equal(harness.isProviderRefusal('insufficient credits — 402'), true);

    // `free usage limit` also arrives without the trailing "reached".
    assert.equal(harness.isProviderRefusal('You have reached your free usage limit'), true);
    assert.equal(harness.isProviderRefusal('You have exceeded your free usage limit'), true);
});

test('ERA 5d: a bare 402 and ordinary failures are NOT provider refusals', () => {
    // 402 is only a signal next to a quota/billing word. A status number or a byte
    // count in unrelated output must not be classified as a provider refusal.
    assert.equal(
        harness.isProviderRefusal('read ECONNRESET after 402 bytes'),
        false,
        '402 as a byte count',
    );
    assert.equal(
        harness.isProviderRefusal('HTTP 402 from the upstream proxy'),
        false,
        '402 without quota context',
    );
    assert.equal(
        harness.isProviderRefusal('at line 402 of the config file'),
        false,
        '402 as a line number',
    );

    // Ordinary agent/command failures keep their own categories.
    assert.equal(
        harness.isProviderRefusal('error: too many arguments. Expected 0 arguments but got 12.'),
        false,
    );
    assert.equal(
        harness.isProviderRefusal("ENOENT: no such file or directory, scandir '.github\\triggers'"),
        false,
    );
    assert.equal(harness.isProviderRefusal('FAIF_E2E_INITIAL_VERIFICATION_FAIL'), false);
    assert.equal(
        harness.isProviderRefusal("I'll create the `initial-agent.txt` file. Done!"),
        false,
    );
    assert.equal(harness.isProviderRefusal(''), false);
    assert.equal(harness.isProviderRefusal(null), false);
    assert.equal(harness.isProviderRefusal(undefined), false);
});

test('ERA 5e: the pre-existing provider-refusal cases still classify as refusals', () => {
    // Every pattern the classifier had before this change must keep working.
    for (const text of [
        'Access denied by policy settings',
        'policy setting may be preventing access',
        'policy settings may be preventing access',
        'Daily free model limit reached',
        'free usage limit reached',
        'usage limit exceeded',
        'rate limit exceeded',
        '401 Unauthorized',
        '403 Forbidden',
        'You are not logged in',
    ]) {
        assert.equal(harness.isProviderRefusal(text), true, text);
    }
});

// ----------------------------------------------------------- Command pre-flight

test('ERA 5b: the pre-flight renders placeholders before tokenizing, and still refuses unsafe syntax', () => {
    // Single-pass substitution, like the runtime: a value that itself contains a
    // placeholder must not be expanded a second time.
    assert.equal(
        harness.renderCommandTemplate('node agent.js --task {task} --project {project}', {
            task: '{project}',
            project: '/tmp/p',
        }),
        'node agent.js --task {project} --project /tmp/p',
    );

    const host = makeTmpDir('preflight');
    harness.installHost(host, makeTmpDir('home'), 'cline');

    // The documented host commands carry placeholders — quoted and unquoted — and both
    // must pass: the runtime renders them before tokenizing.
    assert.equal(
        harness.assertCommandIsSafe(
            host,
            'cline.cmd --yolo --json -c "{project}" "{task}"',
            'cline',
            {
                task: 'fix the form',
                project: host,
            },
        ),
        true,
    );
    assert.equal(
        harness.assertCommandIsSafe(host, 'node agent.js --task {task}', 'cline', {
            task: 'fix the form',
            project: host,
        }),
        true,
    );

    // Real shell syntax is still refused, both in the template ...
    for (const unsafe of [
        'agent.cmd a ; calc',
        'agent.cmd a | more',
        'agent.cmd `whoami`',
        'agent.cmd a & calc',
    ]) {
        assert.throws(
            () => harness.assertCommandIsSafe(host, unsafe, 'cline', { task: 't', project: host }),
            /UNSAFE_COMMAND_SYNTAX/,
            unsafe,
        );
    }
    // ... and in the task text the invocation will actually carry.
    assert.throws(
        () =>
            harness.assertCommandIsSafe(host, 'node agent.js --task {task}', 'cline', {
                task: 'fix it ; rm -rf /',
                project: host,
            }),
        /UNSAFE_COMMAND_SYNTAX/,
    );
});

// ----------------------------------------------------------- Fixture Writing

test('ERA 6: writeFixture ignores all adapter roots and wires execution.adapterId in registry', () => {
    const tmp = makeTmpDir('fixture');
    harness.writeFixture(tmp, {
        agentId: 'copilot',
        agentLabel: 'GitHub Copilot',
        adapter: 'copilot',
        adapterRoot: '.github',
        command: 'copilot --prompt "{task}"',
    });

    const gitignore = fs.readFileSync(path.join(tmp, '.gitignore'), 'utf8');
    assert.ok(gitignore.includes('.github/'), '.gitignore must ignore .github/');
    assert.ok(gitignore.includes('.cline/'), '.gitignore must ignore .cline/');
    assert.ok(gitignore.includes('.faif/'), '.gitignore must ignore .faif/');

    const registry = JSON.parse(
        fs.readFileSync(path.join(tmp, 'config', 'agent-registry-v1.json'), 'utf8'),
    );
    assert.equal(registry.agents.length, 1);
    assert.equal(registry.agents[0].id, 'copilot');
    assert.equal(registry.agents[0].name, 'GitHub Copilot');
    assert.equal(registry.agents[0].execution?.adapterId, 'copilot');
    assert.equal(registry.agents[0].command, 'copilot --prompt "{task}"');
});

// ----------------------------------------------------------- Installation

test('ERA 7: installHost installs Copilot payload and records framework-location.json', () => {
    const tmp = makeTmpDir('install-copilot');
    const tmpHome = makeTmpDir('home');
    const result = harness.installHost(tmp, tmpHome, 'copilot');

    assert.equal(result.adapter, 'copilot');
    assert.equal(result.hostRuntimeDir, '.github/runtime');
    assert.ok(fs.existsSync(path.join(tmp, '.github', 'runtime', 'scripts', 'runtime.js')));
    assert.ok(fs.existsSync(path.join(tmp, '.github', 'copilot-instructions.md')));

    const scriptPath = harness.installedScript(tmp, 'runtime.js', 'copilot');
    assert.ok(scriptPath.endsWith(path.join('.github', 'runtime', 'scripts', 'runtime.js')));
    assert.ok(fs.existsSync(scriptPath));
});

test('ERA 8: installHost installs Cline payload and records framework-location.json', () => {
    const tmp = makeTmpDir('install-cline');
    const tmpHome = makeTmpDir('home');
    const result = harness.installHost(tmp, tmpHome, 'cline');

    assert.equal(result.adapter, 'cline');
    assert.equal(result.hostRuntimeDir, '.cline/runtime');
    assert.ok(fs.existsSync(path.join(tmp, '.cline', 'runtime', 'scripts', 'runtime.js')));
    assert.ok(fs.existsSync(path.join(tmp, '.cline', 'rules', '00-faif-runtime.md')));

    const scriptPath = harness.installedScript(tmp, 'runtime.js', 'cline');
    assert.ok(scriptPath.endsWith(path.join('.cline', 'runtime', 'scripts', 'runtime.js')));
    assert.ok(fs.existsSync(scriptPath));
});

// ----------------------------------------------------------- Layer root policy

test('ERA 8b: resolveHostLayerRoot leaves layer-based installs alone and routes native-config installs explicitly', () => {
    const clineHost = makeTmpDir('layer-cline');
    const copilotHost = makeTmpDir('layer-copilot');
    const clinePayload = harness.installHost(clineHost, makeTmpDir('home'), 'cline');
    const copilotPayload = harness.installHost(copilotHost, makeTmpDir('home'), 'copilot');

    const clineLayer = harness.resolveHostLayerRoot(clineHost, 'cline');
    assert.equal(clineLayer.nativeConfigOnly, false);
    assert.equal(clineLayer.layerRoot, null, 'a layer-based host must resolve its own layers');

    const copilotLayer = harness.resolveHostLayerRoot(copilotHost, 'copilot');
    assert.equal(copilotLayer.nativeConfigOnly, true);
    assert.ok(
        copilotLayer.layerRoot,
        'a native-config host is given the canonical layer root through FAIF_LAYER_ROOT',
    );

    // The payloads themselves are intact and adapter-specific in both cases.
    assert.ok(clinePayload.hostRuntimeDir.includes('.cline'));
    assert.ok(copilotPayload.hostRuntimeDir.includes('.github'));
});

// ----------------------------------------------------------- E2E Mock Execution

test('ERA 9: runE2E completes full lifecycle with a simulated agent under Copilot adapter', async () => {
    const shimDir = makeTmpDir('shim-copilot');
    const shimScript = path.join(shimDir, 'simulated-agent.js');
    const shimSource = `'use strict';
const fs = require('fs');
if (fs.existsSync('initial-agent.txt')) {
  fs.writeFileSync('artifact.txt', 'PASS\\n');
} else {
  fs.writeFileSync('initial-agent.txt', 'INITIAL_AGENT_RAN\\n');
  fs.writeFileSync('artifact.txt', 'BROKEN\\n');
}
process.exit(0);
`;
    fs.writeFileSync(shimScript, shimSource);

    const command = `"${process.execPath}" "${shimScript}" --task "{task}"`;
    const result = await harness.runE2E({
        agentId: 'copilot',
        adapter: 'copilot',
        command,
    });

    assert.equal(
        result.status,
        'PASS',
        `result status must be PASS: ${JSON.stringify(result.eventProblems || result.reason)}`,
    );
    assert.equal(result.code, 'REAL_AGENT_LIFECYCLE_PASS');
    assert.equal(result.adapter, 'copilot');
    assert.equal(result.agentId, 'copilot');
    assert.equal(result.assertions.selectedAgent, true);
    assert.equal(result.assertions.initialVerificationFailed, true);
    assert.equal(result.assertions.reworkCreated, true);
    assert.equal(result.assertions.secondAgentRun, true);
    assert.equal(result.assertions.artifactPass, true);
    assert.equal(result.assertions.initialAgentRan, true);
    assert.equal(result.assertions.finalVerificationPassed, true);
    assert.equal(result.assertions.lifecycleComplete, true);
    assert.equal(result.assertions.integrity, 'PASS');
    assert.equal(result.assertions.eventSchema, 'PASS');
    assert.equal(result.installedHost.provenance.foreignModules, 0, 'zero checkout modules loaded');
    assert.ok(result.installedHost.hostRuntimeDir.includes('.github'));
    // Copilot is native-config-only by contract: no layer directories in the install, so
    // the canonical layers are reached through the documented FAIF_LAYER_ROOT channel —
    // and that fact is reported, not hidden.
    assert.equal(result.installedHost.layerRoot.nativeConfigOnly, true);
    assert.equal(result.installedHost.layerRoot.via, 'env:FAIF_LAYER_ROOT');
});

test('ERA 10: runE2E completes full lifecycle with a simulated agent under Cline adapter', async () => {
    const shimDir = makeTmpDir('shim-cline');
    const shimScript = path.join(shimDir, 'simulated-agent.js');
    const shimSource = `'use strict';
const fs = require('fs');
if (fs.existsSync('initial-agent.txt')) {
  fs.writeFileSync('artifact.txt', 'PASS\\n');
} else {
  fs.writeFileSync('initial-agent.txt', 'INITIAL_AGENT_RAN\\n');
  fs.writeFileSync('artifact.txt', 'BROKEN\\n');
}
process.exit(0);
`;
    fs.writeFileSync(shimScript, shimSource);

    const command = `"${process.execPath}" "${shimScript}" --task "{task}"`;
    const result = await harness.runE2E({
        agentId: 'cline',
        adapter: 'cline',
        command,
    });

    assert.equal(
        result.status,
        'PASS',
        `result status must be PASS: ${JSON.stringify(result.eventProblems || result.reason)}`,
    );
    assert.equal(result.code, 'REAL_AGENT_LIFECYCLE_PASS');
    assert.equal(result.adapter, 'cline');
    assert.equal(result.agentId, 'cline');
    assert.equal(result.assertions.selectedAgent, true);
    assert.equal(result.assertions.lifecycleComplete, true);
    assert.equal(result.installedHost.provenance.foreignModules, 0, 'zero checkout modules loaded');
    assert.ok(result.installedHost.hostRuntimeDir.includes('.cline'));
    // Cline installs its own FAIF layers: the run must never need FAIF_LAYER_ROOT.
    assert.equal(result.installedHost.layerRoot.nativeConfigOnly, false);
    assert.equal(result.installedHost.layerRoot.via, 'installed-adapter-root');
});
