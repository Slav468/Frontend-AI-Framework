#!/usr/bin/env node
// context-engine.js — deterministic context selector built on repo intelligence.
// Usage:
//   node scripts/context-engine.js "Fix the login form" --path src/features/login.tsx --json

const fs = require('fs');
const path = require('path');
const versionResolver = require('./version-resolver');
const agentPaths = require('./agent-paths');
const { spawnSync } = require('child_process');
const { calculateMetrics } = require('./context-metrics');
const contextFeedback = require('./context-feedback');
const policyIndex = require('./policy-index');
const contextQuality = require('./context-quality');
const configResolver = require('./config-resolver');
const ROOT = path.resolve(__dirname, '..');

// Load agent skills configuration. Canonical file: config/agent-skills.json
// (committed, ships with the framework); .faif/config/agent-skills.json is an
// optional per-host override on top of it.
function loadAgentSkillsConfig(projectRoot) {
    const candidates = [
        path.join(projectRoot, '.faif', 'config', 'agent-skills.json'),
        path.join(projectRoot, 'config', 'agent-skills.json'),
    ];
    for (const configPath of candidates) {
        if (!fs.existsSync(configPath)) continue;
        try {
            return JSON.parse(fs.readFileSync(configPath, 'utf8'));
        } catch (e) {
            // Invalid file: fall through to the next candidate / default.
        }
    }
    // Return default minimal config if not found
    return { core: [], profiles: {}, compose: {}, activation: { auto: [], onDemand: [] } };
}

// Resolve skills for a given task and profile.
// Skill names are canonical cat/name (matching route-task.skillGroups).
// hostBuiltins + profile.host are host-agent skills (not repo files), always
// present in the host, so they are unioned in unconditionally.
function resolveSkills(skillsConfig, task, profile = 'react-agent', taskType = 'create') {
    const core = skillsConfig.core || [];
    const profileNames = skillsConfig.compose?.[profile] || [];
    const profiles = skillsConfig.profiles || {};

    let profileSkills = [];
    let profileHost = [];
    for (const p of profileNames) {
        if (p === 'core') {
            // Already included in core
            continue;
        }
        const profileData = profiles[p];
        if (profileData?.add) {
            profileSkills = profileSkills.concat(profileData.add);
        }
        if (profileData?.host) {
            profileHost = profileHost.concat(profileData.host);
        }
    }

    // Host built-in skills are always present (not tiered/installed), so they are
    // unioned in regardless of profile.
    const hostSkills = [...new Set([...(skillsConfig.hostBuiltins || []), ...profileHost])];

    // Add auto-activation skills
    const autoSkills = skillsConfig.activation?.auto || [];

    // Add on-demand skills that match task keywords (config key is "on-demand";
    // "onDemand" kept as a tolerated alias). Keyword keys are canonical cat/name.
    const onDemandSkills =
        skillsConfig.activation?.['on-demand'] || skillsConfig.activation?.onDemand || [];
    const taskLower = task.toLowerCase();
    const matchedOnDemand = onDemandSkills.filter((skill) => {
        const keywords = {
            'optimization/performance-audit': [
                'performance',
                'perf',
                'optimize',
                'slow',
                'производитель',
                'медлен',
            ],
            'optimization/core-web-vitals': [
                'cwv',
                'lcp',
                'inp',
                'cls',
                'web vitals',
                'core web vitals',
            ],
            'ui/accessibility-audit': ['accessibility', 'a11y', 'aria', 'доступност', 'скринридер'],
            'testing/e2e-playwright': ['e2e', 'playwright', 'end-to-end', 'e2e test'],
            'react/debug-react': ['debug react', 'react devtools', 'component tree'],
            'debugging/root-cause-analysis': ['root cause', '5 whys', 'why', 'причин', 'rca'],
        };
        return keywords[skill]?.some((kw) => taskLower.includes(kw)) ?? false;
    });

    const allSkills = [
        ...new Set([...core, ...profileSkills, ...autoSkills, ...matchedOnDemand, ...hostSkills]),
    ];

    return {
        core,
        profile: profileNames,
        profileSkills,
        auto: autoSkills,
        onDemand: matchedOnDemand,
        host: hostSkills,
        resolved: allSkills,
        count: allSkills.length,
    };
}
const args = process.argv.slice(2);
const json = args.includes('--json');
const taskParts = [];
const filePaths = [];
let projectRoot = process.cwd();
let agentId = null;
for (let i = 0; i < args.length; i++) {
    if (args[i] === '--path' && args[i + 1]) {
        filePaths.push(args[++i]);
        continue;
    }
    if (args[i] === '--project' && args[i + 1]) {
        projectRoot = path.resolve(args[++i]);
        continue;
    }
    if (args[i].startsWith('--project=')) {
        projectRoot = path.resolve(args[i].slice(10));
        continue;
    }
    if (args[i] === '--agent' && args[i + 1]) {
        agentId = args[++i];
        continue;
    }
    if (args[i].startsWith('--agent=')) {
        agentId = args[i].slice(8);
        continue;
    }
    if (args[i] === '--json') continue;
    if (!args[i].startsWith('--')) taskParts.push(args[i]);
}
const task = taskParts.join(' ').trim();
if (!task) {
    console.error(
        'Usage: node scripts/context-engine.js "task" [--project dir] [--agent id] [--path file] [--json]',
    );
    process.exit(1);
}

function runJson(script, scriptArgs) {
    // Sibling runtime scripts are resolved from the runtime root (the directory
    // that owns `scripts/`), which differs from the layer root in an installed host.
    const r = spawnSync(
        process.execPath,
        [agentPaths.resolveRuntimeScript(script), ...scriptArgs, '--json'],
        { cwd: process.cwd(), encoding: 'utf8' },
    );
    if (r.status !== 0) throw new Error(r.stderr || `${script} failed`);
    return JSON.parse(r.stdout);
}
const repo = runJson('repo-intel.js', [projectRoot]);
const route = runJson('route-task.js', [task, ...filePaths.flatMap((p) => ['--path', p])]);

const include = new Set();
const reasons = [];
function add(ref, reason) {
    if (!include.has(ref)) {
        include.add(ref);
        reasons.push({ ref, reason });
    }
}

// Always include facts that the router needs to stay grounded.
add('repository-intelligence', 'verified project facts');
if (repo.framework) add(`framework:${repo.framework.name}`, 'detected framework');
if (repo.language.typescript) add('language:typescript', 'detected TypeScript usage');
for (const item of repo.styling) add(`styling:${item}`, 'detected styling technology');
for (const item of repo.state) add(`state:${item}`, 'detected state technology');
for (const item of repo.testing) add(`testing:${item}`, 'detected test tooling');
for (const item of repo.routing) add(`routing:${item}`, 'detected routing model');
if (repo.architecture.style)
    add(`architecture:${repo.architecture.style}`, 'detected architecture signal');
if (repo.conventions.dominantFileNaming)
    add(
        `convention:file-naming:${repo.conventions.dominantFileNaming}`,
        'observed naming distribution',
    );
for (const c of repo.conventionMiner?.conventions || [])
    add(`convention:${c.kind}:${c.value}`, `mined convention (${c.confidence} confidence)`);
for (const c of repo.dependencyIntelligence?.compatibility || [])
    add(`dependency:${c.rule}:${c.status}`, 'dependency compatibility evidence');
for (const alias of repo.language.aliases.slice(0, 20))
    add(`alias:${alias}`, 'tsconfig path alias');

// Task-sensitive context: keep it small and explainable.
const lower = task.toLowerCase();
if (/auth|login|logout|session|token|permission|role/.test(lower))
    add('domain:authentication', 'task signal');
if (/form|input|validation|dropdown|modal|button|component|ui|ux/.test(lower))
    add('domain:ui', 'task signal');
if (/api|fetch|request|endpoint|query|mutation|server/.test(lower))
    add('domain:api', 'task signal');
if (/seo|metadata|sitemap|robots/.test(lower)) add('domain:seo', 'task signal');
if (/accessib|a11y|keyboard|screen reader|aria/.test(lower))
    add('domain:accessibility', 'task signal');
if (/performance|slow|bundle|render|latency|optimi/.test(lower))
    add('domain:performance', 'task signal');
if (/test|spec|coverage|e2e/.test(lower)) add('domain:testing', 'task signal');

const feedback = contextFeedback.recommend(projectRoot, task);
for (const hint of feedback.hints) add(hint, 'deterministic feedback from prior runtime outcomes');

// The rules that govern this task, by canonical document. Without this the
// agent is told a check failed and given an internal id it cannot resolve; with
// it, the actual requirement arrives in the same context as the work.
const governing = policyIndex.policiesForTask(task);
for (const file of governing.files) add('policy:' + file, 'canonical policy governing this task');

// Configuration Layer: merge the resolved agent's rules/skills/workflows/
// policies/commands into the router's own include lists. This is additive —
// route.include (trigger-matched) always wins the position; a Configuration
// Layer id that isn't already present is appended, never used to remove or
// reorder what the router already selected. A missing/unresolvable agentId
// still resolves the framework+project layers (agentId: null), so even an
// agent-less invocation benefits from project-wide configuration.
const configuration = configResolver.resolve({ project: projectRoot, agentId, task: null });
const configInclude = { ...route.include };
const configIdsByField = {
    rules: (configuration.effective.rules || [])
        .map((entry) => (typeof entry === 'string' ? entry : entry.id))
        .filter(Boolean),
    skills: (configuration.effective.skills || [])
        .map((entry) => (typeof entry === 'string' ? entry : entry.id))
        .filter(Boolean),
    workflows: (configuration.effective.workflows || [])
        .map((entry) => (typeof entry === 'string' ? entry : entry.id))
        .filter(Boolean),
    policies: (configuration.effective.policies || [])
        .map((entry) => (typeof entry === 'string' ? entry : entry.id))
        .filter(Boolean),
    commands: (configuration.effective.commands || [])
        .map((entry) => (typeof entry === 'string' ? entry : entry.id))
        .filter(Boolean),
};
const configurationAdded = {};
if (configuration.status === 'OK') {
    for (const [field, ids] of Object.entries(configIdsByField)) {
        if (!ids.length) continue;
        const existing = new Set(configInclude[field] || []);
        const added = ids.filter((id) => !existing.has(id));
        if (added.length) {
            configInclude[field] = [...(configInclude[field] || []), ...added];
            configurationAdded[field] = added;
            for (const id of added)
                add(`${field}:${id}`, 'Configuration Layer (project/agent config)');
        }
    }
}

const context = {
    schemaVersion: 1,
    task,
    files: filePaths,
    // route-task already computes and scores the whole applicable set, and exposes
    // it as candidateTriggers / decisionTrace.decisions.selectedTriggers. This
    // object kept only primaryTrigger, so for a task spanning several domains the
    // agent saw the single highest scorer and concluded the other domains did not
    // apply — markdown rules were present in the scoring and absent from the
    // handoff. The whole set travels now, in score order, primaryTrigger first so
    // a single-trigger consumer is unaffected.
    //
    // Scoring and selection are different things. include is built from `selected`,
    // so a trigger that merely scored carries no policy, no rule and no skill —
    // listing it beside selected ones made the handoff look complete while the
    // governing rule was missing. Each entry now says which it is, and the two
    // sets are also exposed separately for consumers that only want one.
    route: {
        taskType: route.taskType,
        primaryTrigger: route.primaryTrigger,
        triggers: [
            ...(route.candidateTriggers || []),
            ...(route.decisionTrace?.decisions?.selectedTriggers || []),
        ]
            .filter((t, i, all) => all.findIndex((x) => x.name === t.name) === i)
            .map((t) => ({
                ...t,
                // Two different sets are both called "selected". `selectedTriggers` is
                // everything over the ratio threshold; `selectedForLoad` is the stricter
                // subset that actually builds include — it additionally requires keyword
                // evidence or a strong path (route-task.js). For "review the changes in
                // this commit" on docs/MODULE-AUDIT.md, markdown sat in selectedTriggers
                // with reason `path:**/*.md` and was absent from loadedTriggers, so its
                // policy never reached include while the list claimed it applied.
                loaded: (route.decisionTrace?.decisions?.loadedTriggers || []).some(
                    (s) => s.name === t.name,
                ),
            }))
            .map((t) => {
                if (t.loaded || t.name === route.primaryTrigger) return t;
                // A trigger that scored but was not loaded is not an error, but without a
                // reason it reads as a dropped rule. The rule is a path match alone never
                // qualifies a secondary trigger — it needs keyword evidence or a path
                // strong enough (route-task.js, CONFIG.pathWeight >= 50).
                const hasKeyword = (t.reasons || []).some((r) => r.startsWith('keyword:'));
                const onlyPath = (t.reasons || []).some((r) => r.startsWith('path:'));
                return {
                    ...t,
                    skipReason: hasKeyword
                        ? 'scored below the secondary ratio'
                        : onlyPath
                          ? 'path match alone does not qualify a secondary trigger; name the file in the task to load it'
                          : 'no keyword or path evidence',
                };
            })
            .sort((a, b) => (b.score || 0) - (a.score || 0)),
        selectedTriggers: [...(route.decisionTrace?.decisions?.selectedTriggers || [])],
        loadedTriggers: [...(route.decisionTrace?.decisions?.loadedTriggers || [])],
        candidateTriggers: [...(route.candidateTriggers || [])],
        personas: route.personas,
        memory: route.memory,
        decisionTrace: route.decisionTrace,
    },
    repository: repo,
    selected: [...include],
    include: configInclude,
    reasons,
    budget: { target: 18000, hard: 35000 },
    feedback,
    // Resolved dependency versions for this project: declared/resolved/major/source
    // plus the rule family each technology routes to. Unknown stays unknown.
    versions: versionResolver.contextBlock(versionResolver.resolve(projectRoot)),
    configuration: {
        agentId,
        status: configuration.status,
        errors: configuration.errors,
        added: configurationAdded,
    },
    // Agent skills configuration
    skills: (() => {
        const skillsConfig = loadAgentSkillsConfig(projectRoot);
        const profile = agentId || 'react-agent';
        return resolveSkills(skillsConfig, task, profile, route.taskType);
    })(),
};
context.metrics = calculateMetrics(context);
const qualityConfig = contextQuality.loadConfig(projectRoot);
context.quality = contextQuality.evaluate(context.metrics, qualityConfig);
context.optimization = contextQuality.optimize(context.include, context.metrics, qualityConfig);
if (context.optimization.changed) {
    context.include = context.optimization.include;
    context.metrics = calculateMetrics(context);
    context.quality = contextQuality.evaluate(context.metrics, qualityConfig);
}
context.degradation = contextQuality.compare(context.metrics, null, qualityConfig);
if (json) console.log(JSON.stringify(context, null, 2));
else {
    console.log('FAIF Context Engine');
    console.log(`Task: ${task}`);
    console.log(`Type: ${route.taskType}`);
    console.log(`Framework: ${repo.framework ? repo.framework.name : 'unknown'}`);
    console.log(`Selected context: ${include.size}`);
    for (const x of reasons) console.log(`  - ${x.ref}: ${x.reason}`);
}
