#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const runtime = require(path.join(ROOT, 'scripts', 'runtime.js'));
const eventSchema = require(path.join(ROOT, 'scripts', 'event-schema.js'));
const runtimeIntegrity = require(path.join(ROOT, 'scripts', 'runtime-integrity.js'));
const { tokenize } = require(path.join(ROOT, 'scripts', 'secure-command.js'));
const ADAPTER = path.join(ROOT, 'scripts', 'host-agent-adapter.js');
const ARTIFACT = 'artifact.txt';
const quote = (v) => `"${String(v).replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;

function findLoader() {
  if (process.env.FAIF_COPILOT_LOADER_PATH && fs.existsSync(process.env.FAIF_COPILOT_LOADER_PATH)) return process.env.FAIF_COPILOT_LOADER_PATH;
  for (const root of [process.env.APPDATA, process.env.USERPROFILE, process.env.HOME].filter(Boolean)) {
    for (const p of [path.join(root, 'npm', 'node_modules', '@github', 'copilot', 'npm-loader.js'), path.join(root, 'AppData', 'Roaming', 'npm', 'node_modules', '@github', 'copilot', 'npm-loader.js')]) if (fs.existsSync(p)) return p;
  }
  return null;
}
function loaderAvailable(loader) {
  if (!loader) return false;
  const r = spawnSync(process.execPath, [loader, '--version'], { encoding: 'utf8', timeout: 15000 });
  return r.status === 0 && String(r.stdout || '').includes('GitHub Copilot CLI');
}
function readCommand() {
  const c = String(process.env.FAIF_HOST_AGENT_COMMAND || '').trim();
  if (!c) throw new Error('FAIF_HOST_AGENT_COMMAND is not configured');
  tokenize(c);
  return c;
}
function isCopilotCommand(c, loader) {
  const t = tokenize(c), exe = t[0].toLowerCase(), p = loader ? path.resolve(loader).toLowerCase() : '';
  return exe === 'copilot' || exe.endsWith('copilot.cmd') || exe.endsWith('copilot.exe') || t.some(x => p && path.resolve(x).toLowerCase() === p);
}
function stages(pass) {
  const v = pass ? 'PASS' : 'FAIL';
  return { realAgent: v, fullLifecycle: v, initialVerification: v, rework: v, secondAgentRun: v, finalVerification: v, lifecycleCompletion: v };
}
function unavailable(reason) { return { status: 'FAIL', code: 'REAL_AGENT_UNAVAILABLE', reason, stages: stages(false) }; }
function printResult(result) { for (const [k, v] of Object.entries(result.stages)) console.log(`${k}: ${v}`); console.log(JSON.stringify(result, null, 2)); }
function writeFixture(root) {
  fs.mkdirSync(path.join(root, 'config'), { recursive: true });
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ private: true, scripts: { test: 'node verify-fixture.js' } }) + '\n');
  fs.writeFileSync(path.join(root, '.gitignore'), '.faif/\n');
  fs.writeFileSync(path.join(root, ARTIFACT), 'BROKEN\n');
  fs.writeFileSync(path.join(root, 'verify-fixture.js'), "const fs=require('fs');const events=fs.existsSync('.faif/runtime-events.jsonl')?fs.readFileSync('.faif/runtime-events.jsonl','utf8'):'';if(!events.includes('\\\"type\\\":\\\"runtime.verification\\\"')){console.error('FAIF_E2E_INITIAL_VERIFICATION_FAIL');process.exit(1)}if(!fs.existsSync('initial-agent.txt')){console.error('FAIF_E2E_INITIAL_AGENT_OUTPUT_MISSING');process.exit(1)}if(fs.readFileSync('artifact.txt','utf8').trim()!=='PASS'){console.error('FAIF_E2E_FIXTURE_INVALID');process.exit(1)}console.log('FAIF_E2E_FIXTURE_PASS');\n");
  fs.writeFileSync(path.join(root, 'config', 'agent-registry-v1.json'), JSON.stringify({ version: 1, agents: [{ id: 'copilot', role: 'primary', command: process.env.FAIF_HOST_AGENT_COMMAND, enabled: true, capabilities: ['implement', 'verify', 'rework'], health: { status: 'unknown', maxConsecutiveFailures: 2 } }], fallbackPolicy: { enabled: false, statusesAllowed: ['healthy', 'unknown'] } }) + '\n');
  if (spawnSync('git', ['init'], { cwd: root }).status !== 0) throw new Error('fixture git init failed');
}
function adapter(root) { return `${quote(process.execPath)} ${quote(ADAPTER)} --project=${quote(root)} --task="{task}"`; }
function readState(root) { return JSON.parse(fs.readFileSync(path.join(root, '.faif', 'runtime-state.json'))); }
function ordered(rows) {
  const t = rows.map(x => x.type), f = x => t.indexOf(x), l = x => t.lastIndexOf(x);
  const p = [f('runtime.start'), f('runtime.agent-selection'), f('runtime.routed'), f('runtime.implementation'), f('runtime.verification'), f('runtime.rework'), l('runtime.verification'), f('runtime.complete')];
  return p.every(x => x >= 0) && p.every((x, i) => !i || x > p[i - 1]);
}

async function runE2E() {
  const loader = findLoader();
  if (!loaderAvailable(loader)) return unavailable('GitHub Copilot CLI loader is not available');
  let command;
  try { command = readCommand(); } catch (error) { return unavailable(error.message); }
  if (!isCopilotCommand(command, loader)) return unavailable('FAIF_HOST_AGENT_COMMAND does not identify GitHub Copilot CLI');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-real-agent-e2e-'));
  const task = 'Create initial-agent.txt containing INITIAL_AGENT_RAN. Leave artifact.txt containing BROKEN and do not modify verify-fixture.js.';
  const previous = process.env.FAIF_HOST_AGENT_COMMAND;
  process.env.FAIF_HOST_AGENT_COMMAND = command;
  writeFixture(root);
  let result;
  try {
    result = await runtime.run(root, task, { paths: [ARTIFACT, 'initial-agent.txt'], implementCommand: adapter(root), reworkCommand: `${quote(process.execPath)} ${quote(ADAPTER)} --project=${quote(root)} --task="{task} Read persisted FAIF verification evidence and repair the fixture artifact."`, maxAttempts: 2, maxFiles: 12, agentTimeoutMs: 10 * 60 * 1000, force: true });
  } catch (error) { return { status: 'FAIL', code: 'E2E_EXECUTION_ERROR', reason: error.message, stages: stages(false) }; }
  finally { if (previous === undefined) delete process.env.FAIF_HOST_AGENT_COMMAND; else process.env.FAIF_HOST_AGENT_COMMAND = previous; }
  const persisted = readState(root), rows = eventSchema.read(root), eventResult = eventSchema.validateEvents(rows), integrityResult = runtimeIntegrity.check(root);
  const implementationOutput = `${persisted.implementation?.stdout || ''}\n${persisted.implementation?.stderr || ''}`;
  if (/Access denied by policy settings|policy setting may be preventing access/i.test(implementationOutput)) return { ...unavailable('GitHub Copilot CLI is unavailable under the current policy'), workspace: root, runId: persisted.runId };
  const first = persisted.attempts?.[0] || {}, second = persisted.attempts?.[1] || {};
  const artifactPass = fs.existsSync(path.join(root, ARTIFACT)) && fs.readFileSync(path.join(root, ARTIFACT), 'utf8').trim() === 'PASS';
  const initialAgentRan = fs.existsSync(path.join(root, 'initial-agent.txt')) && fs.readFileSync(path.join(root, 'initial-agent.txt'), 'utf8').trim() === 'INITIAL_AGENT_RAN';
  const initialFail = first.verification?.status === 'FAIL', reworkCreated = Boolean(first.rework) && rows.some(x => x.type === 'runtime.rework' && x.attempt === 1), secondRun = first.rework?.status === 'PASS' && second.verification?.status === 'PASS';
  const selectedCopilot = persisted.agentSelection?.selected?.id === 'copilot', correlation = rows.length > 0 && rows.every(x => x.runId === persisted.runId) && new Set(rows.map(x => x.eventId)).size === rows.length;
  const complete = persisted.status === 'PASS' && rows.at(-1)?.type === 'runtime.complete' && eventResult.status === 'PASS' && integrityResult.status === 'PASS';
  const passed = initialFail && reworkCreated && secondRun && artifactPass && initialAgentRan && selectedCopilot && correlation && ordered(rows) && complete;
  return { status: passed ? 'PASS' : 'FAIL', code: passed ? 'REAL_AGENT_LIFECYCLE_PASS' : 'REAL_AGENT_LIFECYCLE_ASSERTION_FAILED', workspace: root, runId: persisted.runId, agent: 'copilot', attempts: persisted.attempts?.length || 0, eventCount: rows.length, stages: stages(passed), assertions: { selectedCopilot, initialVerificationFailed: initialFail, reworkCreated, secondAgentRun: secondRun, artifactPass, initialAgentRan, finalVerificationPassed: second.verification?.status === 'PASS', lifecycleComplete: complete, eventOrder: ordered(rows), correlation, eventSchema: eventResult.status, integrity: integrityResult.status }, eventSequence: rows.map(x => x.type), eventProblems: eventResult.problems, integrityProblems: integrityResult.problems };
}

runE2E().then((result) => { printResult(result); process.exitCode = result.status === 'PASS' ? 0 : 1; }).catch((error) => { printResult({ status: 'FAIL', code: 'E2E_HARNESS_ERROR', reason: error.message, stages: stages(false) }); process.exitCode = 1; });
