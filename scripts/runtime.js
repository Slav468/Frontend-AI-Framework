#!/usr/bin/env node
// FAIF Agent Runtime v2 — execution contract for coding-agent integrations.
// Orchestrates: Task -> Context -> Route -> Implementation handoff -> Verify -> Judge/Rework.
// FAIF never edits source code itself; an adapter supplies the implementation/rework command.

const fs = require('fs');
const { arg } = require('./cli');
const path = require('path');
const { spawnSync } = require('child_process');
const { tokenize, resolveSpawn } = require('./secure-command');
const agentPaths = require('./agent-paths');
const crypto = require('crypto');
const os = require('os');
const { buildReport } = require('./verification');
const verificationMetrics = require('./verification-metrics');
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
const {
  design: experimentDesign,
  execution: experimentExecution,
  stats: statisticalOutcome,
  reproducibility: experimentReproducibility,
} = require('./experiment');
const provenanceReconciliation = require('./evidence').provenanceReconciliation;
const evidenceQualityGates = require('./evidence').evidenceQualityGates;
const replicationQueue = require('./replication').replicationQueue;
const evidenceRetention = require('./evidence').evidenceRetention;
const replicationWorker = require('./replication').replicationWorker;
const evidenceArchiveIndex = require('./evidence').evidenceArchiveIndex;
const workerResultReconciliation = require('./replication').workerResultReconciliation;
const archiveIntegrity = require('./evidence').archiveIntegrity;
const agentFallback = require('./agent-fallback');
const contextFeedback = require('./context-feedback');
const agentRegistry = require('./agent-registry');
const agentSelection = require('./agent-selection');
const runtimeIntegrity = require('./runtime-integrity');
const eventSchema = require('./event-schema');
const resourceLimits = require('./resource-limits');
const feedbackLifecycle = require('./feedback-lifecycle');

const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'runtime-v2.json'), 'utf8'));

// Canonical list of execution stages recorded in stage-activity.jsonl.
// Kept in sync with scripts/stage-activity.js ALL_STAGES.
const STAGE_NAMES = [
  'context',
  'router',
  'agent',
  'verification',
  'rework',
  'impact',
  'evidence',
  'replication',
  'memory',
];

// Returns every stage initialised to `false` (idle). A stage is flipped to
// `true` when the runtime actually reaches it during a run.
function initialStages() {
  const stages = {};
  for (const name of STAGE_NAMES) stages[name] = false;
  return stages;
}

// Returns the stage-activity map for `state`: every known stage initialised
// to `false`, then overridden by any values already present in `state.stages`.
// Used both when writing stage-activity.jsonl and when rendering the handoff,
// so the two never diverge on which stages exist.
function evidenceStageActivity(state) {
  const stages = initialStages();
  if (state && state.stages && typeof state.stages === 'object') {
    for (const name of Object.keys(state.stages)) {
      if (name in stages) stages[name] = !!state.stages[name];
    }
  }
  return stages;
}

function flag(name) {
  return process.argv.includes(name);
}
function taskFromArgs() {
  const p = process.argv.slice(2).filter((a) => !a.startsWith('--') && !a.includes('='));
  return p.join(' ').trim();
}
function runJson(script, args, cwd) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', script), ...args, '--json'], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
  if (r.status !== 0) throw new Error(r.stderr || `${script} failed`);
  return JSON.parse(r.stdout);
}
function writeEvent(root, event) {
  const dir = path.join(root, '.faif');
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch (e) {
    if (e.code === 'EEXIST' && fs.statSync(dir).isFile()) return; // .faif is a file — skip event logging
    throw e;
  }
  const eventFile = path.join(root, CONFIG.eventsFile);
  if (fs.existsSync(eventFile) && fs.statSync(eventFile).size > resourceLimits.CONFIG.maxEventBytes)
    throw new Error('RESOURCE_LIMIT:EVENT_LOG_TOO_LARGE');
  const row = {
    schemaVersion: eventSchema.CONFIG.schemaVersion,
    eventId: `${event.runId}:${Date.now()}:${crypto.randomBytes(4).toString('hex')}`,
    at: new Date().toISOString(),
    ...event,
  };
  const validation = eventSchema.validateEvent(row);
  if (validation.status === 'FAIL')
    throw new Error(`EVENT_SCHEMA_INVALID: ${validation.problems.join('; ')}`);
  const serialized = JSON.stringify(row) + '\n';
  if (
    fs.existsSync(eventFile) &&
    fs.statSync(eventFile).size + Buffer.byteLength(serialized) >
      resourceLimits.CONFIG.maxEventBytes
  )
    throw new Error('RESOURCE_LIMIT:EVENT_LOG_TOO_LARGE');
  fs.appendFileSync(eventFile, serialized);
}
function lockPath(root) {
  return path.join(root, '.faif', 'runtime.lock');
}
function acquireLock(root, runId, opts = {}) {
  const dir = path.join(root, '.faif');
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch (e) {
    if (e.code === 'EEXIST' && fs.statSync(dir).isFile()) return true; // .faif is a file — skip locking
    throw e;
  }
  const file = lockPath(root);
  const staleMs = Number(opts.lockStaleMs || 15 * 60 * 1000);
  try {
    const fd = fs.openSync(file, 'wx');
    fs.writeFileSync(
      fd,
      JSON.stringify({ runId, pid: process.pid, acquiredAt: new Date().toISOString() }),
    );
    fs.closeSync(fd);
    return true;
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    try {
      const lock = JSON.parse(fs.readFileSync(file, 'utf8'));
      const age = Date.now() - new Date(lock.acquiredAt).getTime();
      let ownerAlive = true;
      if (Number.isInteger(Number(lock.pid)) && Number(lock.pid) > 0) {
        try {
          process.kill(Number(lock.pid), 0);
        } catch (probe) {
          if (probe.code === 'ESRCH') ownerAlive = false;
        }
      }
      // A live owner is authoritative: elapsed runtime alone must never steal its lock.
      // This is critical for legitimate long-running executions whose agent command
      // may block the host process longer than lockStaleMs. Age is only a stale
      // heuristic when the owner cannot be proven alive or the lock metadata is invalid.
      if (!ownerAlive || !Number.isFinite(age)) {
        fs.unlinkSync(file);
        return acquireLock(root, runId, opts);
      }
      if (!Number.isInteger(Number(lock.pid)) || Number(lock.pid) <= 0) {
        if (Number.isFinite(age) && age > staleMs) {
          fs.unlinkSync(file);
          return acquireLock(root, runId, opts);
        }
      }
      return false;
    } catch {
      try {
        fs.unlinkSync(file);
        return acquireLock(root, runId, opts);
      } catch {
        return false;
      }
    }
  }
}

function releaseLock(root, runId) {
  const file = lockPath(root);
  try {
    const lock = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!runId || lock.runId === runId) fs.unlinkSync(file);
  } catch {}
}
function maybeInjectFailure(opts, stage) {
  const injected = opts.injectFailure || process.env.FAIF_INJECT_FAILURE;
  if (injected === stage) throw new Error(`Injected runtime failure at ${stage}`);
}

function saveState(root, state) {
  runtimeIntegrity.invalidate(root);
  const file = path.join(root, CONFIG.stateFile);
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  } catch (e) {
    if (e.code === 'EEXIST' && fs.statSync(path.dirname(file)).isFile()) return; // .faif is a file — skip state save
    throw e;
  }
  const tmp = `${file}.tmp`;
  const serialized = JSON.stringify(state, null, 2) + '\n';
  if (Buffer.byteLength(serialized) > resourceLimits.CONFIG.maxStateBytes)
    throw new Error('RESOURCE_LIMIT:STATE_TOO_LARGE');
  fs.writeFileSync(tmp, serialized);
  fs.renameSync(tmp, file);
}
function loadState(root) {
  const file = path.join(root, CONFIG.stateFile);
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}
function terminalStatus(status) {
  return ['PASS', 'FAIL', 'REWORK_REQUIRED', 'IMPLEMENTATION_HANDOFF'].includes(status);
}
function recoverableStatus(status) {
  return ['ROUTING', 'IMPLEMENTING', 'VERIFYING', 'REWORKING'].includes(status);
}
function isHighRisk(task) {
  return CONFIG.highRiskKeywords.some((k) => task.toLowerCase().includes(k));
}
// Framework descriptor for the handoff contract: identity + how the canonical
// source is resolved — never an absolute path. Hosts stay portable; a
// secondary/host-command agent resolves through the very same chain.
function describeFramework(root) {
  const resolved = agentPaths.resolveFrameworkRoot(root);
  const location = agentPaths.readFrameworkLocation(root) || {};
  return {
    package: location.packageName || agentPaths.FRAMEWORK_PACKAGE,
    version: location.version || null,
    resolvedVia: resolved ? resolved.via : 'not-configured',
    locator: location.root || null,
  };
}

function evidenceHandoffLines(runtime) {
  const active = [];
  const idle = [];

  const isNeutralStatus = (status) => {
    return status === 'UNKNOWN' || status === 'ADVISORY_ONLY' || status === 'PASS';
  };

  const isZero = (val) => val === 0 || val === '0';

  // 1. Evidence quality
  const eqLevel = runtime.evidenceQuality?.level || 'UNKNOWN';
  const eqScore = runtime.evidenceQuality?.score ?? 'n/a';
  const eqScoreZero = eqScore === 0 || eqScore === '0';
  if (isNeutralStatus(eqLevel) && eqScoreZero) {
    idle.push(`Evidence quality: ${eqLevel} (${eqScore})`);
  } else {
    active.push(`Evidence quality: ${eqLevel} (${eqScore})`);
  }

  // 2. Learned validation policies
  const lvPolicies = runtime.validationPolicy?.policies || 0;
  if (isZero(lvPolicies)) {
    idle.push(`Learned validation policies: ${lvPolicies}`);
  } else {
    active.push(`Learned validation policies: ${lvPolicies}`);
  }

  // 3. Regression test candidates
  const rtcCandidates = runtime.testSynthesis?.candidates || 0;
  if (isZero(rtcCandidates)) {
    idle.push(`Regression test candidates: ${rtcCandidates}`);
  } else {
    active.push(`Regression test candidates: ${rtcCandidates}`);
  }

  // 4. Validation portfolio
  const vpSelected = runtime.portfolio?.selected || [];
  if (vpSelected.length === 0) {
    idle.push(`Validation portfolio: standard`);
  } else {
    active.push(`Validation portfolio: ${vpSelected.join(', ')}`);
  }

  // 5. Test effectiveness
  const teEffective = runtime.testEffectiveness?.effective ?? 0;
  const teObserved = runtime.testEffectiveness?.testsObserved ?? 0;
  if (isZero(teEffective) && isZero(teObserved)) {
    idle.push(`Test effectiveness: ${teEffective} effective / ${teObserved} observed`);
  } else {
    active.push(`Test effectiveness: ${teEffective} effective / ${teObserved} observed`);
  }

  // 6. Causal evidence graph
  const ceNodes = runtime.causal?.nodes ?? 0;
  const ceEdges = runtime.causal?.edges ?? 0;
  if (isZero(ceEdges)) {
    idle.push(`Causal evidence graph: ${ceNodes} nodes / ${ceEdges} edges`);
  } else {
    active.push(`Causal evidence graph: ${ceNodes} nodes / ${ceEdges} edges`);
  }

  // 7. Evidence provenance
  const epRecords = runtime.provenance?.records ?? 0;
  if (isZero(epRecords)) {
    idle.push(`Evidence provenance: ${epRecords} records`);
  } else {
    active.push(`Evidence provenance: ${epRecords} records`);
  }

  // 8. Counterfactual experiments
  const cfTotal = runtime.counterfactual?.summary?.total ?? 0;
  const cfMatched = runtime.counterfactual?.summary?.matched ?? 0;
  if (isZero(cfTotal) && isZero(cfMatched)) {
    idle.push(`Counterfactual experiments: ${cfTotal} (${cfMatched} matched)`);
  } else {
    active.push(`Counterfactual experiments: ${cfTotal} (${cfMatched} matched)`);
  }

  // 9. Experiment designs
  const edDesigns = runtime.experimentDesign?.summary?.designs ?? 0;
  if (isZero(edDesigns)) {
    idle.push(`Experiment designs: ${edDesigns}`);
  } else {
    active.push(`Experiment designs: ${edDesigns}`);
  }

  // 10. Experiment execution evidence
  const eeRecords = runtime.experimentExecution?.records ?? 0;
  const eeExperiments = runtime.experimentExecution?.experiments ?? 0;
  if (isZero(eeRecords) && isZero(eeExperiments)) {
    idle.push(`Experiment execution evidence: ${eeRecords} records / ${eeExperiments} experiments`);
  } else {
    active.push(
      `Experiment execution evidence: ${eeRecords} records / ${eeExperiments} experiments`,
    );
  }

  // 11. Statistical outcomes
  const soObservations = runtime.statisticalOutcome?.summary?.observations ?? 0;
  const soSufficient = runtime.statisticalOutcome?.summary?.sufficientExperiments ?? 0;
  if (isZero(soObservations) && isZero(soSufficient)) {
    idle.push(
      `Statistical outcomes: ${soObservations} observations / ${soSufficient} sufficient experiments`,
    );
  } else {
    active.push(
      `Statistical outcomes: ${soObservations} observations / ${soSufficient} sufficient experiments`,
    );
  }

  // 12. Provenance reconciliation
  const prStatus = runtime.provenanceReconciliation?.status || 'UNKNOWN';
  const prUnresolved = runtime.provenanceReconciliation?.summary?.unresolved ?? 0;
  if (isNeutralStatus(prStatus) && isZero(prUnresolved)) {
    idle.push(`Provenance reconciliation: ${prStatus} (${prUnresolved} unresolved)`);
  } else {
    active.push(`Provenance reconciliation: ${prStatus} (${prUnresolved} unresolved)`);
  }

  // 13. Experiment reproducibility
  const erReproducible = runtime.experimentReproducibility?.summary?.reproducibleGroups ?? 0;
  const erGroups = runtime.experimentReproducibility?.summary?.groups ?? 0;
  if (isZero(erReproducible) && isZero(erGroups)) {
    idle.push(`Experiment reproducibility: ${erReproducible}/${erGroups} groups reproducible`);
  } else {
    active.push(`Experiment reproducibility: ${erReproducible}/${erGroups} groups reproducible`);
  }

  // 14. Evidence quality gates
  const eqgStatus = runtime.evidenceQualityGates?.status || 'UNKNOWN';
  const eqgPromotion = runtime.evidenceQualityGates?.promotion || 'ADVISORY_ONLY';
  if (isNeutralStatus(eqgStatus)) {
    idle.push(`Evidence quality gates: ${eqgStatus} (${eqgPromotion})`);
  } else {
    active.push(`Evidence quality gates: ${eqgStatus} (${eqgPromotion})`);
  }

  // 15. Replication queue
  const rqEligible = runtime.replicationQueue?.summary?.eligible ?? 0;
  const rqBlocked = runtime.replicationQueue?.summary?.blocked ?? 0;
  if (isZero(rqEligible) && isZero(rqBlocked)) {
    idle.push(`Replication queue: ${rqEligible} eligible / ${rqBlocked} blocked`);
  } else {
    active.push(`Replication queue: ${rqEligible} eligible / ${rqBlocked} blocked`);
  }

  // 16. Evidence retention
  const erArchiveRecommended = runtime.evidenceRetention?.summary?.archiveRecommended ?? 0;
  if (isZero(erArchiveRecommended)) {
    idle.push(`Evidence retention: ${erArchiveRecommended} archive recommendations`);
  } else {
    active.push(`Evidence retention: ${erArchiveRecommended} archive recommendations`);
  }

  // 17. Worker results
  const wrMatched = runtime.workerResultReconciliation?.matched?.length ?? 0;
  if (isZero(wrMatched)) {
    idle.push(`Worker results: ${wrMatched} reconciled`);
  } else {
    active.push(`Worker results: ${wrMatched} reconciled`);
  }

  // 18. Archive integrity
  const aiStatus = runtime.archiveIntegrity?.status || 'UNKNOWN';
  const aiCheckedEntries = runtime.archiveIntegrity?.summary?.checkedEntries ?? 0;
  if (isNeutralStatus(aiStatus) && isZero(aiCheckedEntries)) {
    idle.push(`Archive integrity: ${aiStatus} (${aiCheckedEntries} checked)`);
  } else {
    active.push(`Archive integrity: ${aiStatus} (${aiCheckedEntries} checked)`);
  }

  return { active, idle };
}

function renderHandoff(runtime) {
  const { active: evidenceLines, idle: evidenceIdleLines } = evidenceHandoffLines(runtime);

  return [
    'FAIF RUNTIME HANDOFF',
    `Task: ${runtime.task}`,
    `Task type: ${runtime.route.taskType}`,
    `Primary trigger: ${runtime.route.primaryTrigger || 'none'}`,
    `Persona: ${(runtime.route.personas || []).join(', ') || 'default'}`,
    `Context budget: ${runtime.context?.metrics?.size?.estimatedTokens ?? runtime.route.budget?.estimatedTokens ?? 'unknown'} tokens`,
    `Context efficiency: ${runtime.context?.metrics?.quality?.contextEfficiency ?? 'n/a'}`,
    `Context coverage: ${runtime.context?.metrics?.coverage?.taskTermCoverage ?? 'n/a'} task terms / ${runtime.context?.metrics?.coverage?.signalCoverage ?? 'n/a'} signals`,
    `Context relevance: ${runtime.context?.metrics?.relevance?.score ?? 'n/a'}`,
    `Context redundancy: ${runtime.context?.metrics?.redundancy?.score ?? 'n/a'}`,
    `Router decision trace: ${runtime.route?.decisionTrace ? 'present' : 'missing'}`,
    '',
    '',
    '## Framework',
    '',
    `Canonical package: ${runtime.framework?.package || agentPaths.FRAMEWORK_PACKAGE}${runtime.framework?.version ? ' ' + runtime.framework.version : ''}`,
    `Framework source: ${runtime.framework?.resolvedVia || 'not-configured'}${runtime.framework?.locator ? ' · relative locator recorded in .faif/config/framework-location.json (not embedded: hosts stay portable)' : ''}`,
    'The host runtime copy is authoritative for task execution. Framework-level commands resolve the source themselves (FAIF_ROOT → FAIF_HOME → .faif/config/framework-location.json → discovery next to the project). No absolute framework path is passed in this handoff.',
    '',
    `Risk: ${runtime.risk?.risk || 'UNKNOWN'}`,
    `Impact: ${runtime.impact?.impact || 'UNKNOWN'}`,
    `Required validation: ${(runtime.risk?.requiredValidation || []).join(', ') || 'standard'}`,
    `Targeted regression profiles: ${(runtime.regression?.targetedProfiles || []).join(', ') || 'none'}`,
    `Decision conflicts: ${runtime.regression?.conflicts || 0}`,
    `Adaptive validation: ${(runtime.regression?.adaptiveRecommended || []).join(', ') || 'none'}`,
    ...evidenceLines,
    ...(evidenceIdleLines.length > 0
      ? [
          'Evidence layers: no data yet (' +
            evidenceIdleLines.length +
            ' idle; see .faif/runtime-state.json)',
        ]
      : []),
    `Conventions: ${(runtime.context?.repository?.conventionMiner?.conventions || []).map((c) => `${c.kind}=${c.value}`).join('; ') || 'none'}`,
    `Dependency compatibility: ${(runtime.context?.repository?.dependencyIntelligence?.compatibility || []).map((c) => `${c.rule}:${c.status}`).join('; ') || 'none'}`,
    `Review checks: ${(runtime.constraints?.review?.checks || []).join(', ') || 'standard'}`,
    '',
    'Implementation constraints:',
    ...(runtime.constraints?.implementation?.constraints || []).map(
      (c) => `- [${c.level}] ${c.rule}`,
    ),
    '',
    'Implementation contract:',
    '1. Follow loaded FAIF context only; do not load the whole framework.',
    '2. Inspect existing project conventions and reuse existing code.',
    '3. Make the smallest change that satisfies the task.',
    '4. Do not declare completion until FAIF Verification passes.',
    '',
    'Selected context:',
    ...(runtime.context.selected || []).map((x) => `- ${x}`),
  ].join('\n');
}

async function run(root, task, opts = {}) {
  if (!task) throw new Error('Task is required');
  const paths = opts.paths || [];
  const limits = resourceLimits.validate({
    task,
    paths,
    agentTimeoutMs: opts.agentTimeoutMs,
    maxAttempts: opts.maxAttempts,
    maxFiles: opts.maxFiles,
    implementCommand: opts.implementCommand,
    reworkCommand: opts.reworkCommand,
  });
  if (limits.status === 'FAIL') throw new Error(`RESOURCE_LIMIT:${limits.problems.join(';')}`);
  const previous = loadState(root);
  const existingLock = path.join(root, '.faif', 'runtime.lock');
  if (previous && previous.task === task && terminalStatus(previous.status) && !opts.force) {
    return { ...previous, resumed: false, idempotent: true };
  }
  const provisionalRunId =
    previous && previous.task === task && opts.resume && recoverableStatus(previous.status)
      ? previous.runId
      : crypto.randomUUID();
  if (!acquireLock(root, provisionalRunId, opts)) {
    const lock = fs.existsSync(existingLock) ? fs.readFileSync(existingLock, 'utf8') : '{}';
    throw new Error(`RUNTIME_BUSY: another execution holds the runtime lock (${lock})`);
  }
  let lockReleased = false;
  const release = () => {
    if (!lockReleased) {
      lockReleased = true;
      releaseLock(root, provisionalRunId);
    }
  };
  try {
    const resume = Boolean(
      opts.resume &&
      previous &&
      previous.task === task &&
      recoverableStatus(previous.status) &&
      (previous.status === 'IMPLEMENTING' || previous.implementation?.status === 'PASS'),
    );
    if (resume) runtimeIntegrity.invalidate(root);
    const risk = analyzeRisk(task, paths, 'LOW');
    const runId = resume ? previous.runId : provisionalRunId;
    const state = resume
      ? {
          ...previous,
          status: 'RESUMING',
          resumedAt: new Date().toISOString(),
          attempts: previous.attempts || [],
        }
      : {
          schemaVersion: 4,
          runId,
          task,
          root,
          status: 'ROUTING',
          startedAt: new Date().toISOString(),
          attempts: [],
          risk,
          stages: initialStages(),
        };
    if (!state.stages) state.stages = initialStages();
    writeEvent(root, {
      type: resume ? 'runtime.resume' : 'runtime.start',
      runId,
      task,
      previousStatus: previous?.status || null,
    });

    const registry = resume
      ? state.agentRegistry || agentRegistry.build(root, [])
      : agentRegistry.build(root, []);
    state.agentRegistry = registry;
    const selectionPolicy = agentSelection.loadPolicy(root);
    const selection = agentSelection.select(
      registry,
      opts.agentCapability || 'implement',
      opts.agentCandidates || null,
      selectionPolicy,
    );
    state.agentSelection = agentSelection.explain(selection);
    writeEvent(root, {
      type: 'runtime.agent-selection',
      runId,
      capability: opts.agentCapability || 'implement',
      selection: state.agentSelection,
    });
    if (!opts.implementCommand && selection.selected?.commandConfigured)
      opts.implementCommand =
        registry.agents.find((a) => a.id === selection.selected.id)?.command || '';
    // Configuration Layer: resolve the selected agent's effective configuration
    // (framework < agent-defaults < project < project-agent < task) so a host
    // consuming the handoff/state can see which rules/skills/workflows/policies
    // and settings actually apply, without the runtime having to know any
    // agent's native format. Purely additive: nothing above or below this line
    // reads `state.configuration` today, so it changes no existing behavior.
    if (selection.selected?.id) {
      try {
        state.configuration = require('./config-resolver').resolve({
          project: root,
          agentId: selection.selected.id,
          task: { config: opts.taskConfig || null },
        });
      } catch (error) {
        state.configuration = {
          status: 'ERROR',
          error: { code: error.code || 'CONFIG_RESOLVE_FAILED', message: error.message },
        };
      }
      writeEvent(root, {
        type: 'runtime.configuration-resolved',
        runId,
        agentId: selection.selected.id,
        status: state.configuration.status,
      });
    }
    saveState(root, state);
    maybeInjectFailure(opts, 'routing');
    let context = resume
      ? {
          selected: state.context?.selected || [],
          include: state.context?.include || {},
          reasons: state.context?.reasons || [],
          budget: state.context?.budget || {},
          metrics: state.context?.metrics || null,
          repository: state.context?.repository || {},
          feedback: state.context?.feedback || null,
          configuration: state.context?.configuration || null,
          route: state.route,
        }
      : runJson(
          'context-engine.js',
          [
            task,
            '--project',
            root,
            ...(selection.selected?.id ? ['--agent', selection.selected.id] : []),
            ...paths.flatMap((p) => ['--path', p]),
          ],
          root,
        );
    maybeInjectFailure(opts, 'context');
    const route = context.route;
    state.route = route;
    state.stages.router = true;
    state.risk = analyzeRisk(task, paths, 'LOW');
    state.context = {
      selected: context.selected,
      include: context.include,
      reasons: context.reasons,
      budget: context.budget,
      metrics: context.metrics,
      quality: context.quality || null,
      optimization: context.optimization || null,
      degradation: context.degradation || null,
      repository: context.repository,
      feedback: context.feedback || null,
      configuration: context.configuration || null,
    };
    state.stages.context = true;
    state.stages.memory = true;
    const initialRegistry = regressionRegistry.buildRegistry(root);
    state.regression = {
      targetedProfiles: initialRegistry.summary.targetedProfiles || [],
      recurring: initialRegistry.summary.recurring || 0,
      conflicts: initialRegistry.summary.conflicts || 0,
    };
    state.regression.adaptiveRecommended = adaptiveValidation.recommend(
      root,
      state.regression.targetedProfiles,
    ).recommended;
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
    state.stages.replication = true;
    state.evidenceArchiveIndex = evidenceArchiveIndex.build(root);
    state.workerResultReconciliation = workerResultReconciliation.reconcile(root);
    state.archiveIntegrity = archiveIntegrity.check(root);
    if (!resume)
      writeEvent(root, {
        type: 'runtime.routed',
        runId,
        route,
        decisionTrace: route.decisionTrace || null,
        selected: context.selected,
        contextMetrics: context.metrics || null,
      });

    const constraints = buildConstraints(task, root, paths);
    const framework = describeFramework(root);
    // Secondary agents (implementation / rework / host-command) receive the
    // canonical FAIF location via env when resolvable, so framework-level
    // commands work for them too. Nothing is injected when unresolved — an
    // honest NOT CONFIGURED beats a wrong path.
    const childFramework = agentPaths.resolveFrameworkRoot(root);
    const childEnv = {
      ...process.env,
      FAIF_RUNTIME_PID: String(process.pid),
      FAIF_RUN_ID: runId,
      ...(childFramework ? { FAIF_ROOT: childFramework.root } : {}),
    };
    state.constraints = constraints;
    const handoff = renderHandoff({
      task,
      route,
      context,
      framework,
      risk: state.risk,
      impact: { impact: 'PENDING' },
      constraints,
      regression: state.regression,
      validationPolicy: state.validationPolicy,
      testSynthesis: state.testSynthesis,
      portfolio: state.portfolio,
      testEffectiveness: state.testEffectiveness,
      causal: state.causal,
      experimentDesign: state.experimentDesign,
      provenanceReconciliation: state.provenanceReconciliation,
      experimentExecution: state.experimentExecution,
      statisticalOutcome: state.statisticalOutcome,
      experimentReproducibility: state.experimentReproducibility,
      evidenceQualityGates: state.evidenceQualityGates,
      replicationQueue: state.replicationQueue,
      evidenceRetention: state.evidenceRetention,
      replicationWorker: state.replicationWorker,
      evidenceArchiveIndex: state.evidenceArchiveIndex,
      workerResultReconciliation: state.workerResultReconciliation,
      archiveIntegrity: state.archiveIntegrity,
    });
    state.handoff = handoff;
    saveState(root, state);

    if (!resume || previous?.status === 'IMPLEMENTING') {
      // In adapter mode, the implementation command is executed by the host agent.
      // --implement-command is a deterministic bridge for CLI integrations/tests.
      if (opts.implementCommand) {
        state.status = 'IMPLEMENTING';
        state.stages.agent = true;
        saveState(root, state);
        maybeInjectFailure(opts, 'implementation');
        const command = opts.implementCommand
          .replaceAll('{task}', task)
          .replaceAll('{handoff}', handoff);
        const [program, ...rest] = tokenize(command);
        const { file, args } = resolveSpawn(program, rest);
        const r = spawnSync(file, args, {
          cwd: root,
          encoding: 'utf8',
          maxBuffer: 8 * 1024 * 1024,
          timeout: Number(opts.agentTimeoutMs || 10 * 60 * 1000),
          env: childEnv,
        });
        state.implementation = {
          status: r.error?.code === 'ETIMEDOUT' ? 'TIMEOUT' : r.status === 0 ? 'PASS' : 'FAIL',
          timedOut: r.error?.code === 'ETIMEDOUT',
          command,
          spawnError: r.error ? { code: r.error.code || null, message: r.error.message } : null,
          stdout: (r.stdout || '').slice(-6000),
          stderr: (r.stderr || '').slice(-6000),
        };
        writeEvent(root, {
          type: 'runtime.implementation',
          runId,
          status: state.implementation.status,
        });
        if (
          r.status !== 0 &&
          Array.isArray(opts.fallbackCommands) &&
          opts.fallbackCommands.length
        ) {
          const configuredCandidates = opts.fallbackCommands.map((x, i) =>
            typeof x === 'string' ? { id: `fallback-${i + 1}`, command: x } : x,
          );
          const allowedIds = new Set(configuredCandidates.map((x) => x.id));
          const registryCandidates = registry.agents.filter((a) => allowedIds.has(a.id));
          const fallbackPolicy = registry.fallbackPolicy || {};
          const eligible =
            fallbackPolicy.enabled === false
              ? []
              : registryCandidates.filter((a) => agentRegistry.canUse(a, fallbackPolicy, a.health));
          const candidates = eligible.length
            ? configuredCandidates.filter((x) => eligible.some((a) => a.id === x.id))
            : registry.agents.length
              ? []
              : configuredCandidates;
          const fallback = agentFallback.execute(
            root,
            task,
            command,
            candidates,
            handoff,
            (file, args, options) => spawnSync(file, args, { ...options, env: childEnv }),
          );
          state.fallback = fallback;
          writeEvent(root, {
            type: 'runtime.agent-fallback',
            runId,
            status: fallback.status,
            selected: fallback.selected || null,
            registryVersion: registry.version,
            policyEnabled: fallbackPolicy.enabled !== false,
          });
          if (fallback.status === 'PASS')
            state.implementation = {
              ...state.implementation,
              status: 'PASS',
              fallback: true,
              fallbackId: fallback.selected,
              fallbackCommand: fallback.command,
            };
        }
        if (state.implementation.status !== 'PASS') {
          state.status = 'FAIL';
          contextFeedback.record(root, {
            runId,
            task,
            selected: context.selected,
            outcome: 'IMPLEMENTATION_FAILURE',
            metrics: {
              coverage: context.metrics?.coverage?.signalCoverage,
              relevance: context.metrics?.relevance?.score,
              redundancy: context.metrics?.redundancy?.score,
            },
          });
          writeEvent(root, { type: 'runtime.failed', runId, status: state.status });
          saveState(root, state);
          state.evidenceIntegrity = runtimeIntegrity.finalize(root, runId);
          writeStageActivity(root, runId, state);
          release();
          return state;
        }
      } else {
        state.status = 'IMPLEMENTATION_HANDOFF';
        saveState(root, state);
        state.evidenceIntegrity = runtimeIntegrity.finalize(root, runId);
        writeStageActivity(root, runId, state);
        release();
        return state;
      }
    }

    maybeInjectFailure(opts, 'impact-risk');
    const impact = analyzeImpact(root, null);
    state.impact = impact;
    state.stages.impact = true;
    state.risk = analyzeRisk(task, [...paths, ...impact.changedFiles], impact.impact);
    state.constraints = buildConstraints(task, root, impact.changedFiles);
    const registryAfterChange = regressionRegistry.buildRegistry(root);
    state.regression = {
      targetedProfiles: registryAfterChange.summary.targetedProfiles || [],
      recurring: registryAfterChange.summary.recurring || 0,
      conflicts: registryAfterChange.summary.conflicts || 0,
    };
    state.regression.adaptiveRecommended = adaptiveValidation.recommend(
      root,
      state.regression.targetedProfiles,
    ).recommended;
    state.handoff = renderHandoff({
      task,
      route,
      context,
      framework,
      risk: state.risk,
      impact,
      constraints: state.constraints,
      regression: state.regression,
      validationPolicy: state.validationPolicy,
      testSynthesis: state.testSynthesis,
      portfolio: state.portfolio,
      testEffectiveness: state.testEffectiveness,
      causal: state.causal,
      experimentDesign: state.experimentDesign,
      provenanceReconciliation: state.provenanceReconciliation,
      experimentExecution: state.experimentExecution,
      statisticalOutcome: state.statisticalOutcome,
      experimentReproducibility: state.experimentReproducibility,
      evidenceQualityGates: state.evidenceQualityGates,
      replicationQueue: state.replicationQueue,
      evidenceRetention: state.evidenceRetention,
      replicationWorker: state.replicationWorker,
      evidenceArchiveIndex: state.evidenceArchiveIndex,
      workerResultReconciliation: state.workerResultReconciliation,
      archiveIntegrity: state.archiveIntegrity,
    });
    saveState(root, state);
    writeEvent(root, {
      type: 'runtime.impact-risk',
      runId,
      impact: impact.impact,
      risk: state.risk.risk,
    });

    maybeInjectFailure(opts, 'verification');
    const maxAttempts = Number(opts.maxAttempts || CONFIG.maxReworkAttempts);
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      state.status = 'VERIFYING';
      state.stages.verification = true;
      state.verificationStartedAt = new Date().toISOString();
      saveState(root, state);
      maybeInjectFailure(opts, 'verifying');
      const defaultMaxFiles =
        state.risk.risk === 'CRITICAL' ? 20 : state.risk.risk === 'HIGH' ? 16 : 12;
      const verification = buildReport(root, task, {
        noRun: false,
        maxFiles: Number(opts.maxFiles || defaultMaxFiles),
      });
      const row = { attempt, verification };
      row.verificationMetrics = verificationMetrics.calculate(verification, null, null, null);
      // The report-contract check holds the agent's LATEST report to the
      // contract: attempt 1 reviews the implementation stdout, later attempts
      // review the rework stdout that produced the current workspace state.
      // (A rework whose command failed never loops — the run is terminal there
      // — so the last attempt's rework stdout is always the freshest report.)
      const latestReport =
        (state.attempts.at(-1) &&
          state.attempts.at(-1).rework &&
          state.attempts.at(-1).rework.stdout) ||
        state.implementation?.stdout ||
        null;
      row.selfReview = selfReview(task, root, {
        noVerify: true,
        maxFiles: Number(opts.maxFiles || 12),
        reportText: latestReport,
      });
      writeEvent(root, {
        type: 'runtime.self-review',
        runId,
        attempt,
        status: row.selfReview.status,
      });
      state.attempts.push(row);
      writeEvent(root, {
        type: 'runtime.verification',
        runId,
        attempt,
        status: verification.status,
        metrics: row.verificationMetrics,
      });
      evidenceProvenance.record(root, {
        provenanceType: 'verification',
        claimLevel: 'observed',
        sourceId: `runtime:${attempt}`,
        task,
        eventType: 'runtime.verification',
        subject: 'verification.status',
        value: verification.status,
      });
      const evidenceQuality = scoreEvidence({
        verification,
        selfReview: row.selfReview,
        judge: row.judge,
        recurring: state.regression.recurring > 0,
      });
      row.evidenceQuality = evidenceQuality;
      state.evidenceQuality = evidenceQuality;
      state.stages.evidence = true;
      const profileOutcome =
        verification.status === 'FAIL'
          ? 'CAUGHT'
          : state.regression.recurring > 0
            ? 'MISSED'
            : 'PASS';
      adaptiveValidation.record(root, {
        profiles: state.regression.targetedProfiles,
        outcome: profileOutcome,
        task,
      });
      const regressionFingerprint =
        state.regression.recurring > 0 && registryAfterChange.regressions?.[0]?.fingerprint
          ? registryAfterChange.regressions[0].fingerprint
          : `task:${crypto.createHash('sha256').update(task).digest('hex').slice(0, 12)}`;
      const testAdded = (impact?.changedFiles || []).some((f) =>
        /(?:\.test\.|\.spec\.|__tests__|tests?)/i.test(f),
      );
      attribution.record(root, {
        fingerprint: regressionFingerprint,
        profiles: state.regression.targetedProfiles,
        outcome: profileOutcome,
        testAdded,
        regressionOutcome:
          testAdded && verification.status === 'PASS' && state.regression.recurring > 0
            ? 'PREVENTED'
            : undefined,
      });
      state.testEffectiveness = testEffectiveness.build(root).summary;
      state.portfolio = validationPortfolio.optimize(root, state.risk.requiredValidation || []);
      state.regression.adaptiveRecommended = adaptiveValidation.recommend(
        root,
        state.regression.targetedProfiles,
      ).recommended;
      writeEvent(root, {
        type: 'runtime.evidence-quality',
        runId,
        attempt,
        score: evidenceQuality.score,
        level: evidenceQuality.level,
        adaptive: state.regression.adaptiveRecommended,
      });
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
        row.judge = {
          verdict: 'REWORK',
          score: 0,
          issues: [
            verification.status === 'FAIL'
              ? 'Deterministic verification failed; evidence is authoritative.'
              : 'Self-review found blocking issues.',
          ],
          reasoning_summary:
            'Fix deterministic verification/self-review failures before acceptance.',
        };
      } else if (opts.judge || isHighRisk(task)) {
        try {
          row.judge = await judge(
            {
              task,
              verification,
              repository: context.repository,
              diff: '',
              risk: state.risk,
              impact,
              constraints: state.constraints,
              selfReview: row.selfReview,
            },
            { provider: opts.provider, model: opts.model },
          );
        } catch (e) {
          row.judge = {
            verdict: 'INSUFFICIENT_EVIDENCE',
            score: 0,
            issues: [e.message],
            reasoning_summary: 'Judge unavailable.',
          };
        }
      } else {
        row.judge = {
          verdict: 'PASS',
          score: verification.status === 'PASS' ? 10 : 9,
          issues: [],
          reasoning_summary: 'No deterministic hard failures; optional judge disabled.',
        };
      }

      row.verificationMetrics = verificationMetrics.calculate(
        verification,
        row.selfReview,
        row.judge,
        row.rework,
      );
      state.verificationMetrics = row.verificationMetrics;
      writeEvent(root, {
        type: 'runtime.verification-metrics',
        runId,
        attempt,
        metrics: row.verificationMetrics,
      });

      // Feedback lifecycle: turn this attempt's deterministic evidence into
      // structured, stably-identified issues and reconcile them against the
      // issues the previous attempts saw. Resolution is possible here and only
      // here, because only a real verification run can supply this evidence.
      const detectedIssues = feedbackLifecycle.deriveIssues({
        verification,
        selfReview: row.selfReview,
        judge: row.judge,
      });
      const reconciled = feedbackLifecycle.reconcile({
        previous: state.feedback?.issues || [],
        detected: detectedIssues,
        attempt,
        at: new Date().toISOString(),
      });
      const active = feedbackLifecycle.activeIssues(reconciled.issues);
      const blocking = feedbackLifecycle.blockingIssues(reconciled.issues);
      // The mode is resolved ONCE per run (CLI > config > AUTO) so the runtime and
      // the standalone loop can never disagree about which policy is in force.
      const reworkMode = feedbackLifecycle.normalizeMode(opts.reworkMode || CONFIG.reworkMode);
      const manualTrigger = opts.manualTrigger === true;
      const decideInput = {
        mode: reworkMode,
        all: reconciled.issues,
        active,
        blocking,
        attempt,
        maxAttempts,
        verification,
        selfReview: row.selfReview,
        judge: row.judge,
        confidenceAccepted: row.verificationMetrics.confidence.accepted,
        hasReworkCommand: Boolean(opts.reworkCommand),
      };
      // Manual recovery is the same policy with one documented extra input, not a
      // bypass: the budget and verification-only resolution still apply.
      const decision = manualTrigger
        ? feedbackLifecycle.triggerRework(decideInput)
        : feedbackLifecycle.decide(decideInput);
      state.reworkMode = reworkMode;
      // A run that is not going to reattempt parks whatever is still unresolved as
      // BLOCKED (Rule 6). A run that WILL reattempt must keep the issues ACTIVE:
      // blocking them here would strip them from the agent payload below. A
      // WAITING_FOR_REWORK run keeps them active too -- it is continuable, so
      // marking it BLOCKED would falsely claim the work is unrecoverable.
      const terminal =
        decision.action === feedbackLifecycle.ACTION.BLOCKED ||
        decision.action === feedbackLifecycle.ACTION.REWORK_REQUIRED;
      const decisionState = terminal
        ? {
            ...reconciled,
            issues: feedbackLifecycle.markBlocked(reconciled.issues, {
              attempt,
              at: new Date().toISOString(),
            }),
          }
        : reconciled;
      state.feedback = feedbackLifecycle.summarize(decisionState, decision);
      row.feedback = state.feedback;
      writeEvent(root, {
        type: 'runtime.feedback',
        runId,
        attempt,
        action: decision.action,
        trigger: decision.trigger,
        active: state.feedback.summary.active,
        blocking: state.feedback.summary.blocking,
        resolved: state.feedback.summary.resolved,
        regressed: state.feedback.summary.regressed,
        blocked: state.feedback.summary.blocked,
        issues: state.feedback.blockingIssueIds,
      });

      if (decision.action === feedbackLifecycle.ACTION.DONE) {
        contextFeedback.record(root, {
          runId,
          task,
          selected: context.selected,
          outcome: 'PASS',
          metrics: {
            coverage: context.metrics?.coverage?.signalCoverage,
            relevance: context.metrics?.relevance?.score,
            redundancy: context.metrics?.redundancy?.score,
          },
        });
        state.learning = learningLoop.analyze(task, root, {
          review: row.selfReview,
          verification,
        });
        learningLoop.saveCandidates(root, state.learning);
        writeEvent(root, {
          type: 'runtime.learning',
          runId,
          candidates: state.learning.candidates.length,
        });
        state.status = 'PASS';
        state.finishedAt = new Date().toISOString();
        writeEvent(root, { type: 'runtime.complete', runId, status: 'PASS', attempt });
        saveState(root, state);
        state.evidenceIntegrity = runtimeIntegrity.finalize(root, runId);
        writeStageActivity(root, runId, state);
        release();
        return state;
      }

      contextFeedback.record(root, {
        runId,
        task,
        selected: context.selected,
        outcome: 'REWORK_REQUIRED',
        metrics: {
          coverage: context.metrics?.coverage?.signalCoverage,
          relevance: context.metrics?.relevance?.score,
          redundancy: context.metrics?.redundancy?.score,
        },
      });

      // Parked: continuable but not automatic. The run stops here WITHOUT marking
      // the issues blocked, and records exactly how to continue it.
      if (decision.action === feedbackLifecycle.ACTION.WAITING_FOR_REWORK) {
        state.learning = learningLoop.analyze(task, root, {
          review: row.selfReview,
          verification,
        });
        learningLoop.saveCandidates(root, state.learning);
        writeEvent(root, {
          type: 'runtime.learning',
          runId,
          candidates: state.learning.candidates.length,
        });
        state.status = 'WAITING_FOR_REWORK';
        state.manualRecovery = {
          required: true,
          mode: reworkMode,
          flag: '--manual-rework',
          note: 'Re-run the same command with --manual-rework to release exactly one rework. The attempt budget still applies.',
        };
        state.finishedAt = new Date().toISOString();
        writeEvent(root, { type: 'runtime.failed', runId, status: state.status });
        saveState(root, state);
        state.evidenceIntegrity = runtimeIntegrity.finalize(root, runId);
        writeStageActivity(root, runId, state);
        release();
        return state;
      }

      if (
        decision.action === feedbackLifecycle.ACTION.BLOCKED ||
        decision.action === feedbackLifecycle.ACTION.REWORK_REQUIRED
      ) {
        state.learning = learningLoop.analyze(task, root, {
          review: row.selfReview,
          verification,
        });
        learningLoop.saveCandidates(root, state.learning);
        writeEvent(root, {
          type: 'runtime.learning',
          runId,
          candidates: state.learning.candidates.length,
        });
        state.status = verification.status === 'FAIL' ? 'FAIL' : 'REWORK_REQUIRED';
        state.finishedAt = new Date().toISOString();
        writeEvent(root, { type: 'runtime.failed', runId, status: state.status });
        saveState(root, state);
        state.evidenceIntegrity = runtimeIntegrity.finalize(root, runId);
        writeStageActivity(root, runId, state);
        release();
        return state;
      }

      state.status = 'REWORKING';
      state.stages.rework = true;
      saveState(root, state);
      maybeInjectFailure(opts, 'reworking');
      // The agent receives only the issues that are still unresolved, each with a
      // stable id. {feedback} is the rendered, active-only instruction; {evidence}
      // stays the raw record so existing adapters keep working unchanged.
      const reworkRequest = feedbackLifecycle.renderReworkRequest({
        decision,
        issues: state.feedback.issues,
      });
      row.reworkRequest = reworkRequest;
      state.feedback.issues = feedbackLifecycle.markInProgress(state.feedback.issues, {
        attempt,
        at: new Date().toISOString(),
      });
      saveState(root, state);
      const evidence = JSON.stringify({
        task,
        verification,
        judge: row.judge,
        feedback: reworkRequest,
      });
      const command = opts.reworkCommand
        .replaceAll('{task}', task)
        .replaceAll('{evidence}', evidence)
        .replaceAll('{feedback}', reworkRequest.instruction);
      const [program, ...rest] = tokenize(command);
      const { file, args } = resolveSpawn(program, rest);
      const r = spawnSync(file, args, {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 8 * 1024 * 1024,
        timeout: Number(opts.agentTimeoutMs || 10 * 60 * 1000),
        env: childEnv,
      });
      row.rework = {
        status: r.error?.code === 'ETIMEDOUT' ? 'TIMEOUT' : r.status === 0 ? 'PASS' : 'FAIL',
        timedOut: r.error?.code === 'ETIMEDOUT',
        spawnError: r.error ? { code: r.error.code || null, message: r.error.message } : null,
        stdout: (r.stdout || '').slice(-6000),
        stderr: (r.stderr || '').slice(-6000),
      };
      row.verificationMetrics = verificationMetrics.calculate(
        verification,
        row.selfReview,
        row.judge,
        row.rework,
      );
      state.verificationMetrics = row.verificationMetrics;
      writeEvent(root, {
        type: 'runtime.rework',
        runId,
        attempt,
        status: row.rework.status,
        metrics: row.verificationMetrics,
      });
      if (r.status !== 0) {
        state.status = 'FAIL';
        state.finishedAt = new Date().toISOString();
        writeEvent(root, { type: 'runtime.failed', runId, status: state.status });
        saveState(root, state);
        state.evidenceIntegrity = runtimeIntegrity.finalize(root, runId);
        writeStageActivity(root, runId, state);
        release();
        return state;
      }
    }
    state.status = 'FAIL';
    writeEvent(root, { type: 'runtime.failed', runId, status: state.status });
    saveState(root, state);
    state.evidenceIntegrity = runtimeIntegrity.finalize(root, runId);
    writeStageActivity(root, runId, state);
    release();
    return state;
  } catch (e) {
    const current = loadState(root);
    const failed = {
      ...(current || { schemaVersion: 4, runId: provisionalRunId, task, root }),
      status: 'FAIL',
      failure: {
        code: e.code === 'RUNTIME_BUSY' ? 'RUNTIME_BUSY' : 'RUNTIME_EXCEPTION',
        message: e.message,
      },
      finishedAt: new Date().toISOString(),
    };
    try {
      writeEvent(root, {
        type: 'runtime.exception',
        runId: failed.runId,
        status: 'FAIL',
        message: e.message,
      });
      writeEvent(root, {
        type: 'runtime.failed',
        runId: failed.runId,
        status: 'FAIL',
        reason: failed.failure.code,
      });
      saveState(root, failed);
      runtimeIntegrity.finalize(root, failed.runId);
    } catch {}
    release();
    throw e;
  }
}

async function main() {
  const root = path.resolve(arg(process.argv, '--project', process.cwd()));
  const task = arg(process.argv, '--task', taskFromArgs());
  const paths = process.argv.flatMap((a, i, arr) =>
    a === '--path' && arr[i + 1] ? [arr[i + 1]] : [],
  );
  const result = await run(root, task, {
    resume: flag('--resume'),
    force: flag('--force'),
    paths,
    implementCommand: arg(process.argv, '--implement-command'),
    fallbackCommands: arg(process.argv, '--fallback-commands')
      ? JSON.parse(arg(process.argv, '--fallback-commands'))
      : [],
    reworkCommand: arg(process.argv, '--rework-command'),
    reworkMode: arg(process.argv, '--rework-mode'),
    manualTrigger: flag('--manual-rework'),
    judge: flag('--judge'),
    provider: arg(process.argv, '--provider'),
    model: arg(process.argv, '--model'),
    maxAttempts: arg(process.argv, '--max-attempts'),
    maxFiles: arg(process.argv, '--max-files'),
    agentTimeoutMs: arg(process.argv, '--agent-timeout-ms'),
  });
  if (flag('--json')) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`FAIF Runtime v2: ${result.status}`);
    console.log(result.handoff || '');
    if (result.attempts?.length) console.log(`verification attempts: ${result.attempts.length}`);
    if (result.status === 'WAITING_FOR_REWORK')
      console.log(
        'Rework is parked. Re-run the same command with --manual-rework to release one rework.',
      );
  }
  // WAITING_FOR_REWORK exits 0: it is a continuable park, not a failed run, and a
  // non-zero code would make every caller treat it as terminal.
  process.exit(
    ['PASS', 'IMPLEMENTATION_HANDOFF', 'WAITING_FOR_REWORK'].includes(result.status) ? 0 : 1,
  );
}
if (require.main === module)
  main().catch((e) => {
    const root = path.resolve(arg(process.argv, '--project', process.cwd()));
    const previous = loadState(root);
    if (previous?.runId) {
      const failed = {
        ...previous,
        status: 'FAIL',
        failure: { code: 'RUNTIME_EXCEPTION', message: e.message },
        finishedAt: new Date().toISOString(),
      };
      try {
        writeEvent(root, {
          type: 'runtime.exception',
          runId: previous.runId,
          status: 'FAIL',
          message: e.message,
        });
        writeEvent(root, {
          type: 'runtime.failed',
          runId: previous.runId,
          status: 'FAIL',
          reason: 'RUNTIME_EXCEPTION',
        });
        saveState(root, failed);
        runtimeIntegrity.finalize(root, previous.runId);
      } catch {}
    }
    console.error(e.message);
    process.exit(1);
  });

function writeStageActivity(root, runId, state) {
  const stageActivityPath = path.join(root, '.faif', 'stage-activity.jsonl');

  const projectRoot = path.resolve(root);
  const projectName = path.basename(projectRoot);
  const projectId = crypto.createHash('sha256').update(projectRoot).digest('hex').slice(0, 8);

  const tmpDir = os.tmpdir();
  const rootAbs = path.resolve(root);
  let kind = 'real';
  if (rootAbs.startsWith(tmpDir)) {
    kind = 'test';
  } else if (
    rootAbs.includes(path.join('benchmarks', 'fixture')) ||
    rootAbs.includes(path.join('tests', 'fixtures'))
  ) {
    kind = 'fixture';
  }

  const entry = {
    schemaVersion: 2,
    project: {
      name: projectName,
      id: projectId,
    },
    kind,
    runId,
    ts: new Date().toISOString(),
    stages: evidenceStageActivity(state),
  };

  try {
    fs.appendFileSync(stageActivityPath, JSON.stringify(entry) + '\n');
  } catch {
    // Silently ignore write errors
  }
}

module.exports = {
  run,
  renderHandoff,
  isHighRisk,
  evidenceHandoffLines,
  writeStageActivity,
  evidenceStageActivity,
  initialStages,
  STAGE_NAMES,
};
