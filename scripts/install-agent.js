// install-agent.js — install the framework into an agent adapter layout.
//
// Usage: node scripts/install-agent.js <cline|cursor|codex|claude|gemini|copilot> [targetDir] [flags]
//   targetDir defaults to the current directory (the user's project).
//   --global, -g    install to agent HOME instead of per-project
//
// What it does:
//   1. copies the agent-facing layers (policies, rules, skills, standards,
//      personas, workflows, playbooks, checklists, commands, triggers, context)
//      into the adapter's layout, overwriting framework-owned paths but NEVER
//      deleting files it does not own (user-authored rules survive an upgrade);
//   2. for "cline" GLOBAL installs: also runs export-to-cline.js to sync skills
//      to ~/.cline/skills/ (project installs never touch the global catalog;
//      project-specific skills stay in .faif and runtime context).
//   3. writes a version stamp (<adapter-root>/agent-version.json) with the
//      framework version, git sha and per-destination file counts — the input
//      for `doctor.js` to detect stale or broken installs.
//   4. for "cursor" installs: exports skills in the native Agent Skills
//      format via export-to-cursor.js (project → <project>/.cursor/skills
//      with every tier, global → ~/.cursor/skills with the core tier).
//      Cursor reads skills only as <skills-root>/**/<name>/SKILL.md, so the
//      raw skills layer is never copied for this adapter.
//
// Environment:
//   CLINE_HOME, CLAUDE_HOME, CURSOR_HOME, GEMINI_HOME, CODEX_HOME
//     override default agent home (used with --global)
//
// Examples:
//   npm run install:global                  # cline to agent HOME (~/.cline/, skills → ~/.cline/skills/)
//   npm run install:agent -- cline [dir]    # cline per-project: <project>/.cline/
//   npm run install:cursor                 # per-project: <project>/.cursor/ (skills → <project>/.cursor/skills/)
//   npm run install:cursor -- --global     # global: $CURSOR_HOME (skills → ~/.cursor/skills/)
//   npm run install:codex /project        # per-project codex

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const {
  AGENTS,
  resolveAgentHome,
  resolveSkillsDir,
  parseArgs,
  writeFrameworkLocation,
  relativeFrameworkLocator,
} = require('./agent-paths');
const ownership = require('./ownership');
const adapterRegistry = require('./adapter-registry');
const { install: installRuntimeBootstrap } = require('./adapter-runtime');
const runtimePayload = require('./runtime-payload');
const { getAgentPlan, provisionProjectAgent } = require('./agent-installation');
const { ensureGitignore } = require('./gitignore-ensure');
const skillsCatalog = require('./shared/skills-catalog');

// Where this adapter's skill export lands, or null when it gets none. Cline's
// skills root is global by design, so a project install exports nothing; ZCode
// and Cursor export to the project's adapter root or to the agent home. The
// same path is handed to the exporter as `--target` and stamped for doctor:
// one source, so the stamp cannot describe a directory nobody wrote to.
function skillsExportTarget(adapter, args, destRoot) {
  const globalTarget = () => resolveSkillsDir(adapter, { global: true });
  if (adapter === 'cline') return args.global ? globalTarget() : null;
  if (adapter === 'cursor' || adapter === 'zcode')
    return args.global ? globalTarget() : path.join(destRoot, 'skills');
  return null;
}

// Adapter layer overrides and per-project skips live in `adapter-registry.js`.
// `commands` maps to the canonical `commands/` layer; it used to point at
// `prompts/commands`, a directory that does not exist (the prompt layer was
// folded into `commands/`), so the Cline command install silently wrote nothing.
const ADAPTER_OVERRIDES = new Proxy(
  {},
  {
    get: (_t, adapter) => adapterRegistry.layersView(adapter),
    ownKeys: () => adapterRegistry.ADAPTER_IDS,
    getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
  },
);

// For Cline: never copy skills per-project (Cline reads only ~/.cline/skills/).
// Skills go to global ~/.cline/skills/ via runExportSkills() — global installs
// only; project installs never touch the global catalog.
const SKIP_LAYERS_PER_PROJECT = new Proxy(
  {},
  {
    get: (_t, adapter) => adapterRegistry.skipLayersPerProject(adapter),
    ownKeys: () => adapterRegistry.ADAPTER_IDS,
    getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
  },
);

// The project-owned canonical content root. Named once, in agent-paths.js, and
// imported from there by the installer, the resolver and the gitignore template
// so the three cannot drift apart.

// A2: context files owned by the framework's own repository. They describe
// FAIF itself or another project (e.g. an analyze-project report, a foreign ADR
// log, illustrative lessons) and must never be seeded into a host context as if
// they were that project's memory. Each one has a canonical, fact-free
// replacement in templates/context/.
const FRAMEWORK_OWNED_CONTEXT = ['decisions.md', 'project-health.md', 'lessons.md'];

// Global Cline install: Cline manages ~/.cline and only consumes rules/,
// workflows/ and skills/ (in its own UI format) there. Other layers are not
// recognized by Cline — keep global installs to what it actually reads;
// the full layer set is available per-project or from the repo.

function countFiles(dir) {
  // A layer the plan declares may legitimately be absent from a given checkout
  // (or the copy of it may have been skipped). Counting zero is the honest
  // answer; an unguarded scandir turned that into a crash with a stack trace.
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      // mirror doctor.js: framework-managed files are excluded from drift math
      if (e.name === 'agent-version.json' || e.name === '00-faif-runtime.md') continue;
      if (e.isDirectory()) walk(path.join(d, e.name));
      else n++;
    }
  })(dir);
  return n;
}

function copyLayer(src, dest) {
  fs.cpSync(src, dest, { recursive: true, force: true });
  return countFiles(dest);
}

function copySkillsTier(src, dest, tier) {
  fs.mkdirSync(dest, { recursive: true });
  let copied = 0;
  for (const category of fs.readdirSync(src, { withFileTypes: true })) {
    if (!category.isDirectory()) continue;
    const srcDir = path.join(src, category.name);
    const destDir = path.join(dest, category.name);
    for (const file of fs.readdirSync(srcDir, { withFileTypes: true })) {
      if (!file.isFile() || !file.name.endsWith('.md') || file.name === 'README.md') continue;
      const sourceFile = path.join(srcDir, file.name);
      const content = fs.readFileSync(sourceFile, 'utf8').replace(/\r\n/g, '\n');
      const match = content.match(/^tier:\s*(core|extended)\s*$/m);
      const fileTier = match ? match[1] : 'extended';
      if (tier !== 'all' && fileTier !== tier) continue;
      fs.mkdirSync(destDir, { recursive: true });
      fs.copyFileSync(sourceFile, path.join(destDir, file.name));
      copied++;
    }
  }
  return copied;
}

function gitSha() {
  const r = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : 'unknown';
}

function runExportSkills(_args) {
  // Cline reads skills only from the global home (~/.cline/skills/), never
  // per-project — so a GLOBAL install exports there. Project installs never
  // touch the global catalog (matching this file's header promise). Default
  // tier for a global export is "core"; pass FAIF_EXPORT_TIER=all to override.
  const skillsHome = resolveAgentHome('cline', { global: true });
  const skillsDir = path.join(skillsHome, 'skills');
  console.log(`exporting skills to ${skillsDir}`);

  const exportArgs = [path.join(__dirname, 'export-to-cline.js'), '--global', '--prune'];
  const tier = process.env.FAIF_EXPORT_TIER;
  if (tier && ['core', 'extended', 'all'].includes(tier)) {
    exportArgs.push('--tier', tier);
  }

  const r = spawnSync('node', exportArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: 'inherit',
  });

  if (r.status !== 0) {
    console.error('warning: skill export failed, continuing anyway');
  }
}

// Cursor reads skills as <skills-root>/**/<name>/SKILL.md (Agent Skills
// standard), never as raw .md files — so the skills layer is not copied for
// this adapter (adapter-registry `skipLayersPerProject`) and a converted
// export is the only skills a Cursor install gets. Per-project → the
// project's own .cursor/skills with every tier (that is where Cursor looks
// for project skills); global → the documented global root ~/.cursor/skills
// with the core tier. FAIF_EXPORT_TIER overrides both, as for Cline.
function runExportCursorSkills(args, destRoot) {
  const exportArgs = [
    path.join(__dirname, 'export-to-cursor.js'),
    '--prune',
    '--target',
    skillsExportTarget('cursor', args, destRoot),
  ];
  // --global keeps the exporter's core-tier default; the path is explicit.
  if (args.global) exportArgs.push('--global');
  const tier = process.env.FAIF_EXPORT_TIER;
  if (tier && ['core', 'extended', 'all'].includes(tier)) {
    exportArgs.push('--tier', tier);
  }

  const r = spawnSync('node', exportArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: 'inherit',
  });

  if (r.status !== 0) {
    console.error('warning: cursor skill export failed, continuing anyway');
  }
}

// ZCode reads skills as <skills-root>/<name>/SKILL.md (Agent Skills standard,
// flat layout), never as raw .md files — so the skills layer is not copied
// for this adapter (adapter-registry `skipLayersPerProject`) and a converted
// export is the only skills a ZCode install gets. Per-project → the
// project's own .zcode/skills with every tier (that is where ZCode looks
// for workspace skills); global → the documented global root ~/.zcode/skills
// with the core tier. FAIF_EXPORT_TIER overrides both, as for Cline/Cursor.
function runExportZcodeSkills(args, destRoot) {
  const exportArgs = [
    path.join(__dirname, 'export-to-zcode.js'),
    '--prune',
    '--target',
    skillsExportTarget('zcode', args, destRoot),
  ];
  // --global keeps the exporter's core-tier default; the path is explicit.
  if (args.global) exportArgs.push('--global');
  const tier = process.env.FAIF_EXPORT_TIER;
  if (tier && ['core', 'extended', 'all'].includes(tier)) {
    exportArgs.push('--tier', tier);
  }

  const r = spawnSync('node', exportArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: 'inherit',
  });

  if (r.status !== 0) {
    console.error('warning: zcode skill export failed, continuing anyway');
  }
}

function main() {
  const args = parseArgs(process.argv);
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log(
      'Usage: node install-agent.js <agent> [targetDir] [--global]\n' +
        `  <agent>         one of: ${Object.keys(AGENTS).join(', ')}\n` +
        '  [targetDir]     project directory for per-project installs (default: cwd)\n' +
        '  --global, -g    install to agent HOME (~/.cline, ~/.claude, etc.)\n' +
        '  --scope=global|project|both   alternative to --global / --both\n' +
        '  --both          run the global install, then the project install\n' +
        '  --mode=full|lite  install profile (default: full)\n' +
        '  --cwd=<dir>     project directory (alternative to targetDir)',
    );
    process.exit(0);
  }
  const wantsBoth = process.argv.includes('--both') || process.argv.includes('--scope=both');
  const scopeArg = process.argv.find((arg) => arg.startsWith('--scope='));
  if (wantsBoth) {
    const projectArgs = process.argv
      .slice(2)
      .filter(
        (arg) =>
          !['--both', '--scope=both'].includes(arg) &&
          arg !== '--global' &&
          !arg.startsWith('--scope='),
      );
    const globalArgs = [...projectArgs, '--global'];
    const run = (argv) =>
      spawnSync(process.execPath, [__filename, ...argv], {
        cwd: process.cwd(),
        env: process.env,
        stdio: 'inherit',
      });
    const globalRun = run(globalArgs);
    if (globalRun.status !== 0) process.exit(globalRun.status || 1);
    const projectRun = run(projectArgs);
    process.exit(projectRun.status || 0);
  }
  if (scopeArg && !['--scope=global', '--scope=project'].includes(scopeArg)) {
    console.error(`invalid --scope: ${scopeArg.split('=')[1]}; use global, project or both`);
    process.exit(1);
  }
  if (scopeArg === '--scope=global') args.global = true;
  // Install profile is explicit: never inferred from the host, so a mistake is a
  // loud error rather than a silently different installation.
  const INSTALL_MODES = ['full', 'lite'];
  const mode = args.mode || 'full';
  if (!INSTALL_MODES.includes(mode)) {
    console.error(`invalid --mode: ${mode}; use ${INSTALL_MODES.join(' or ')}`);
    process.exit(1);
  }
  const [adapter, targetArg] = args.positional;

  const conf = AGENTS[adapter];
  if (!conf) {
    console.log(
      `unknown agent: ${adapter || '(none)'}\n` +
        `known agents: ${Object.keys(AGENTS).join(', ')}\n` +
        '\nUsage: node install-agent.js <agent> [targetDir] [--global]\n' +
        '  --global, -g    install to agent HOME (~/.cline, ~/.claude, etc.)',
    );
    process.exit(1);
  }

  // Resolve destination:
  //   --global → agent home (~/.cline)
  //   no arg   → targetDir/.cline (or --cwd if set)
  let destRoot;
  if (args.global) {
    destRoot = resolveAgentHome(adapter, { global: true });
  } else {
    const cwd = args.cwd || args.project || targetArg || process.cwd();
    destRoot = resolveAgentHome(adapter, { global: false, cwd });
  }

  const overrides = ADAPTER_OVERRIDES[adapter] || {};
  const counts = {};
  const installationPlan = getAgentPlan(adapter, ROOT);
  const skipLayers = SKIP_LAYERS_PER_PROJECT[adapter] || [];
  // Declared here rather than further down: the canonical layer root below is
  // derived from it, and a later declaration would be in the temporal dead zone.
  const projectRoot = args.global
    ? process.cwd()
    : args.cwd || args.project || targetArg || process.cwd();
  // Copilot does not consume FAIF layer directories. It auto-loads only the paths
  // recorded in the Copilot Installation Contract (scripts/agent-install-copilot.js,
  // evidence-based). Copying policies/ rules/ standards/ … into .github/ would create
  // files Copilot never reads — that is fabricated support, not an installation, so
  // Copilot is installed through its own contract and skips the layer copy entirely.
  const nativeConfigOnly = adapter === 'copilot';
  const layers = nativeConfigOnly
    ? []
    : args.global
      ? installationPlan.globalLayers
      : installationPlan.projectLayers;

  // ── Canonical layer vs projection ────────────────────────────────────────
  // A project install has two roots with different jobs:
  //
  //   <project>/.agent/<layer>   CANONICAL — the project's own content, named
  //                               after the framework's layers and identical for
  //                               every adapter. This is what a human edits.
  //   <adapter>/<dest>            PROJECTION — the layout the agent natively
  //                               reads, regenerated from the canonical root.
  //
  // Separating them is what makes "edit once" true. Before, a Cline install wrote
  // `.cline/rules/` and a Claude install wrote `.claude/rules/`, so a project that
  // used two agents had two divergent copies of the same content. A global install
  // has no project to own a canonical root, so it is projection-only, as before.
  //
  // The canonical root is written for every adapter, including Copilot: the content
  // belongs to the project, not to the agent. Copilot simply has no projection,
  // which is exactly what its contract says.
  // ── Ownership ─────────────────────────────────────────────────────────────
  // The manifest records what THIS install wrote into the adapter directory, so a
  // file a human has since edited is recognised and left alone on the next run.
  // It is read before anything is written, because its whole purpose is to describe
  // the state the install is about to change.
  //
  // There is no second copy of the content. The adapter directory is the single
  // place an agent reads from, and it is also where a project's own edits live;
  // a separate canonical root was tried and removed — it duplicated ~1 MB per
  // project and only bought cross-adapter propagation, which a project with one
  // agent never used. What matters is the guarantee below: an edit survives.

  const ownershipManifest =
    ownership.readManifest(path.join(destRoot, 'agent-ownership.json')) || {};
  const ownershipNext = {};
  // Paths in installer output always use forward slashes. `path.relative` emits
  // the platform separator, so the same install printed `.cline\config` on Windows
  // and `.cline/config` on Linux — output that a reader copies, and that tests on
  // either platform must not have to special-case.
  function displayPath(target) {
    return String(target).split(path.sep).join('/');
  }

  const preservedFiles = [];

  // Write a framework file without clobbering a human edit. `expectedHash` is
  // the manifest hash from the previous install; undefined means "not ours".
  // This is the only place layer files are copied: without it the loop below
  // records hashes for files that were never written and the install is empty.
  function writeOwned(file, source, expectedHash) {
    if (fs.existsSync(file) === false) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.copyFileSync(source, file);
      return 'WRITTEN';
    }
    if (expectedHash === undefined) {
      // Present but never stamped: a human's file from before this manifest existed.
      preservedFiles.push(displayPath(path.relative(projectRoot, file)));
      return 'PRESERVED';
    }
    if (ownership.hashFile(file) === expectedHash) {
      // Exactly what we wrote last time — still ours, safe to refresh.
      fs.copyFileSync(source, file);
      return 'WRITTEN';
    }
    // Content differs: the file has been edited. The project owns it now.
    preservedFiles.push(displayPath(path.relative(projectRoot, file)));
    return 'PRESERVED';
  }

  const installedLayerDests = {};
  // Read existing ownership manifest to detect user edits that should be preserved
  const existingManifest = fs.existsSync(path.join(destRoot, 'agent-ownership.json'))
    ? ownership.readManifest(path.join(destRoot, 'agent-ownership.json'))
    : null;

  for (const layer of layers) {
    if (skipLayers.includes(layer)) continue;
    // A2: the project context is project-owned state — seeded separately below
    // from the canonical templates, never copied from the framework repository.
    if (!args.global && layer === 'context') continue;
    // The projection is derived from the canonical root when there is one, so a
    // host that the user has already customised keeps serving its own content.
    const srcDir = path.join(ROOT, layer);
    if (fs.existsSync(srcDir) === false) continue;
    const dest = path.join(destRoot, overrides[layer] || layer);
    fs.mkdirSync(dest, { recursive: true });

    // Check for user-edited files in this layer that should be preserved
    const layerPreserved = [];
    if (existingManifest && existingManifest.layers && existingManifest.layers[layer]) {
      for (const rel of Object.keys(existingManifest.layers[layer])) {
        const existingFile = path.join(destRoot, layer, rel);
        if (fs.existsSync(existingFile)) {
          const existingHash = ownership.hashFile(existingFile);
          // If the on-disk file differs from the framework original, it's a user edit
          // We'll keep the user's version and record it as preserved
          if (existingHash !== ownership.hashFile(path.join(srcDir, rel || ''))) {
            layerPreserved.push(rel);
          }
        }
      }
    }

    // Copy all files from the framework layer to the destination.
    // If a file was user-edited, we copy the USER's version (from destRoot if it exists)
    // rather than overwriting it with the framework original.
    for (const rel of ownership.listFiles(srcDir)) {
      const target = path.join(dest, rel);
      const source = path.join(srcDir, rel);
      writeOwned(target, source, ownershipManifest.layers?.[layer]?.[rel]);

      // If this file was user-edited, preserve the user's version. writeOwned
      // has already recorded it as PRESERVED (and kept the user's content), so
      // pushing again would count one edit twice under two path spellings.
      if (layerPreserved.includes(rel)) {
        const userSource = path.join(destRoot, layer, rel);
        if (fs.existsSync(userSource)) {
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.copyFileSync(userSource, target);
          // Record the user's hash, not the framework's
          ownershipNext[layer] = ownershipNext[layer] || {};
          ownershipNext[layer][rel] = ownership.hashFile(source);
          continue;
        }
      }

      // Copy the framework original
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(source, target);

      // Record the hash of what the FRAMEWORK holds, never of what happens to be
      // on disk. Stamping the disk copy would make a preserved edit look
      // "unchanged" on the next run, and the protection would go blind exactly
      // one reinstall after it first saved someone's file.
      ownershipNext[layer] = ownershipNext[layer] || {};
      ownershipNext[layer][rel] = ownership.hashFile(source);
    }
    installedLayerDests[overrides[layer] || layer] = dest;
  }
  // Global installs deliberately receive only the mandatory core skills.
  // Project installs can receive the complete catalog where the native agent
  // supports project-local skills; Cline remains global-native-only.
  if (args.global && !skipLayers.includes('skills') && !nativeConfigOnly) {
    const src = path.join(ROOT, 'skills');
    const dest = path.join(destRoot, overrides.skills || 'skills');
    counts.skills = copySkillsTier(src, dest, installationPlan.globalSkills);
    installedLayerDests[overrides.skills || 'skills'] = dest;
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

  // Install the host-native bootstrap. It is created only when the host entrypoint
  // does not already exist, so user-authored instructions are never overwritten.
  // (`projectRoot` is declared above, next to the canonical layer root that uses it.)
  // Runtime payload = the transitive closure of the runtime entrypoints
  // (scripts/runtime-payload.js), not a hand-maintained file list: a host must
  // be able to run what it depends on. Missing modules are reported instead of
  // silently producing a half-working install.
  //
  // `full` installs everything a host may run (core + optional capabilities).
  // `lite` installs the mandatory core closure and nothing else. Both come from
  // this one planner — there is no second file list anywhere.
  const plan = runtimePayload.plan(ROOT);
  const payload =
    mode === 'lite'
      ? {
          scripts: plan.core.scripts,
          configs: plan.core.configs,
          agentConfigs: plan.core.agentConfigs,
          missingScripts: plan.core.missingScripts,
          unknownConfigReads: plan.core.unknownConfigReads,
        }
      : plan;
  if (mode === 'lite' && plan.optional.scripts.some((name) => plan.core.scripts.includes(name))) {
    console.error('lite install would include an optional module: this is a payload bug');
    process.exit(1);
  }
  const runtimeScriptDest = path.join(destRoot, 'runtime', 'scripts');
  fs.mkdirSync(runtimeScriptDest, { recursive: true });
  for (const name of payload.scripts) {
    if (name.includes('lib/cli.js')) {
      console.log(
        'DEBUG: copying',
        name,
        'from',
        path.join(ROOT, 'scripts', name),
        'to',
        path.join(runtimeScriptDest, name),
      );
    }
    const destFile = path.join(runtimeScriptDest, name);
    fs.mkdirSync(path.dirname(destFile), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'scripts', name), destFile);
  }
  if (payload.missingScripts.length > 0) {
    console.log(
      `warning: runtime payload incomplete, missing scripts: ${payload.missingScripts.join(', ')}`,
    );
  }
  const runtimeConfigDest = path.join(destRoot, 'runtime', 'config');
  fs.mkdirSync(runtimeConfigDest, { recursive: true });
  for (const name of payload.configs) {
    const src = path.join(ROOT, 'config', name);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(runtimeConfigDest, name));
  }
  // Agent configs are resolved by id at runtime, so the (small, fixed) set is
  // shipped whole — a documented exception to the static scan.
  for (const name of payload.agentConfigs) {
    const src = path.join(ROOT, 'config', name);
    if (!fs.existsSync(src)) continue;
    const dest = path.join(runtimeConfigDest, name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
  counts['runtime'] = countFiles(path.join(destRoot, 'runtime'));

  // Copilot: install the evidence-based native configuration instead of FAIF layers.
  // This is the only place that writes Copilot files, and readiness/doctor verify the
  // very same artifact list (scripts/agent-install-copilot.js → inspect()).
  // The stamp is written LATER, after the runtime bootstrap has produced the
  // faif-agent artifact — a stamp written before that would record a partial install.
  if (nativeConfigOnly) {
    const copilotInstall = require('./agent-install-copilot');
    const level = args.global ? 'global' : 'project';
    const written = copilotInstall.installLevel(level, {
      project: projectRoot,
      env: process.env,
      frameworkRoot: ROOT,
    });
    for (const entry of written.results) {
      if (entry.action === 'delegated') continue;
      const reason = entry.reason ? ` (${entry.reason})` : '';
      console.log(
        `copilot ${entry.id}: ${entry.action} ${displayPath(path.relative(process.cwd(), entry.path)) || entry.path}${reason}`,
      );
    }
    console.log(`copilot install: ${level} scope -> ${written.root}`);
  }

  // Canonical framework location: a RELATIVE locator plus package identity —
  // never an absolute path, so hosts stay portable. Runtime resolves it at
  // runtime (FAIF_ROOT → FAIF_HOME → this file → legacy feedback.json →
  // discovery next to the project), and framework-level commands degrade to
  // NOT CONFIGURED / DEFERRED when nothing resolves. Written for both scopes:
  // a global install has no project, so it records it under the agent home.
  const sourceSha = gitSha();
  const locationHostRoot = args.global ? destRoot : projectRoot;
  const locator = relativeFrameworkLocator(locationHostRoot, ROOT);
  const locationFile = writeFrameworkLocation(locationHostRoot, {
    schemaVersion: 1,
    root: locator,
    resolution: locator ? 'relative' : 'discovery-or-env',
    packageName: pkg.name,
    version: pkg.version,
    gitSha: sourceSha,
    hostRuntimeDir: relativeFrameworkLocator(locationHostRoot, path.join(destRoot, 'runtime')),
    adapter: adapter,
    installationScope: args.global ? 'global' : 'project',
    installedAt: new Date().toISOString(),
  });
  console.log(
    `framework source: ${locator || '(discovery/env)'} · ${pkg.name}@${pkg.version} -> ${displayPath(path.relative(locationHostRoot, locationFile)) || locationFile}`,
  );

  // A2: the project context is project-owned state. A fresh install seeds it
  // from the canonical templates in templates/context/ (neutral, no facts about
  // FAIF or any other project); framework-owned context files are removed from
  // the seed. An existing host context is left completely untouched — reinstall
  // must never overwrite project facts. Project scope only: a global install has
  // no project context (contract: Cline-native global layers only).
  if (!args.global) {
    const contextDest = path.join(destRoot, overrides.context || 'context');

    // Context is project-owned: seeded once from the neutral templates, then never
    // touched again. An existing context is the project's own memory and is left
    // exactly as it is.
    if (fs.existsSync(contextDest) === false) {
      copyLayer(path.join(ROOT, 'context'), contextDest);
      for (const name of FRAMEWORK_OWNED_CONTEXT) {
        const owned = path.join(contextDest, name);
        if (fs.existsSync(owned)) fs.rmSync(owned);
      }
      const templateDir = path.join(ROOT, 'templates', 'context');
      if (fs.existsSync(templateDir)) {
        for (const entry of fs
          .readdirSync(templateDir)
          .filter((f) => f.endsWith('.md'))
          .sort()) {
          fs.copyFileSync(path.join(templateDir, entry), path.join(contextDest, entry));
        }
      }
      console.log('context: seeded project context from canonical templates');
    } else {
      console.log('context: kept existing project context (project-owned)');
    }
    counts.context = countFiles(contextDest);
    installedLayerDests.context = contextDest;

    // A3: project-local documentation scaffold. Minimal and additive: an existing
    // file is never overwritten, a reinstall changes nothing, and the framework's
    // own docs/ is not copied into a host — host documentation and framework
    // documentation are different entities.
    //
    // These land in the canonical `.agent/docs/`, not in `<project>/docs/`. A host
    // installed before that move keeps its `docs/` files: they are adopted into the
    // canonical location first, so an ADR index a project already maintains is
    // carried over rather than replaced by a fresh template.
    const hostRecords = require('./host-records');
    const DOCS_SCAFFOLD = [
      {
        record: 'adr-index',
        target: path.join('docs', 'adr', 'README.md'),
        source: path.join('templates', 'project', 'adr-readme.md'),
      },
      {
        record: 'gaps',
        target: path.join('docs', 'gaps.md'),
        source: path.join('templates', 'project', 'gaps.md'),
      },
    ];
    for (const item of DOCS_SCAFFOLD) {
      const destFile = hostRecords.recordPath(destRoot, item.record);
      if (fs.existsSync(destFile)) {
        console.log(
          `docs: kept existing ${displayPath(displayPath(path.relative(projectRoot, destFile)))}`,
        );
        continue;
      }
      const srcFile = path.join(ROOT, item.source);
      if (!fs.existsSync(srcFile)) continue;
      fs.mkdirSync(path.dirname(destFile), { recursive: true });
      fs.copyFileSync(srcFile, destFile);
      console.log(
        `docs: created ${displayPath(displayPath(path.relative(projectRoot, destFile)))}`,
      );
    }
  }

  // A9: host feedback store. A project install provisions the local,
  // agent-agnostic feedback store (.faif/feedback/{gaps,lessons,incidents}),
  // records where this installation came from so `feedback-command.js export`
  // can find the framework inbox, and wires `npm run report-gap` when the
  // host has a package.json (additive: an existing script is never touched).
  // Global installs skip this — they have no project to report from.
  if (!args.global) {
    const feedbackRoot = path.join(projectRoot, '.faif', 'feedback');
    for (const typeDir of ['gaps', 'lessons', 'incidents']) {
      fs.mkdirSync(path.join(feedbackRoot, typeDir), { recursive: true });
    }
    const fbConfigPath = path.join(projectRoot, '.faif', 'config', 'feedback.json');
    fs.mkdirSync(path.dirname(fbConfigPath), { recursive: true });
    let fbConfig = {};
    if (fs.existsSync(fbConfigPath)) {
      try {
        fbConfig = JSON.parse(fs.readFileSync(fbConfigPath, 'utf8'));
      } catch (_err) {
        fbConfig = {};
      }
    }
    // The framework target itself lives in framework-location.json (one fact,
    // one place); this file only carries the feedback schema stamp.
    fbConfig.schemaVersion = 1;
    delete fbConfig.frameworkRoot;
    fbConfig.updatedAt = new Date().toISOString();
    fs.writeFileSync(fbConfigPath, JSON.stringify(fbConfig, null, 2) + '\n', 'utf8');
    console.log(
      `feedback store: ${displayPath(path.relative(projectRoot, feedbackRoot)) || feedbackRoot} (export target resolved at runtime)`,
    );

    const hostPkgPath = path.join(projectRoot, 'package.json');
    const hostReportGap = path.join(destRoot, 'runtime', 'scripts', 'report-gap.js');
    const hostReportGapRel = displayPath(path.relative(projectRoot, hostReportGap));
    // Wire the script only when the file it points at was actually installed.
    // report-gap.js is an OPTIONAL module, so a lite profile (core closure only)
    // legitimately does not ship it. Wiring the script regardless left lite
    // hosts with `npm run report-gap` failing on a module never delivered.
    if (!fs.existsSync(hostReportGap)) {
      console.log('note: report-gap is not part of this install profile; no npm script added');
    } else if (fs.existsSync(hostPkgPath)) {
      try {
        const hostPkg = JSON.parse(fs.readFileSync(hostPkgPath, 'utf8'));
        hostPkg.scripts = hostPkg.scripts || {};
        if (!hostPkg.scripts['report-gap']) {
          hostPkg.scripts['report-gap'] = 'node ' + hostReportGapRel;
          fs.writeFileSync(hostPkgPath, JSON.stringify(hostPkg, null, 2) + '\n', 'utf8');
          console.log(`npm script added: report-gap -> node ${hostReportGapRel}`);
        }
      } catch (err) {
        console.log(
          `warning: could not add report-gap npm script (${err.message}); run: node ${hostReportGapRel} --add ...`,
        );
      }
    } else {
      console.log(
        `note: no package.json at ${projectRoot}; run feedback with: node ${hostReportGapRel} --add ...`,
      );
    }
  }
  // A global install configures the AGENT HOME, never the project the caller
  // happens to be standing in: copilot and cline already targeted destRoot,
  // while claude/codex/cursor/gemini wrote the bootstrap into <cwd> — splitting
  // one global install across two trees (layers in the home, bootstrap in a
  // random project) and violating the same rule the copilot branch states.
  // dirOverride flattens the project-shaped spec.dir ('.cline/rules',
  // '.cursor/rules') so a dir-shaped bootstrap lands beside the copied layers
  // in the home instead of <home>/.<adapter>/rules/. A spec that declares its
  // own globalDir (copilot) or lives at the home root (dir: '') keeps its own
  // layout — only cline and cursor are dir-shaped without a globalDir.
  const globalBootstrap = args.global;
  const bootstrapSpec = adapterRegistry.specsView()[adapter];
  const bootstrapTarget = globalBootstrap ? destRoot : path.resolve(projectRoot);
  const bootstrap = installRuntimeBootstrap(adapter, bootstrapTarget, {
    frameworkRoot: args.global ? 'runtime' : undefined,
    dirOverride:
      globalBootstrap && bootstrapSpec.dir && bootstrapSpec.globalDir === undefined
        ? 'rules'
        : undefined,
    global: args.global,
    mode,
    frameworkInfo: {
      packageName: pkg.name,
      version: pkg.version,
      gitSha: sourceSha,
      locator: locator,
    },
  });

  // Stamp counts are computed AFTER the bootstrap lands (with doctor's
  // exclusions applied in countFiles), so reinstalls over an existing install
  // count identically to fresh installs — a pre-existing bootstrap no longer
  // inflates the stamped counts and doctor stays green.
  for (const [layerKey, destPath] of Object.entries(installedLayerDests)) {
    counts[layerKey] = countFiles(destPath);
  }

  const stamp = {
    framework: pkg.version,
    adapter,
    installedAt: new Date().toISOString(),
    gitSha: gitSha(),
    layers: counts,
    installationScope: args.global ? 'global' : 'project',
    globalSkillTier: args.global ? installationPlan.globalSkills : null,
    projectSkillTier: args.global ? null : installationPlan.projectSkills,
    skillsInstalled: !skipLayers.includes('skills'),
    runtimeBootstrap: true,
  };
  fs.writeFileSync(
    path.join(destRoot, 'agent-version.json'),
    JSON.stringify(stamp, null, 2) + '\n',
  );

  // The ownership manifest is written LAST, after every file this install touched
  // is in its final state. Writing it earlier would stamp files that a later step
  // still changes, and the next install would then see a false "UNCHANGED".
  // Written LAST, after every file this install touched is in its final state:
  // writing it earlier would stamp files a later step still changes, and the next
  // install would see a false "UNCHANGED".
  ownership.writeManifest(path.join(destRoot, 'agent-ownership.json'), {
    adapter,
    framework: pkg.version,
    gitSha: stamp.gitSha,
    installedAt: stamp.installedAt,
    layers: ownershipNext,
  });

  // Say plainly what was kept, because a silently preserved file looks
  // identical to one the install simply forgot.
  if (preservedFiles.length > 0) {
    const shown = preservedFiles.slice(0, 3).join(', ') + (preservedFiles.length > 3 ? ', …' : '');
    console.log(
      `content: kept ${preservedFiles.length} locally modified file(s) untouched: ${shown}`,
    );
    console.log(
      'content: delete a file to let the install manage it again, or keep editing it as project-owned.',
    );
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(
    `installed ${total} files -> ${displayPath(path.relative(process.cwd(), destRoot)) || destRoot}`,
  );
  console.log(
    `framework ${stamp.framework} @ ${stamp.gitSha.slice(0, 7)}; stamped agent-version.json`,
  );
  console.log(`run "node scripts/doctor.js ${destRoot}" to verify the install.`);
  console.log(
    `${bootstrap.created ? 'created' : bootstrap.skipped ? 'kept existing' : 'updated'} runtime bootstrap: ${bootstrap.file}`,
  );
  if (bootstrap.skipped)
    console.log(
      `existing ${bootstrap.file} was not overwritten; merge the FAIF runtime instructions into the host entrypoint to enable automatic routing/verification.`,
    );

  // The Copilot contract stamp is written after the bootstrap so it records the
  // finished state, including the faif-agent artifact the bootstrap produces.
  if (nativeConfigOnly) {
    const copilotInstall = require('./agent-install-copilot');
    const level = args.global ? 'global' : 'project';
    const copilotStamp = copilotInstall.writeStamp(level, {
      project: projectRoot,
      env: process.env,
      frameworkRoot: ROOT,
    });
    console.log(
      `copilot stamp: ${displayPath(path.relative(process.cwd(), copilotStamp.path)) || copilotStamp.path} (${copilotStamp.stamp.status}, autoLoadedConfirmed=${copilotStamp.stamp.autoLoadedConfirmed})`,
    );
  }

  // A project install also provisions the project agent registry, so the agent
  // it just installed is known to the project (`faif agent use <agent>`,
  // selection and readiness all resolve through that registry). A global
  // install never writes project state.
  if (!args.global) {
    const provisioning = provisionProjectAgent(projectRoot, adapter);
    console.log(provisioning.message);
    if (provisioning.status === 'CREATED' || provisioning.status === 'APPENDED') {
      console.log(
        `  select it with: node scripts/faif-cli.js agent use ${adapter} --project=${projectRoot}`,
      );
    }

    // The install just vendored several hundred files into this project, so
    // `.gitignore` is part of the install, not an afterthought: without it a
    // `git add .` commits the whole installed framework. Derived from the
    // registry, additive only; blanket-root adapters ignore their root outright
    // (Copilot excepted — its root is the project's own `.github`).
    const ignore = ensureGitignore(projectRoot, adapter);
    console.log(
      ignore.unchanged
        ? `gitignore: already covers ${ignore.patterns.length} managed path(s)`
        : `gitignore: ${ignore.created ? 'created' : 'updated'} (+${ignore.added.length} path(s))`,
    );
  }

  // Cline's native Skills directory is global-only. A project install must
  // never mutate the user's global skill catalog; project-specific skills stay
  // in the canonical .faif configuration/context and are selected by runtime.
  // Cursor inverts the target, not the rule: its skills root is project-native
  // (.cursor/skills) as well as global (~/.cursor/skills), so both scopes get
  // the converted export and neither touches a raw layer copy.
  if (adapter === 'cline' && args.global) {
    runExportSkills(args);
  } else if (adapter === 'cline') {
    console.log(
      'Cline project install: native global skills unchanged; project-specific skills remain in .faif and runtime context.',
    );
  } else if (adapter === 'cursor') {
    runExportCursorSkills(args, destRoot);
  } else if (adapter === 'zcode') {
    runExportZcodeSkills(args, destRoot);
  }

  // Stamp what the export produced. The stamp above was written before the
  // export ran, so for every adapter whose skills arrive by export it read
  // `skillsInstalled: false` next to a full skills directory, and doctor had
  // nothing to compare the framework's catalog with.
  const skillsTarget = skillsExportTarget(adapter, args, destRoot);
  if (skillsTarget) {
    const stampPath = path.join(destRoot, 'agent-version.json');
    const stamp = JSON.parse(fs.readFileSync(stampPath, 'utf8'));
    const marked = skillsCatalog.MARKED_EXPORT[adapter] === true;
    // An unmarked export cannot be counted from its files; "installed" then
    // rests on the exporter having produced the directory.
    const exported = marked ? skillsCatalog.listExportedSkills(skillsTarget).length : null;
    // Relative to the stamp when the export sits under it (a project install):
    // a stamp may be committed with the project and must not carry a machine
    // path. A global export lies outside the adapter root and stays absolute.
    const rel = path.relative(destRoot, skillsTarget);
    const inside = rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
    stamp.skillsInstalled = stamp.skillsInstalled === true || fs.existsSync(skillsTarget);
    stamp.skillsExported = exported;
    stamp.skillsTarget = inside ? rel.split(path.sep).join('/') : skillsTarget;
    stamp.skillsMarked = marked;
    fs.writeFileSync(stampPath, JSON.stringify(stamp, null, 2) + '\n');
  }
}

// A failed install must say what failed, not dump a stack trace at a user who
// asked for a layer copy. `--debug` restores the trace for maintainers.
// Guarded so a `require()` from a test or another module never runs an install.
if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`install: ${error.message}`);
    if (process.argv.includes('--debug') && error.stack) console.error(error.stack);
    process.exit(1);
  }
}

module.exports = { main };
