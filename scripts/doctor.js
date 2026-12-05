// doctor.js — verify an installed framework copy against its version stamp.
//
// Usage: node scripts/doctor.js [adapterDir]
//   adapterDir — the installed adapter root (.cline, .claude, .cursor, ...)
//                containing agent-version.json. Auto-detects when omitted
//                (looks for .cline/.claude/.cursor/.gemini/.agents in cwd).
//
// Checks:
//   1. a stamp exists (i.e. the copy was installed by install-agent.js);
//   2. per-layer file counts still match the stamp — files deleted, added or
//     half-updated since the install are reported;
//   3. for cline-layout copies with skills installed locally, every trigger
//     include still resolves (same check `npm run validate:cline` runs on the
//     repo side). For Cline per-project installs skills live in ~/.cline/skills/
//     and refscheck runs there instead.
//   4. feedback capability (A9): local store present, report-gap script
//     shipped, export capability shipped, framework feedback target —
//     informational only, NEVER a blocker; "NOT CONFIGURED" is valid.
//   5. skills export — for an adapter whose skills arrive by export (ZCode,
//     Cursor, global Cline), the stamped skills directory is compared with the
//     framework's catalog by name: a skill the install should export but does
//     not is "missing", an exported unit that matches no catalog skill is
//     "stale". Both mean the install fell behind the skills layer.
//
// Exit 0 = healthy, exit 1 = stale/broken (reinstall: npm run install:agent).

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPTS = __dirname;

const adapterRegistry = require('./adapter-registry');
const skillsCatalog = require('./shared/skills-catalog');
const { resolveSkillsDir } = require('./agent-paths');

// Derived from the canonical registry: the first segment of every adapter root,
// so a new adapter is discoverable here without editing this file.
const ADAPTER_ROOTS = adapterRegistry.adapterRootsView();

function findStampDir(base) {
  const direct = path.join(base, 'agent-version.json');
  if (fs.existsSync(direct)) return base;
  for (const r of ADAPTER_ROOTS) {
    const candidate = path.join(base, r);
    if (fs.existsSync(path.join(candidate, 'agent-version.json'))) return candidate;
  }
  // nested framework roots (codex/gemini keep layers under framework/)
  for (const r of ADAPTER_ROOTS) {
    const nested = path.join(base, r, 'framework');
    if (fs.existsSync(path.join(nested, 'agent-version.json'))) return nested;
  }
  return null;
}

function countFiles(dir) {
  let n = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'agent-version.json' || e.name === '00-faif-runtime.md') continue;
      if (e.isDirectory()) walk(path.join(d, e.name));
      else n++;
    }
  })(dir);
  return n;
}

// Files the project has edited, reported so a changed count is not mistaken for a
// damaged install. The installer keeps a human's edit instead of overwriting it,
// which means the stamped file count no longer matches — without this note that
// looks like drift. It never fails the run: a local edit is a supported state.
function checkLocalEdits(stampDir) {
  const ownership = require('./ownership');
  const manifest = ownership.readManifest(path.join(stampDir, 'agent-ownership.json'));
  if (!manifest || !manifest.layers) return [];
  const edited = [];
  for (const layer of Object.keys(manifest.layers)) {
    for (const rel of Object.keys(manifest.layers[layer])) {
      const file = path.join(stampDir, layer, rel);
      if (!fs.existsSync(file)) continue;
      if (ownership.hashFile(file) !== manifest.layers[layer][rel]) edited.push(layer + '/' + rel);
    }
  }
  if (edited.length === 0) return ['local edits: none (content matches the install)'];
  const shown = edited.slice(0, 3).join(', ') + (edited.length > 3 ? ', …' : '');
  return ['local edits: ' + edited.length + ' file(s) kept as yours — ' + shown];
}

// Skills that arrive by export are not a layer: the per-layer counts never see
// them. The stamp records the directory the export wrote to; compare it with
// the catalog the framework ships now. Without this the repository's own
// install sat at 265 exported skills against 332 in the catalog and doctor
// reported OK.
function checkSkillsExport(stamp, stampDir) {
  if (!stamp.skillsTarget) {
    console.log('skills export: not recorded by this install — reinstall to have it checked');
    return [];
  }
  // A project install records the export relative to the stamp; a global one
  // records an absolute path, which resolve() keeps as is.
  const skillsTarget = path.resolve(stampDir, stamp.skillsTarget);
  const tier =
    stamp.installationScope === 'global' ? stamp.globalSkillTier : stamp.projectSkillTier;
  if (!stamp.skillsMarked) {
    // An export without the marker cannot be told from the user's own skills
    // in the same root; comparing by name would report theirs as "stale".
    console.log(
      `skills export: ${skillsTarget} — this exporter writes no marker, the catalog is not compared (reinstall to refresh)`,
    );
    return [];
  }
  const catalog = skillsCatalog.listCanonicalSkills(path.join(SCRIPTS, '..'));
  const exported = skillsCatalog.listExportedSkills(skillsTarget);
  const { missing, stale } = skillsCatalog.compareSkills(catalog, tier || 'all', exported);
  console.log(
    `skills export: ${exported.length} unit(s) in ${skillsTarget} (tier: ${tier || 'all'}) — ` +
      `${missing.length} missing, ${stale.length} stale`,
  );

  // The same adapter can carry a user-scope export next to this project one.
  // A user-scope skill shadows a workspace skill of the same name, so a copy
  // that is behind makes the older text win. Reported, never a blocker: the
  // two installs are valid on their own.
  if (stamp.installationScope === 'project') {
    const globalRoot = resolveSkillsDir(stamp.adapter, { global: true });
    if (path.resolve(globalRoot) !== path.resolve(skillsTarget)) {
      const globalNames = new Set(skillsCatalog.listExportedSkills(globalRoot).map((s) => s.name));
      const both = exported.filter((s) => globalNames.has(s.name));
      if (both.length > 0)
        console.log(
          `skills also installed globally: ${both.length} skill(s) exist in both ${skillsTarget} and ${globalRoot} — the global copy shadows the project one`,
        );
    }
  }

  const problems = [];
  const preview = (items) =>
    items.length ? ' (' + items.slice(0, 5).join(', ') + (items.length > 5 ? ', …' : '') + ')' : '';
  if (missing.length > 0)
    problems.push(
      `skills export: ${missing.length} skill(s) of the catalog are not exported${preview(missing)} — reinstall`,
    );
  if (stale.length > 0)
    problems.push(
      `skills export: ${stale.length} exported skill(s) are no longer in the framework${preview(stale)} — reinstall prunes them`,
    );
  return problems;
}

function main() {
  const base = path.resolve(process.argv[2] || process.cwd());
  const stampDir = findStampDir(base);
  if (!stampDir) {
    console.log(`no agent-version.json found under ${base}`);
    console.log(
      'install first: npm run install:agent -- <cline|cursor|codex|claude|gemini|copilot|zcode>',
    );
    process.exit(1);
  }

  const stamp = JSON.parse(fs.readFileSync(path.join(stampDir, 'agent-version.json'), 'utf8'));
  console.log(
    `stamp: framework ${stamp.framework} (adapter: ${stamp.adapter}, installed ${stamp.installedAt})`,
  );

  // A stale install is not "broken", but the user should know it's behind the
  // current framework version — otherwise doctor says OK on an outdated copy.
  let staleNote = null;
  const pkgPath = path.join(__dirname, '..', 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    if (pkg.version && stamp.framework && stamp.framework !== pkg.version) {
      staleNote = `installed framework ${stamp.framework}, repo is ${pkg.version} — reinstall to update (npm run install:agent -- ${stamp.adapter})`;
    }
  }

  const problems = [];
  for (const [rel, expected] of Object.entries(stamp.layers || {})) {
    const dir = path.join(stampDir, rel);
    if (!fs.existsSync(dir)) {
      problems.push(`${rel}/: MISSING (expected ${expected} files)`);
      continue;
    }
    const actual = countFiles(dir);
    if (actual !== expected) {
      problems.push(`${rel}/: ${actual} files on disk, ${expected} stamped`);
    }
  }

  for (const line of checkLocalEdits(stampDir)) console.log(line);

  // resolveSkillsDir throws for an adapter the registry does not know; a stamp
  // naming one is itself drift, reported through the problems list.
  try {
    problems.push(...checkSkillsExport(stamp, stampDir));
  } catch (err) {
    problems.push(`skills export: ${err.message}`);
  }

  // The host-native bootstrap lives inside the adapter layout but is excluded
  // from layer counts (host integration file, not canonical content). It is
  // generated once and never overwritten, so a host installed with an older
  // framework keeps an older version stamp — report that drift explicitly.
  const spec = require('./adapter-runtime').SPECS[stamp.adapter];
  const bootstrapFile = spec
    ? path.join(stampDir, stamp.adapter === 'cline' ? 'rules' : spec.dir || '', spec.file)
    : null;
  if (bootstrapFile && fs.existsSync(bootstrapFile)) {
    const m = fs.readFileSync(bootstrapFile, 'utf8').match(/FAIF framework version:\s*([^\s]+)/);
    const bootstrapVersion = m ? m[1] : 'unknown';
    console.log(
      'runtime bootstrap: ' +
        bootstrapVersion +
        (bootstrapVersion === stamp.framework
          ? ''
          : ` — STALE (installed framework ${stamp.framework}; regenerate: FAIF_RUNTIME_FORCE=1 npm run install:agent -- ${stamp.adapter})`),
    );
  } else if (stamp.adapter === 'cline' && stamp.runtimeBootstrap === true) {
    problems.push('rules/00-faif-runtime.md: runtime bootstrap missing');
  }

  // Copilot is installed through the Copilot Installation Contract, not through
  // FAIF layer directories, so the layer count above is intentionally empty. Verify
  // the exact artifacts the installer wrote, using the same inspect() the readiness
  // provider uses — doctor and readiness must never disagree about what is installed.
  if (stamp.adapter === 'copilot') {
    const copilotInstall = require('./agent-install-copilot');
    const level = stamp.installationScope === 'global' ? 'global' : 'project';
    // The project-level artifacts are relative to the project root, which is the
    // parent of the .github/ directory doctor was pointed at.
    const projectBase =
      level === 'project' ? path.resolve(path.dirname(stampDir)) : path.dirname(stampDir);
    const report = copilotInstall.inspect(level, { base: projectBase, env: process.env });
    console.log(
      `copilot configuration: ${report.status} — ${report.statusMeaning} ` +
        `(${report.counts.managed}/${report.counts.total} FAIF-managed, ${report.counts.foreign} foreign, ${report.counts.missing} missing; root ${report.root})`,
    );
    if (report.status === 'NOT_INSTALLED') {
      problems.push(
        'copilot configuration: no FAIF Copilot configuration found (reinstall: npm run install:agent -- copilot)',
      );
    } else if (report.status === 'PARTIAL') {
      problems.push(
        'copilot configuration: incomplete — missing ' +
          report.artifacts
            .filter((entry) => !entry.exists)
            .map((entry) => entry.relativePath)
            .join(', '),
      );
    } else if (report.status === 'FOREIGN_CONTENT') {
      problems.push(
        'copilot configuration: present but not FAIF-managed — ' +
          report.artifacts
            .filter((entry) => entry.exists && !entry.managed)
            .map((entry) => entry.relativePath)
            .join(', '),
      );
    }
    if (report.status === 'INSTALLED' && !report.autoLoadedConfirmed) {
      problems.push(
        'copilot configuration: installed, but the auto-loaded instruction files are empty or incomplete — Copilot discovery is not confirmed',
      );
    }
    const copilotStamp = copilotInstall.readStamp(level, {
      base: projectBase,
      env: process.env,
    });
    console.log(
      'copilot stamp: ' +
        (copilotStamp
          ? `OK (${copilotStamp.status}, autoLoadedConfirmed=${copilotStamp.autoLoadedConfirmed})`
          : 'MISSING (reinstall to regenerate)'),
    );
  }

  // refscheck: only when the skills layer itself was copied into the checked
  // directory (`skills/` is one of its stamped layers). An export — Cline's
  // global ~/.cline/skills — is checked against the catalog above instead.
  const skillsLayerCopied = Object.entries(stamp.layers || {}).some(
    ([rel, n]) => /(^|\/)skills$/.test(rel) && n > 0,
  );
  if (stamp.adapter === 'cline' && skillsLayerCopied) {
    const r = spawnSync(process.execPath, [path.join(SCRIPTS, 'refscheck.js'), stampDir, 'cline'], {
      encoding: 'utf8',
    });
    if (r.status !== 0)
      problems.push(
        ...r.stdout
          .split('\n')
          .filter((l) => l.startsWith(' - '))
          .map((l) => `unresolved ref ${l.trim()}`),
      );
  }

  // Unified FAIF runtime diagnostics are project-scoped: only inspect runtime
  // evidence owned by the project containing this installation (the checked
  // directory or its parent, e.g. <project>/.cline). A temporary or external
  // installation must never be coupled to the source checkout's local .faif
  // state — that coupling made doctor non-hermetic for outside installs.
  const candidateProjectRoots = [path.resolve(base), path.resolve(path.dirname(stampDir))];
  const projectRoot = candidateProjectRoots.find((candidate) =>
    fs.existsSync(path.join(candidate, '.faif', 'runtime-state.json')),
  );
  if (projectRoot) {
    const diagnostics = require('./diagnostics');
    const diag = diagnostics.diagnose(projectRoot);
    console.log(
      `diagnostics: ${diag.status} (${diag.summary.total} findings; ${diag.summary.blocked} blocked, ${diag.summary.error} errors, ${diag.summary.warn} warnings)`,
    );
    if (diag.status === 'BLOCKED' || diag.status === 'ERROR')
      problems.push(`unified diagnostics: ${diag.status}`);
  }

  // Layout diagnostics: a repository checkout and an installed host resolve the
  // framework layers and the runtime content from different roots.
  const layout = require('./agent-paths').resolveLayout();
  console.log(
    'layout: ' +
      layout.layout +
      ' — layers ' +
      (layout.layerRoot || 'NOT FOUND') +
      ' | runtime ' +
      layout.runtimeRoot +
      (layout.diagnostic ? ' (' + layout.diagnostic + ')' : ''),
  );

  // A9: feedback capability — informational only. A missing store or an
  // unconfigured framework target never blocks an install: hosts keep records
  // locally until a target exists, and reinstall provisions the store.
  const feedbackRoot = candidateProjectRoots
    .map((c) => path.join(c, '.faif', 'feedback'))
    .find((r) => fs.existsSync(r));
  const feedbackScriptsDir = path.join(stampDir, 'runtime', 'scripts');
  console.log(
    'feedback storage: ' +
      (feedbackRoot
        ? 'OK (' + feedbackRoot + ')'
        : 'MISSING (reinstall to provision .faif/feedback)'),
  );
  const reportGapScript = path.join(feedbackScriptsDir, 'report-gap.js');
  const hostPkg = candidateProjectRoots
    .map((c) => path.join(c, 'package.json'))
    .find((p) => fs.existsSync(p));
  let npmNote = 'npm script absent';
  if (hostPkg) {
    try {
      const parsed = JSON.parse(fs.readFileSync(hostPkg, 'utf8'));
      npmNote =
        parsed.scripts && parsed.scripts['report-gap'] ? 'npm script OK' : 'npm script absent';
    } catch (_err) {
      npmNote = 'npm script unreadable';
    }
  }
  console.log(
    'report-gap: ' +
      (fs.existsSync(reportGapScript)
        ? 'OK (runtime/scripts/report-gap.js, ' + npmNote + ')'
        : 'MISSING (runtime scripts predate feedback loop; reinstall)'),
  );
  const exportScript = path.join(feedbackScriptsDir, 'feedback-command.js');
  console.log(
    'export capability: ' +
      (fs.existsSync(exportScript)
        ? 'OK (runtime/scripts/feedback-command.js)'
        : 'WARN unavailable (reinstall)'),
  );
  // Canonical FAIF source: one resolver, one answer — env overrides, then the
  // relative locator file, then legacy feedback.json, then discovery. The
  // locator lives at the project root, which may be the adapter dir's parent
  // (doctor is often pointed straight at <project>/.cline). Nothing resolvable
  // is a valid state (framework-level commands stay DEFERRED).
  const framework =
    candidateProjectRoots
      .map((c) => require('./agent-paths').resolveFrameworkRoot(c))
      .find(Boolean) || null;
  console.log(
    'framework source: ' +
      (framework
        ? 'OK (' + framework.root + ') via ' + framework.via
        : 'NOT CONFIGURED (valid; set FAIF_ROOT or reinstall)'),
  );
  // The review queue. Informational by design: a backlog is a process problem,
  // not a broken install, so it never changes the exit code. It is printed
  // because 12 records once sat open here, 8 of them already fixed, and nothing
  // in the system said so.
  if (framework) {
    try {
      const fb = require('./feedback-store');
      // The queue and the archive answer different questions. The queue is work
      // waiting for a decision; the archive is the memory that keeps a fixed
      // finding from being reported again. Staleness is a property of the queue
      // only — a repository whose records are all closed is healthy, however old.
      const listed = fb.listInbox(fb.inboxOf(framework.root));
      const archived = fb.listInbox(fb.archiveOf(framework.root));
      const open = listed.entries.filter((e) => e.status === 'open');
      const memory =
        archived.entries.length > 0 ? ', ' + archived.entries.length + ' archived' : '';
      if (open.length === 0) {
        console.log(
          'feedback queue: OK (' + listed.entries.length + ' record(s), none open' + memory + ')',
        );
      } else {
        const oldest = open.reduce((a, b) => (!a || b.createdAt < a.createdAt ? b : a), null);
        const days = oldest
          ? Math.floor((Date.now() - new Date(oldest.createdAt).getTime()) / 86400000)
          : 0;
        const state = days >= 30 ? 'STALE' : 'open';
        console.log(
          'feedback queue: ' +
            state +
            ' (' +
            open.length +
            ' open of ' +
            listed.entries.length +
            ', oldest ' +
            days +
            'd ' +
            (oldest ? oldest.id : '') +
            memory +
            ')' +
            ' — review: node scripts/feedback-command.js triage --inbox',
        );
      }
    } catch (_err) {
      // A missing or unreadable store is not a reason to fail the install check.
    }
  }

  if (problems.length === 0) {
    console.log('OK: install matches its stamp, all trigger includes resolve.');
    if (staleNote) console.log(`NOTE: ${staleNote}`);
    process.exit(0);
  }
  console.log(`DRIFT DETECTED (${problems.length}):`);
  problems.forEach((p) => console.log(' - ' + p));
  if (staleNote) console.log(`NOTE: ${staleNote}`);
  console.log('reinstall: npm run install:agent -- ' + stamp.adapter);
  process.exit(1);
}

main();
