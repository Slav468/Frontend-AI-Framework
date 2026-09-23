#!/usr/bin/env node
// FAIF Agent Runtime v2 — execution contract for coding-agent integrations.
// Orchestrates: Task -> Context -> Route -> Implementation handoff -> Verify -> Judge/Rework.
// FAIF never edits source code itself; an adapter supplies the implementation/rework command.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const crypto = require('crypto');
const { buildReport } = require('./verification');
const { judge } = require('./verification-judge');
const { analyze: analyzeImpact } = require('./impact');
const { analyze: analyzeRisk } = require('./risk');
const { build: buildConstraints } = require('./constraints');
const { review: selfReview } = require('./self-review');
const learningLoop = require('./learning-loop');
const regression = require('./regression');
const regressionRegistry = regression.regressionRegistry;
const adaptiveValidation = require('./validation-intel').adaptiveValidation;
const { scoreEvidence } = require('./evidence').evidenceQuality;
const validationPolicyLearning = require('./validation-intel').validationPolicyLearning;
const regressionTestSynthesis = regression.regressionTestSynthesis;
const attribution = require('./validation-intel').validationOutcomeAttribution;
const testEffectiveness = require('./validation-intel').testEffectiveness;
const causalGraph = require('./validation-intel').causalEvidenceGraph;
const validationPortfolio = require('./validation-intel').validationPortfolio;
const evidenceProvenance = require('./evidence').evidenceProvenance;
const counterfactualValidation = require('./evidence').counterfactualValidation;
const { design: experimentDesign, execution: experimentExecution, stats: statisticalOutcome, reproducibility: experimentReproducibility } = require('./experiment');
const provenanceReconciliation = require('./evidence').provenanceReconciliation;
const evidenceQualityGates = require('./evidence').evidenceQualityGates;
const replicationQueue = require('./replication').replicationQueue;
const evidenceRetention = require('./evidence').evidenceRetention;
const replicationWorker = require('./replication').replicationWorker;
const evidenceArchiveIndex = require('./evidence').evidenceArchiveIndex;
const workerResultReconciliation = require('./replication').workerResultReconciliation;
const archiveIntegrity = require('./evidence').archiveIntegrity;

const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'runtime-v2.json'), 'utf8'));

function arg(name, fallback = null) { const p = `${name}=`; const hit = process.argv.find(a => a.startsWith(p)); return hit ? hit.slice(p.length) : fallback; }
function flag(name) { return process.argv.includes(name); }
function taskFromArgs() {
  const p = process.argv.slice(2).filter(a => !a.startsWith('--') && !a.includes('='));
  return p.join(' ').trim();
}
function runJson(script, args, cwd) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', script), ...args, '--json'], { cwd, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(r.stderr || `${script} failed`);
  return JSON.parse(r.stdout);
}
function writeEvent(root, event) {
  const dir = path.join(root, '.faif'); fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(path.join(root, CONFIG.eventsFile), JSON.stringify({ at: new Date().toISOString(), ...event }) + '\n');
}
function saveState(root, state) {
  const file = path.join(root, CONFIG.stateFile); fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state, null, 2) + '\n');
}
function isHighRisk(task) { return CONFIG.highRiskKeywords.some(k => task.toLowerCase().includes(k)); }
function renderHandoff(runtime) {
  return [
    'FAIF RUNTIME HANDOFF',
    `Task: ${runtime.task}`,
    `Task type: ${runtime.route.taskType}`,
    `Primary trigger: ${runtime.route.primaryTrigger || 'none'}`,
    `Persona: ${(runtime.route.personas || []).join(', ') || 'default'}`,
    `Context budget: ${runtime.route.budget?.estimatedTokens ?? 'unknown'} tokens`,
    `Risk: ${runtime.risk?.risk || 'UNKNOWN'}`,
    `Impact: ${runtime.impact?.impact || 'UNKNOWN'}`,
    `Required validation: ${(runtime.risk?.requiredValidation || []).join(', ') || 'standard'}`,
    `Targeted regression profiles: ${(runtime.regression?.targetedProfiles || []).join(', ') || 'none'}`,
    `Decision conflicts: ${runtime.regression?.conflicts || 0}`,
    `Adaptive validation: ${(runtime.regression?.adaptiveRecommended || []).join(', ') || 'none'}`,
    `Evidence quality: ${runtime.evidenceQuality?.level || 'UNKNOWN'} (${runtime.evidenceQuality?.score ?? 'n/a'})`,
    `Learned validation policies: ${runtime.validationPolicy?.policies || 0}`,
    `Regression test candidates: ${runtime.testSynthesis?.candidates || 0}`,
    `Validation portfolio: ${(runtime.portfolio?.selected || []).join(', ') || 'standard'}`,
    `Test effectiveness: ${runtime.testEffectiveness?.effective ?? 0} effective / ${runtime.testEffectiveness?.testsObserved ?? 0} observed`,
    `Causal evidence graph: ${runtime.causal?.nodes ?? 0} nodes / ${runtime.causal?.edges ?? 0} edges`,
    `Evidence provenance: ${runtime.provenance?.records ?? 0} records`,
    `Counterfactual experiments: ${runtime.counterfactual?.summary?.total ?? 0} (${runtime.counterfactual?.summary?.matched ?? 0} matched)`,
    `Experiment designs: ${runtime.experimentDesign?.summary?.designs ?? 0}`,
    `Experiment execution evidence: ${runtime.experimentExecution?.records ?? 0} records / ${runtime.experimentExecution?.experiments ?? 0} experiments`,
    `Statistical outcomes: ${runtime.statisticalOutcome?.summary?.observations ?? 0} observations / ${runtime.statisticalOutcome?.summary?.sufficientExperiments ?? 0} sufficient experiments`,
    `Provenance reconciliation: ${runtime.provenanceReconciliation?.status || 'UNKNOWN'} (${runtime.provenanceReconciliation?.summary?.unresolved ?? 0} unresolved)`,
    `Experiment reproducibility: ${runtime.experimentReproducibility?.summary?.reproducibleGroups ?? 0}/${runtime.experimentReproducibility?.summary?.groups ?? 0} groups reproducible`,
    `Evidence quality gates: ${runtime.evidenceQualityGates?.status || 'UNKNOWN'} (${runtime.evidenceQualityGates?.promotion || 'ADVISORY_ONLY'})`,
    `Replication queue: ${runtime.replicationQueue?.summary?.eligible ?? 0} eligible / ${runtime.replicationQueue?.summary?.blocked ?? 0} blocked`,
    `Evidence retention: ${runtime.evidenceRetention?.summary?.archiveRecommended ?? 0} archive recommendations`,
    `Worker results: ${runtime.workerResultReconciliation?.matched?.length ?? 0} reconciled`,
    `Archive integrity: ${runtime.archiveIntegrity?.status || 'UNKNOWN'} (${runtime.archiveIntegrity?.summary?.checkedEntries ?? 0} checked)`,
    `Conventions: ${(runtime.context?.repository?.conventionMiner?.conventions || []).map(c => `${c.kind}=${c.value}`).join('; ') || 'none'}`,
    `Dependency compatibility: ${(runtime.context?.repository?.dependencyIntelligence?.compatibility || []).map(c => `${c.rule}:${c.status}`).join('; ') || 'none'}`,
    `Review checks: ${(runtime.constraints?.review?.checks || []).join(', ') || 'standard'}`,
    '', 'Implementation constraints:',
    ...((runtime.constraints?.implementation?.constraints || []).map(c => `- [${c.level}] ${c.rule}`)),
    '', 'Implementation contract:',
    '1. Follow loaded FAIF context only; do not load the whole framework.',
    '2. Inspect existing project conventions and reuse existing code.',
    '3. Make the smallest change that satisfies the task.',
    '4. Do not declare completion until FAIF Verification passes.',
    '', 'Selected context:',
    ...(runtime.context.selected || []).map(x => `- ${x}`),
  ].join('\n');
}

async function run(root, task, opts = {}) {
  if (!task) throw new Error('Task is required');
  const paths = opts.paths || [];
  const risk = analyzeRisk(task, paths, 'LOW');
  const state = { schemaVersion: 3, task, root, status: 'ROUTING', startedAt: new Date().toISOString(), attempts: [], risk };
  writeEvent(root, { type: 'runtime.start', task });

  const context = runJson('context-engine.js', [task, '--project', root, ...paths.flatMap(p => ['--path', p])], root);
  const route = context.route;
  state.route = route;
  state.risk = analyzeRisk(task, paths, 'LOW');
  state.context = { selected: context.selected, budget: context.budget, repository: context.repository };
  const initialRegistry = regressionRegistry.buildRegistry(root);
  state.regression = { targetedProfiles: initialRegistry.summary.targetedProfiles || [], recurring: initialRegistry.summary.recurring || 0, conflicts: initialRegistry.summary.conflicts || 0 };
  state.regression.adaptiveRecommended = adaptiveValidation.recommend(root, state.regression.targetedProfiles).recommended;
  state.validationPolicy = validationPolicyLearning.build(root).summary;
  state.testSynthesis = regressionTestSynthesis.build(root).summary;
  state.portfolio = validationPortfolio.optimize(root, state.risk.requiredValidation || []);
  state.testEffectiveness = testEffectiveness.build(root).summary;
  state.causal = causalGraph.build(root).summary;
  state.provenance = evidenceProvenance.summarize(root);
  state.counterfactual = counterfactualValidation.compare(root);
  state.experimentDesign = experimentDesign.build(root, task).summary;
  state.provenanceReconciliation = provenanceReconciliation.reconcile(root);
  state.experimentExecution = experimentExecution.summary(root);
  state.statisticalOutcome = statisticalOutcome.analyse(root);
  state.experimentReproducibility = experimentReproducibility.analyse(root);
  state.evidenceQualityGates = evidenceQualityGates.analyse(root);
  state.replicationQueue = replicationQueue.queue(root);
  state.evidenceRetention = evidenceRetention.analyse(root);
  state.replicationWorker = replicationWorker.prepare(root);
  state.evidenceArchiveIndex = evidenceArchiveIndex.build(root);
  state.workerResultReconciliation = workerResultReconciliation.reconcile(root);
  state.archiveIntegrity = archiveIntegrity.check(root);
  writeEvent(root, { type: 'runtime.routed', route, selected: context.selected });

  const constraints = buildConstraints(task, root, paths);
  state.constraints = constraints;
  const handoff = renderHandoff({ task, route, context, risk: state.risk, impact: { impact: 'PENDING' }, constraints, regression: state.regression, validationPolicy: state.validationPolicy, testSynthesis: state.testSynthesis, portfolio: state.portfolio, testEffectiveness: state.testEffectiveness, causal: state.causal, experimentDesign: state.experimentDesign, provenanceReconciliation: state.provenanceReconciliation, experimentExecution: state.experimentExecution, statisticalOutcome: state.statisticalOutcome, experimentReproducibility: state.experimentReproducibility, evidenceQualityGates: state.evidenceQualityGates, replicationQueue: state.replicationQueue, evidenceRetention: state.evidenceRetention, replicationWorker: state.replicationWorker, evidenceArchiveIndex: state.evidenceArchiveIndex, workerResultReconciliation: state.workerResultReconciliation, archiveIntegrity: state.archiveIntegrity });
  state.handoff = handoff;
  saveState(root, state);

  // In adapter mode, the implementation command is executed by the host agent.
  // --implement-command is a deterministic bridge for CLI integrations/tests.
  if (opts.implementCommand) {
    const command = opts.implementCommand.replaceAll('{task}', task).replaceAll('{handoff}', handoff);
    const r = spawnSync(command, { cwd: root, shell: true, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    state.implementation = { status: r.status === 0 ? 'PASS' : 'FAIL', command, stdout: (r.stdout || '').slice(-6000), stderr: (r.stderr || '').slice(-6000) };
    writeEvent(root, { type: 'runtime.implementation', status: state.implementation.status });
    if (r.status !== 0) { state.status = 'FAIL'; saveState(root, state); return state; }
  } else {
    state.status = 'IMPLEMENTATION_HANDOFF';
    saveState(root, state);
    return state;
  }

  const impact = analyzeImpact(root, null);
  state.impact = impact;
  state.risk = analyzeRisk(task, [...paths, ...impact.changedFiles], impact.impact);
  state.constraints = buildConstraints(task, root, impact.changedFiles);
  const registryAfterChange = regressionRegistry.buildRegistry(root);
  state.regression = { targetedProfiles: registryAfterChange.summary.targetedProfiles || [], recurring: registryAfterChange.summary.recurring || 0, conflicts: registryAfterChange.summary.conflicts || 0 };
  state.regression.adaptiveRecommended = adaptiveValidation.recommend(root, state.regression.targetedProfiles).recommended;
  state.handoff = renderHandoff({ task, route, context, risk: state.risk, impact, constraints: state.constraints, regression: state.regression, validationPolicy: state.validationPolicy, testSynthesis: state.testSynthesis, portfolio: state.portfolio, testEffectiveness: state.testEffectiveness, causal: state.causal, experimentDesign: state.experimentDesign, provenanceReconciliation: state.provenanceReconciliation, experimentExecution: state.experimentExecution, statisticalOutcome: state.statisticalOutcome, experimentReproducibility: state.experimentReproducibility, evidenceQualityGates: state.evidenceQualityGates, replicationQueue: state.replicationQueue, evidenceRetention: state.evidenceRetention, replicationWorker: state.replicationWorker, evidenceArchiveIndex: state.evidenceArchiveIndex, workerResultReconciliation: state.workerResultReconciliation, archiveIntegrity: state.archiveIntegrity });
  saveState(root, state);
  writeEvent(root, { type: 'runtime.impact-risk', impact: impact.impact, risk: state.risk.risk });

  const maxAttempts = Number(opts.maxAttempts || CONFIG.maxReworkAttempts);
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    state.status = 'VERIFYING';
    const defaultMaxFiles = state.risk.risk === 'CRITICAL' ? 20 : state.risk.risk === 'HIGH' ? 16 : 12;
    const verification = buildReport(root, task, { noRun: false, maxFiles: Number(opts.maxFiles || defaultMaxFiles) });
    const row = { attempt, verification };
    row.selfReview = selfReview(task, root, { noVerify: true, maxFiles: Number(opts.maxFiles || 12) });
    writeEvent(root, { type: 'runtime.self-review', attempt, status: row.selfReview.status });
    state.attempts.push(row);
    writeEvent(root, { type: 'runtime.verification', attempt, status: verification.status });
    evidenceProvenance.record(root, { provenanceType: 'verification', claimLevel: 'observed', sourceId: `runtime:${attempt}`, task, eventType: 'runtime.verification', subject: 'verification.status', value: verification.status });
    const evidenceQuality = scoreEvidence({ verification, selfReview: row.selfReview, judge: row.judge, recurring: state.regression.recurring > 0 });
    row.evidenceQuality = evidenceQuality; state.evidenceQuality = evidenceQuality;
    const profileOutcome = verification.status === 'FAIL' ? 'CAUGHT' : (state.regression.recurring > 0 ? 'MISSED' : 'PASS');
    adaptiveValidation.record(root, { profiles: state.regression.targetedProfiles, outcome: profileOutcome, task });
    const regressionFingerprint = state.regression.recurring > 0 && registryAfterChange.regressions?.[0]?.fingerprint
      ? registryAfterChange.regressions[0].fingerprint
      : `task:${crypto.createHash('sha256').update(task).digest('hex').slice(0,12)}`;
    const testAdded = (impact?.changedFiles || []).some(f => /(?:\.test\.|\.spec\.|__tests__|tests?)/i.test(f));
    attribution.record(root, { fingerprint: regressionFingerprint, profiles: state.regression.targetedProfiles, outcome: profileOutcome, testAdded, regressionOutcome: testAdded && verification.status === 'PASS' && state.regression.recurring > 0 ? 'PREVENTED' : undefined });
    state.testEffectiveness = testEffectiveness.build(root).summary;
    state.portfolio = validationPortfolio.optimize(root, state.risk.requiredValidation || []);
    state.regression.adaptiveRecommended = adaptiveValidation.recommend(root, state.regression.targetedProfiles).recommended;
    writeEvent(root, { type: 'runtime.evidence-quality', attempt, score: evidenceQuality.score, level: evidenceQuality.level, adaptive: state.regression.adaptiveRecommended });
    state.causal = causalGraph.build(root).summary;
    state.provenance = evidenceProvenance.summarize(root);
    state.counterfactual = counterfactualValidation.compare(root);
  state.experimentDesign = experimentDesign.build(root, task).summary;
  state.provenanceReconciliation = provenanceReconciliation.reconcile(root);
  state.experimentExecution = experimentExecution.summary(root);
  state.statisticalOutcome = statisticalOutcome.analyse(root);
    state.experimentReproducibility = experimentReproducibility.analyse(root);
    state.evidenceQualityGates = evidenceQualityGates.analyse(root);
    state.replicationQueue = replicationQueue.queue(root);
    state.evidenceRetention = evidenceRetention.analyse(root);
  state.replicationWorker = replicationWorker.prepare(root);
  state.evidenceArchiveIndex = evidenceArchiveIndex.build(root);
  state.workerResultReconciliation = workerResultReconciliation.reconcile(root);
  state.archiveIntegrity = archiveIntegrity.check(root);

    if (verification.status === 'FAIL' || row.selfReview.status === 'FAIL') {
      row.judge = { verdict: 'REWORK', score: 0, issues: [verification.status === 'FAIL' ? 'Deterministic verification failed; evidence is authoritative.' : 'Self-review found blocking issues.'], reasoning_summary: 'Fix deterministic verification/self-review failures before acceptance.' };
    } else if (opts.judge || isHighRisk(task)) {
      try {
        row.judge = await judge({ task, verification, repository: context.repository, diff: '', risk: state.risk, impact, constraints: state.constraints, selfReview: row.selfReview }, { provider: opts.provider, model: opts.model });
      } catch (e) {
        row.judge = { verdict: 'INSUFFICIENT_EVIDENCE', score: 0, issues: [e.message], reasoning_summary: 'Judge unavailable.' };
      }
    } else {
      row.judge = { verdict: 'PASS', score: verification.status === 'PASS' ? 10 : 9, issues: [], reasoning_summary: 'No deterministic hard failures; optional judge disabled.' };
    }

    if (verification.status !== 'FAIL' && row.selfReview.status !== 'FAIL' && row.judge.verdict === 'PASS') {
      state.learning = learningLoop.analyze(task, root, { review: row.selfReview, verification });
      learningLoop.saveCandidates(root, state.learning);
      writeEvent(root, { type: 'runtime.learning', candidates: state.learning.candidates.length });
      state.status = 'PASS'; state.finishedAt = new Date().toISOString();
      writeEvent(root, { type: 'runtime.complete', status: 'PASS', attempt }); saveState(root, state); return state;
    }

    if (attempt === maxAttempts || !opts.reworkCommand) {
      state.learning = learningLoop.analyze(task, root, { review: row.selfReview, verification });
      learningLoop.saveCandidates(root, state.learning);
      writeEvent(root, { type: 'runtime.learning', candidates: state.learning.candidates.length });
      state.status = verification.status === 'FAIL' ? 'FAIL' : 'REWORK_REQUIRED';
      state.finishedAt = new Date().toISOString(); saveState(root, state); return state;
    }

    state.status = 'REWORKING';
    const evidence = JSON.stringify({ task, verification, judge: row.judge });
    const command = opts.reworkCommand.replaceAll('{task}', task).replaceAll('{evidence}', evidence);
    const r = spawnSync(command, { cwd: root, shell: true, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    row.rework = { status: r.status === 0 ? 'PASS' : 'FAIL', stdout: (r.stdout || '').slice(-6000), stderr: (r.stderr || '').slice(-6000) };
    writeEvent(root, { type: 'runtime.rework', attempt, status: row.rework.status });
    if (r.status !== 0) { state.status = 'FAIL'; saveState(root, state); return state; }
  }
  state.status = 'FAIL'; saveState(root, state); return state;
}

async function main() {
  const root = path.resolve(arg('--project', process.cwd()));
  const task = arg('--task', taskFromArgs());
  const paths = process.argv.flatMap((a, i, arr) => a === '--path' && arr[i + 1] ? [arr[i + 1]] : []);
  const result = await run(root, task, { paths, implementCommand: arg('--implement-command'), reworkCommand: arg('--rework-command'), judge: flag('--judge'), provider: arg('--provider'), model: arg('--model'), maxAttempts: arg('--max-attempts'), maxFiles: arg('--max-files') });
  if (flag('--json')) console.log(JSON.stringify(result, null, 2));
  else { console.log(`FAIF Runtime v2: ${result.status}`); console.log(result.handoff || ''); if (result.attempts?.length) console.log(`verification attempts: ${result.attempts.length}`); }
  process.exit(['PASS', 'IMPLEMENTATION_HANDOFF'].includes(result.status) ? 0 : 1);
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { run, renderHandoff, isHighRisk };
