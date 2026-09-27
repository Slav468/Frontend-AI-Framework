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

// The runtime under test is the FAIF copy INSTALLED INTO the temporary host, not
// the framework checkout. Everything the lifecycle needs (runtime, event schema,
// integrity, host-command adapter) is required from `<host>/.cline/runtime` after
// a real install, and the harness proves it: a checkout module being loaded while
// driving the host is a failure, not a detail.
function installedScript(root, name) { return path.join(root, '.cline', 'runtime', 'scripts', name); }

function readAgentId() {
  return String(process.env.FAIF_REAL_AGENT_ID || 'primary').trim();
}
function readAgentLabel(agentId) {
  return String(process.env.FAIF_REAL_AGENT_LABEL || agentId).trim() || agentId;
}
function readCommand() {
  const c = String(process.env.FAIF_HOST_AGENT_COMMAND || '').trim();
  if (!c) throw new Error('FAIF_HOST_AGENT_COMMAND is not configured');
  return c;
}
// The command is tokenized by the INSTALLED copy of secure-command, after the
// install: the harness itself must not pull a framework-checkout module into the
// process, otherwise "the host runtime used the installed payload" is unverifiable.
function assertCommandIsSafe(root, command) {
  const { tokenize } = require(installedScript(root, 'secure-command.js'));
  tokenize(command);
  return true;
}
function stages(pass) {
  const v = pass ? 'PASS' : 'FAIL';
  return { realAgent: v, fullLifecycle: v, initialVerification: v, rework: v, secondAgentRun: v, finalVerification: v, lifecycleCompletion: v };
}
function unavailable(reason) { return { status: 'FAIL', code: 'REAL_AGENT_UNAVAILABLE', reason, stages: stages(false) }; }
function printResult(result) { for (const [k, v] of Object.entries(result.stages)) console.log(`${k}: ${v}`); console.log(JSON.stringify(result, null, 2)); }
function writeFixture(root) {
  fs.mkdirSync(path.join(root, 'config'), { recursive: true });
  // All four gates FAIF verification runs (typecheck, lint, test, build) exist, so
  // the accepted attempt is a strict PASS instead of a WARN caused by missing
  // scripts. gates.js is the deterministic no-op stand-in for the three that are
  // irrelevant to this fixture; the `test` gate is the real one.
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ private: true, scripts: { typecheck: 'node gates.js typecheck', lint: 'node gates.js lint', test: 'node verify-fixture.js', build: 'node gates.js build' } }) + '\n');
  fs.writeFileSync(path.join(root, 'gates.js'), "'use strict';\nconsole.log(process.argv[2] + ': OK');\n");
  // `.cline/` is the installed FAIF copy: host tooling, not implementation work.
  // Ignoring it keeps changed-file accounting about what the agent actually did.
  fs.writeFileSync(path.join(root, '.gitignore'), '.faif/\n.cline/\nnode_modules/\n');
  fs.writeFileSync(path.join(root, ARTIFACT), 'BROKEN\n');
  fs.writeFileSync(path.join(root, 'verify-fixture.js'), "const fs=require('fs');const events=fs.existsSync('.faif/runtime-events.jsonl')?fs.readFileSync('.faif/runtime-events.jsonl','utf8'):'';if(!events.includes('\\\"type\\\":\\\"runtime.verification\\\"')){console.error('FAIF_E2E_INITIAL_VERIFICATION_FAIL');process.exit(1)}if(!fs.existsSync('initial-agent.txt')){console.error('FAIF_E2E_INITIAL_AGENT_OUTPUT_MISSING');process.exit(1)}if(fs.readFileSync('artifact.txt','utf8').trim()!=='PASS'){console.error('FAIF_E2E_FIXTURE_INVALID');process.exit(1)}console.log('FAIF_E2E_FIXTURE_PASS');\n");
  const agentId = readAgentId();
  fs.writeFileSync(path.join(root, 'config', 'agent-registry-v1.json'), JSON.stringify({ version: 1, agents: [{ id: agentId, role: 'primary', name: readAgentLabel(agentId), provider: agentId, command: process.env.FAIF_HOST_AGENT_COMMAND, enabled: true, capabilities: ['implement', 'verify', 'rework'], health: { status: 'unknown', maxConsecutiveFailures: 2 } }], fallbackPolicy: { enabled: false, statusesAllowed: ['healthy', 'unknown'] } }) + '\n');
  if (spawnSync('git', ['init'], { cwd: root }).status !== 0) throw new Error('fixture git init failed');
}
// Install FAIF into the temporary host exactly as a real user would, then report
// the payload the lifecycle will execute from.
function installHost(root, tmpHome) {
  const env = { ...process.env, CLINE_HOME: path.join(tmpHome, 'cline-home') };
  delete env.FAIF_ROOT; delete env.FAIF_HOME; delete env.FAIF_LAYER_ROOT;
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${root}`], { cwd: FRAMEWORK_ROOT, encoding: 'utf8', env });
  if (r.status !== 0) throw new Error(`FAIF install failed: ${r.stdout}${r.stderr}`);
  const scripts = path.join(root, '.cline', 'runtime', 'scripts');
  const required = ['runtime.js', 'event-schema.js', 'runtime-integrity.js', 'host-agent-adapter.js', 'context-engine.js', 'route-task.js', 'version-resolver.js'];
  const missing = required.filter((n) => !fs.existsSync(path.join(scripts, n)));
  if (missing.length) throw new Error(`installed payload is incomplete: ${missing.join(', ')}`);
  return { scripts, installed: required.length, required };
}

// Provenance: nothing from the framework checkout may be loaded while the host
// runtime runs. The harness itself (scripts/test) is excluded explicitly.
function assertInstalledProvenance(root) {
  const harnessDir = path.join(FRAMEWORK_ROOT, 'scripts', 'test') + path.sep;
  const foreign = Object.keys(require.cache).filter((f) => f.startsWith(FRAMEWORK_ROOT + path.sep + 'scripts' + path.sep) && !f.startsWith(harnessDir));
  if (foreign.length) throw new Error(`framework checkout modules were loaded by the host runtime: ${foreign.join(', ')}`);
  const runtime = installedScript(root, 'runtime.js');
  if (!require.resolve(runtime).startsWith(root)) throw new Error('the runtime under test does not resolve inside the host');
  return { runtime: require.resolve(runtime), foreignModules: foreign.length };
}

function adapter(root) { return `${quote(process.execPath)} ${quote(installedScript(root, 'host-agent-adapter.js'))} --project=${quote(root)} --task="{task}"`; }
function readState(root) { return JSON.parse(fs.readFileSync(path.join(root, '.faif', 'runtime-state.json'))); }
function ordered(rows) {
  const t = rows.map(x => x.type), f = x => t.indexOf(x), l = x => t.lastIndexOf(x);
  const p = [f('runtime.start'), f('runtime.agent-selection'), f('runtime.routed'), f('runtime.implementation'), f('runtime.verification'), f('runtime.rework'), l('runtime.verification'), f('runtime.complete')];
  return p.every(x => x >= 0) && p.every((x, i) => !i || x > p[i - 1]);
}

async function runE2E() {
  const agentId = readAgentId();
  const agentLabel = readAgentLabel(agentId);
  let command;
  try { command = readCommand(); } catch (error) { return unavailable(error.message); }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-real-agent-e2e-'));
  const task = 'Create initial-agent.txt containing INITIAL_AGENT_RAN. Leave artifact.txt containing BROKEN and do not modify verify-fixture.js.';
  const previous = process.env.FAIF_HOST_AGENT_COMMAND;
  process.env.FAIF_HOST_AGENT_COMMAND = command;
  writeFixture(root);
  let payload, provenance, runtime, eventSchema, runtimeIntegrity;
  try {
    // The lifecycle runs from the installed payload, not from this checkout.
    payload = installHost(root, path.dirname(root));
    runtime = require(installedScript(root, 'runtime.js'));
    eventSchema = require(installedScript(root, 'event-schema.js'));
    runtimeIntegrity = require(installedScript(root, 'runtime-integrity.js'));
    assertCommandIsSafe(root, command);
    provenance = assertInstalledProvenance(root);
  } catch (error) {
    if (previous === undefined) delete process.env.FAIF_HOST_AGENT_COMMAND; else process.env.FAIF_HOST_AGENT_COMMAND = previous;
    return { status: 'FAIL', code: 'E2E_INSTALL_FAILED', reason: error.message, stages: stages(false) };
  }
  let result;
  try {
    result = await runtime.run(root, task, { paths: [ARTIFACT, 'initial-agent.txt'], implementCommand: adapter(root), reworkCommand: `${quote(process.execPath)} ${quote(installedScript(root, 'host-agent-adapter.js'))} --project=${quote(root)} --task="{task} Read persisted FAIF verification evidence and repair the fixture artifact."`, maxAttempts: 2, maxFiles: 12, agentTimeoutMs: 10 * 60 * 1000, force: true });
  } catch (error) { return { status: 'FAIL', code: 'E2E_EXECUTION_ERROR', reason: error.message, stages: stages(false), installedHost: payload, provenance }; }
  finally { if (previous === undefined) delete process.env.FAIF_HOST_AGENT_COMMAND; else process.env.FAIF_HOST_AGENT_COMMAND = previous; }
  const persisted = readState(root), rows = eventSchema.read(root), eventResult = eventSchema.validateEvents(rows), integrityResult = runtimeIntegrity.check(root);
  const implementationOutput = `${persisted.implementation?.stdout || ''}\n${persisted.implementation?.stderr || ''}`;
  if (/Access denied by policy settings|policy setting may be preventing access|Daily free model limit reached|free usage limit reached/i.test(implementationOutput)) return { ...unavailable('The configured host agent reported a provider access or usage-limit refusal'), workspace: root, runId: persisted.runId, agent: agentLabel };
  const first = persisted.attempts?.[0] || {}, second = persisted.attempts?.[1] || {};
  const artifactPass = fs.existsSync(path.join(root, ARTIFACT)) && fs.readFileSync(path.join(root, ARTIFACT), 'utf8').trim() === 'PASS';
  const initialAgentRan = fs.existsSync(path.join(root, 'initial-agent.txt')) && fs.readFileSync(path.join(root, 'initial-agent.txt'), 'utf8').trim() === 'INITIAL_AGENT_RAN';
  const finalVerificationAccepted = second.verification?.status === 'PASS' || (second.verification?.status === 'WARN' && (second.verification?.summary?.hardFailures || 0) === 0 && second.verificationMetrics?.confidence?.accepted === true);
  // Reported separately: the strict-PASS case is what this fixture is built for,
  // so a tolerated WARN must be visible rather than hidden behind the aggregate.
  const finalVerificationStatus = second.verification?.status || null;
  // Why the accepted attempt ended where it did. A tolerated WARN must be
  // explained by the report itself, not discovered by hand afterwards.
  const finalVerificationDetail = second.verification ? {
    status: second.verification.status,
    hardFailures: second.verification.summary?.hardFailures ?? null,
    warnings: second.verification.summary?.warnings ?? null,
    gates: (second.verification.checks?.qualityGates || []).map((g) => `${g.id}:${g.status}`),
    changedFiles: second.verification.checks?.changedFiles?.changedFiles ?? null,
    changedFilesLimit: second.verification.checks?.changedFiles?.maxFiles ?? null,
    taskSignal: second.verification.checks?.taskSignal?.status || null,
    taskSignalReason: second.verification.checks?.taskSignal?.reason || null,
    selfReview: second.selfReview?.status || null,
    confidenceAccepted: second.verificationMetrics?.confidence?.accepted ?? null,
  } : null;
  const initialFail = first.verification?.status === 'FAIL', reworkCreated = Boolean(first.rework) && rows.some(x => x.type === 'runtime.rework' && x.attempt === 1), secondRun = first.rework?.status === 'PASS' && finalVerificationAccepted;
  const selectedAgent = persisted.agentSelection?.selected?.id === agentId, correlation = rows.length > 0 && rows.every(x => x.runId === persisted.runId) && new Set(rows.map(x => x.eventId)).size === rows.length;
  const complete = persisted.status === 'PASS' && rows.at(-1)?.type === 'runtime.complete' && eventResult.status === 'PASS' && integrityResult.status === 'PASS';
  // Installed-host evidence, not an assumption: the payload the run executed from,
  // plus proof that no framework-checkout module took part in the lifecycle.
  const installedHost = { ...payload, provenance, changedFiles: persisted.impact?.changedFiles || [], verificationStatuses: (persisted.attempts || []).map(x => x.verification?.status), finalVerificationStatus, finalVerificationDetail };
  const passed = initialFail && reworkCreated && secondRun && artifactPass && initialAgentRan && selectedAgent && correlation && ordered(rows) && complete;
  return { status: passed ? 'PASS' : 'FAIL', code: passed ? 'REAL_AGENT_LIFECYCLE_PASS' : 'REAL_AGENT_LIFECYCLE_ASSERTION_FAILED', workspace: root, runId: persisted.runId, agent: agentLabel, agentId, attempts: persisted.attempts?.length || 0, eventCount: rows.length, stages: stages(passed), installedHost, assertions: { selectedAgent, initialVerificationFailed: initialFail, reworkCreated, secondAgentRun: secondRun, artifactPass, initialAgentRan, finalVerificationPassed: finalVerificationAccepted, lifecycleComplete: complete, eventOrder: ordered(rows), correlation, eventSchema: eventResult.status, integrity: integrityResult.status }, eventSequence: rows.map(x => x.type), eventProblems: eventResult.problems, integrityProblems: integrityResult.problems };
}

runE2E().then((result) => { printResult(result); process.exitCode = result.status === 'PASS' ? 0 : 1; }).catch((error) => { printResult({ status: 'FAIL', code: 'E2E_HARNESS_ERROR', reason: error.message, stages: stages(false) }); process.exitCode = 1; });
