// Agent Installation Contract v1 tests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..', '..');
const INSTALL = path.join(ROOT, 'scripts', 'install-agent.js');
const contract = require(path.join(ROOT, 'scripts', 'agent-installation.js'));

function envFor(home) {
  return { ...process.env, CLINE_HOME: path.join(home, '.cline'), CLAUDE_HOME: path.join(home, '.claude'), CURSOR_HOME: path.join(home, '.cursor'), CODEX_HOME: path.join(home, '.agents', 'codex'), GEMINI_HOME: path.join(home, '.gemini') };
}

test('installation contract is valid and requires core globally / all project skills', () => {
  const result = contract.validateManifest(ROOT);
  assert.equal(result.valid, true, result.errors.join('\n'));
  assert.equal(result.manifest.skillTiers.global, 'core');
  assert.equal(result.manifest.skillTiers.project, 'all');
  assert.deepEqual(contract.getAgentPlan('cline').globalLayers, ['policies', 'rules', 'workflows']);
});

test('global Cline install exports only core skills and stamps global scope', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-global-'));
  const r = spawnSync(process.execPath, [INSTALL, 'cline', '--global'], { cwd: ROOT, env: envFor(tmp), encoding: 'utf8' });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  const skills = path.join(tmp, '.cline', 'skills');
  const core = fs.readFileSync(path.join(ROOT, 'skills', 'api', 'authentication.md'), 'utf8');
  assert.ok(fs.existsSync(path.join(skills, 'authentication', 'SKILL.md')));
  assert.match(core, /tier: core/);
  assert.equal(fs.existsSync(path.join(skills, 'network-optimization', 'SKILL.md')), false);
  const stamp = JSON.parse(fs.readFileSync(path.join(tmp, '.cline', 'agent-version.json'), 'utf8'));
  assert.equal(stamp.installationScope, 'global');
  assert.equal(stamp.globalSkillTier, 'core');
});

test('project Cline install never mutates the global skill catalog', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-project-'));
  const home = path.join(tmp, 'home');
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const env = envFor(home);
  const seed = path.join(home, '.cline', 'skills', 'user-skill', 'SKILL.md');
  fs.mkdirSync(path.dirname(seed), { recursive: true });
  fs.writeFileSync(seed, '# user skill\n');
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], { cwd: ROOT, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.equal(fs.readFileSync(seed, 'utf8'), '# user skill\n');
  assert.equal(fs.existsSync(path.join(project, '.cline', 'skills')), false);
  assert.match(r.stdout, /native global skills unchanged/);
});

test('both scope performs global baseline then project integration', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-both-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`, '--both'], { cwd: ROOT, env: envFor(tmp), encoding: 'utf8' });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.ok(fs.existsSync(path.join(tmp, '.cline', 'agent-version.json')));
  assert.ok(fs.existsSync(path.join(project, '.cline', 'agent-version.json')));
  assert.equal(JSON.parse(fs.readFileSync(path.join(tmp, '.cline', 'agent-version.json'))).installationScope, 'global');
  assert.equal(JSON.parse(fs.readFileSync(path.join(project, '.cline', 'agent-version.json'))).installationScope, 'project');
});

test('project install provisions the project agent registry for the installed agent', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-registry-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], { cwd: ROOT, env: envFor(tmp), encoding: 'utf8' });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  const registry = JSON.parse(fs.readFileSync(path.join(project, 'config', 'agent-registry-v1.json'), 'utf8'));
  assert.equal(registry.version, 1);
  assert.deepEqual(registry.agents.map(agent => agent.id), ['cline']);
  assert.equal(registry.agents[0].execution.adapterId, 'cline');
  assert.equal(registry.agents[0].detection.detectorId, 'executable:cline');
  assert.equal(registry.agents[0].readinessId, 'cline-readiness');
  assert.equal(registry.fallbackPolicy.enabled, false);
  assert.match(r.stdout, /agent "cline" registered for this project: config/);
  // The entry the installer writes must satisfy the Agent Contract that reads it.
  const agentContract = require(path.join(ROOT, 'scripts', 'agent-contract.js'));
  const descriptor = agentContract.createDescriptor(registry.agents[0]);
  assert.equal(agentContract.validateDescriptor(descriptor).status, 'PASS');
  assert.deepEqual(descriptor.capabilities.actions, ['implement', 'verify', 'rework']);
});

test('project install appends only a missing agent and preserves the rest of the registry', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-registry-merge-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(path.join(project, 'config'), { recursive: true });
  const existing = {
    version: 1,
    agents: [{ id: 'primary', role: 'primary', enabled: true, capabilities: ['implement'], health: { status: 'unknown' } }],
    fallbackPolicy: { enabled: true, statusesAllowed: ['unknown'] },
  };
  const file = path.join(project, 'config', 'agent-registry-v1.json');
  fs.writeFileSync(file, JSON.stringify(existing, null, 2) + '\n');
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], { cwd: ROOT, env: envFor(tmp), encoding: 'utf8' });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  const registry = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(registry.agents.map(agent => agent.id), ['primary', 'cline']);
  assert.deepEqual(registry.agents[0], existing.agents[0]);
  assert.deepEqual(registry.fallbackPolicy, existing.fallbackPolicy);
  assert.match(r.stdout, /agent "cline" appended to config/);
  // Idempotent: a second install recognises the entry and rewrites nothing.
  const again = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], { cwd: ROOT, env: envFor(tmp), encoding: 'utf8' });
  assert.equal(again.status, 0, `${again.stdout}\n${again.stderr}`);
  assert.match(again.stdout, /agent "cline" is already registered in config/);
  assert.equal(fs.readFileSync(file, 'utf8'), JSON.stringify(registry, null, 2) + '\n');
});

test('project install leaves a file that is not an agent registry untouched', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-registry-invalid-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(path.join(project, 'config'), { recursive: true });
  const file = path.join(project, 'config', 'agent-registry-v1.json');
  const untouched = JSON.stringify({ version: 1, agents: { primary: true } }, null, 2) + '\n';
  fs.writeFileSync(file, untouched);
  const r = spawnSync(process.execPath, [INSTALL, 'cline', `--cwd=${project}`], { cwd: ROOT, env: envFor(tmp), encoding: 'utf8' });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.equal(fs.readFileSync(file, 'utf8'), untouched);
  assert.match(r.stdout, /is not a FAIF agent registry/);
});

test('global install never writes project state', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-global-clean-'));
  const r = spawnSync(process.execPath, [INSTALL, 'cline', '--global'], { cwd: ROOT, env: envFor(tmp), encoding: 'utf8' });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.equal(fs.existsSync(path.join(tmp, '.cline', 'config', 'agent-registry-v1.json')), false);
  assert.equal(/registered for this project/.test(r.stdout), false);
});

test('faif install and faif agent commands form the documented project flow', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faif-install-cli-'));
  const project = path.join(tmp, 'project');
  fs.mkdirSync(project, { recursive: true });
  const cli = path.join(ROOT, 'scripts', 'faif-cli.js');
  const spawn = (args, env = {}) => spawnSync(process.execPath, [cli, ...args], { cwd: ROOT, env: { ...process.env, ...env }, encoding: 'utf8' });
  const install = spawn(['install', 'cline', `--cwd=${project}`], envFor(tmp));
  assert.equal(install.status, 0, `${install.stdout}\n${install.stderr}`);
  assert.match(install.stdout, /agent "cline" registered for this project/);
  assert.match(spawn(['agent', 'list', `--project=${project}`]).stdout, /^cline\t/m);
  const use = spawn(['agent', 'use', 'cline', `--project=${project}`]);
  assert.equal(use.status, 0, use.stderr);
  assert.match(use.stdout, /Active agent: cline/);
  assert.match(spawn(['agent', 'current', `--project=${project}`]).stdout, /Active agent: cline/);
  // Readiness is scoped to the requested agent; Cline is handoff-first, so no
  // host-owned command is required for it to be usable in the IDE.
  const report = JSON.parse(spawn(['agent-readiness', `--project=${project}`, '--agent', 'cline'], { FAIF_HOST_AGENT_COMMAND: '' }).stdout);
  assert.equal(report.requestedAgent, 'cline');
  assert.equal(report.agent.executionMode, 'handoff');
  assert.equal(report.hostCommandRequired, false);
  assert.equal(report.invokesAgent, false);
});
