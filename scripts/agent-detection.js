#!/usr/bin/env node
// Agent Detection Contract v1 — the provider-neutral boundary that answers one
// question only: does this agent exist on this host and is it technically usable?
//
// Detection is not readiness, selection, installation or execution. A detector
// never selects an agent, never changes the active selection, never falls back,
// never installs anything, never writes configuration and never invokes the
// agent; it reads the host environment (PATH, host-owned variables) and returns
// a normalized result.
//
// Namespaces (do not merge them):
//   scripts/agent-contract.js           — what an agent is
//   scripts/agent-adapter-contract.js   — how an agent is executed
//   scripts/agent-detection.js          — whether an agent is technically available (this module)
//   scripts/agent-readiness-contract.js — whether the selected agent can be used right now
//
// Security model:
//   - executable lookup is shell-free: PATH entries are resolved with fs only, so
//     no shell is spawned and `shell: true` is never used;
//   - a detector does not run the agent by default; `deps.versionProbe` is the only
//     optional, host-injected way to obtain a version string;
//   - a detector never reads or stores credentials and never echoes the environment;
//   - detection only reads the filesystem: exists/stat/access.
const fs = require('fs');
const path = require('path');

const DETECTION_CONTRACT_VERSION = 1;
const SUPPORTED_DETECTION_CONTRACT_VERSIONS = Object.freeze([DETECTION_CONTRACT_VERSION]);
const DETECTION_STATUSES = Object.freeze(['AVAILABLE', 'NOT_INSTALLED', 'NOT_AVAILABLE', 'ERROR']);
const DETECTION_SOURCES = Object.freeze(['executable', 'loader', 'configuration', 'none']);
const EXECUTABLE_DETECTOR_PREFIX = 'executable:';
const WINDOWS_EXTENSIONS = Object.freeze(['.com', '.exe', '.bat', '.cmd']);

function detectionError(code, message) {
    const error = new Error(`${code}: ${message}`);
    error.code = code;
    return error;
}

function supportedDetectionContractVersion(version) {
    return SUPPORTED_DETECTION_CONTRACT_VERSIONS.includes(version);
}

function isNonEmptyString(value) {
    return typeof value === 'string' && value.length > 0;
}

function stringList(value) {
    return [...new Set((Array.isArray(value) ? value : []).filter(isNonEmptyString))];
}

function hostEnvironment(deps = {}) {
    return deps.env || process.env;
}

function hostPlatform(deps = {}) {
    return deps.platform || process.platform;
}

// ------------------------------------------------------------ executable lookup

// PATH resolution without a shell: no `where` / `command -v`, no spawn, no shell.
function pathEntries(deps = {}) {
    const environment = hostEnvironment(deps);
    const raw =
        deps.pathValue !== undefined ? deps.pathValue : environment.PATH || environment.Path || '';
    const separator = hostPlatform(deps) === 'win32' ? ';' : ':';
    return String(raw)
        .split(separator)
        .map((entry) => entry.trim().replace(/^"(.*)"$/, '$1'))
        .filter(Boolean);
}

function executableSuffixes(deps = {}) {
    if (hostPlatform(deps) !== 'win32') return [''];
    const pathext = hostEnvironment(deps).PATHEXT;
    const extensions = pathext
        ? String(pathext)
              .split(';')
              .map((entry) => entry.trim().toLowerCase())
              .filter(Boolean)
        : [...WINDOWS_EXTENSIONS];
    // A real executable extension must win over the bare name on Windows: npm
    // installs `<name>`, `<name>.cmd` and `<name>.ps1` side by side, and the
    // extensionless sibling is a POSIX `sh` script that CreateProcess cannot
    // execute. Resolving it produced a real agent CLI that then failed to spawn
    // with ENOENT (Cline 3.0.65 and Copilot CLI were both installed and working).
    return [...extensions, ''];
}

// Every filesystem location a candidate name can resolve to, in deterministic order.
function candidateFiles(name, deps = {}) {
    const suffixes = executableSuffixes(deps);
    const withSuffix = (suffix) =>
        suffix && !name.toLowerCase().endsWith(suffix) ? `${name}${suffix}` : name;
    if (path.isAbsolute(name) || /[\\/]/.test(name)) {
        return [...new Set(suffixes.map(withSuffix))];
    }
    const candidates = [];
    for (const entry of pathEntries(deps))
        for (const suffix of suffixes) candidates.push(path.join(entry, withSuffix(suffix)));
    return [...new Set(candidates)];
}

function isFile(file, deps = {}) {
    const fsApi = deps.fsApi || fs;
    try {
        return fsApi.statSync(file).isFile();
    } catch (error) {
        return false;
    }
}

function isExecutableFile(file, deps = {}) {
    if (!isFile(file, deps)) return false;
    if (hostPlatform(deps) === 'win32') return true;
    const fsApi = deps.fsApi || fs;
    try {
        fsApi.accessSync(file, fs.constants.X_OK);
        return true;
    } catch (error) {
        return false;
    }
}

// Returns the resolved executable path or null. `deps.executableProbe(name)` is an
// explicit, host-owned injection point used by fixtures and legacy callers; when it
// is supplied, the filesystem lookup is skipped entirely.
function findExecutable(name, deps = {}) {
    if (!isNonEmptyString(name))
        throw detectionError('EXECUTABLE_NAME_INVALID', 'executable name is required');
    if (typeof deps.executableProbe === 'function') {
        const probed = deps.executableProbe(name);
        if (!probed) return null;
        return typeof probed === 'string' ? probed : name;
    }
    for (const candidate of candidateFiles(name, deps))
        if (isExecutableFile(candidate, deps)) return candidate;
    return null;
}
// ------------------------------------------------------------ detector factory

// Provider-neutral detector factory. Everything provider-specific (executable
// names, environment variables) is supplied by the caller; the contract owns the
// shape, the shell-free lookup and the normalized result.
function createExecutableDetector(options = {}) {
    const detectorId = options.detectorId;
    const candidates = stringList(options.candidates);
    if (!isNonEmptyString(detectorId))
        throw detectionError('DETECTOR_DEFINITION_INVALID', 'detectorId is required');
    if (!candidates.length)
        throw detectionError(
            'DETECTOR_DEFINITION_INVALID',
            `detector ${detectorId} requires at least one executable candidate`,
        );
    const loaderEnv = isNonEmptyString(options.loaderEnv) ? options.loaderEnv : null;
    return {
        contractVersion: DETECTION_CONTRACT_VERSION,
        detectorId,
        agentId: isNonEmptyString(options.agentId) ? options.agentId : null,
        kind: 'executable',
        description: options.description || '',
        candidates,
        loaderEnv,
        detect(context = {}) {
            const deps = context.deps || {};
            const hints = context.hints && typeof context.hints === 'object' ? context.hints : {};
            const environment = hostEnvironment(deps);
            const attempted = stringList([
                ...stringList(hints.executableCandidates),
                ...candidates,
            ]);
            const resolvedLoaderEnv = isNonEmptyString(hints.loaderEnv)
                ? hints.loaderEnv
                : loaderEnv;
            const commandConfigured = context.commandConfigured === true;
            const details = {
                candidates: attempted,
                probed: [],
                resolvedBy: null,
                commandConfigured,
                loader: null,
            };
            let executable = null;
            for (const candidate of attempted) {
                details.probed.push(candidate);
                const found = findExecutable(candidate, deps);
                if (found) {
                    executable = found;
                    details.resolvedBy = `executable:${candidate}`;
                    break;
                }
            }
            let loadedLoader = null;
            if (resolvedLoaderEnv) {
                const loaderValue = environment[resolvedLoaderEnv];
                const configured = isNonEmptyString(loaderValue);
                const present = configured && isFile(loaderValue, deps);
                details.loader = { environmentVariable: resolvedLoaderEnv, configured, present };
                if (configured && !present) {
                    // A configured loader that no longer exists is a partial installation,
                    // not an absent agent: the host configured this agent and the entry point
                    // is gone. It stays distinguishable from "never installed".
                    details.reason = 'LOADER_PATH_MISSING';
                    return {
                        installed: false,
                        available: false,
                        partial: true,
                        source: 'none',
                        details,
                    };
                }
                if (present) loadedLoader = loaderValue;
            }
            const installed = Boolean(executable) || Boolean(loadedLoader);
            const version =
                installed && typeof deps.versionProbe === 'function'
                    ? deps.versionProbe(executable || loadedLoader) || null
                    : null;
            return {
                installed,
                available: installed || commandConfigured,
                executable: executable || loadedLoader,
                version,
                source: executable
                    ? 'executable'
                    : loadedLoader
                      ? 'loader'
                      : commandConfigured
                        ? 'configuration'
                        : 'none',
                details: {
                    ...details,
                    resolvedBy:
                        details.resolvedBy || (loadedLoader ? `loader:${resolvedLoaderEnv}` : null),
                },
            };
        },
    };
}
// --------------------------------------------------------- validation & result

function validateDetector(detector) {
    const problems = [];
    if (!detector || typeof detector !== 'object') {
        return {
            contractVersion: DETECTION_CONTRACT_VERSION,
            status: 'FAIL',
            problems: ['DETECTOR_REQUIRED'],
        };
    }
    if (!supportedDetectionContractVersion(detector.contractVersion))
        problems.push('UNSUPPORTED_DETECTION_CONTRACT_VERSION');
    if (!isNonEmptyString(detector.detectorId)) problems.push('DETECTOR_ID_REQUIRED');
    if (
        detector.agentId !== null &&
        detector.agentId !== undefined &&
        !isNonEmptyString(detector.agentId)
    )
        problems.push('DETECTOR_AGENT_ID_INVALID');
    if (typeof detector.detect !== 'function') problems.push('DETECTOR_DETECT_REQUIRED');
    if (detector.kind === 'executable' && !stringList(detector.candidates).length)
        problems.push('DETECTOR_CANDIDATES_REQUIRED');
    return {
        contractVersion: DETECTION_CONTRACT_VERSION,
        status: problems.length ? 'FAIL' : 'PASS',
        problems,
    };
}

// Status derivation is deterministic and lives in the contract, not in a detector.
// A detector reports facts (installed / available / partial / error); it may declare
// a status explicitly when the derived status cannot express the host state.
// `disabled` comes from the descriptor (`descriptor.detection.disabled`).
function deriveDetectionStatus(facts = {}) {
    if (facts.error) return 'ERROR';
    if (DETECTION_STATUSES.includes(facts.declaredStatus)) return facts.declaredStatus;
    if (facts.disabled === true) return 'NOT_AVAILABLE';
    if (facts.available === true) return 'AVAILABLE';
    if (facts.installed === true || facts.partial === true) return 'NOT_AVAILABLE';
    return 'NOT_INSTALLED';
}

// Single entry point every detector result passes through. It stamps the contract
// identity, derives the status and the availability source and builds the
// normalized `problems` list. It never echoes the environment or any credential.
function normalizeDetectionResult(raw = {}, context = {}) {
    const error = raw.error
        ? {
              code: isNonEmptyString(raw.error.code) ? raw.error.code : 'DETECTOR_FAILURE',
              message: String(raw.error.message || raw.error),
          }
        : null;
    const commandConfigured = context.commandConfigured === true || raw.commandConfigured === true;
    const installed = raw.installed === true || isNonEmptyString(raw.executable);
    // A detector that reports `installed` without an explicit `available` flag
    // means the entry point exists and is usable; an explicit boolean always wins
    // (a detector may mark an installed-but-unusable host state as unavailable).
    const available =
        typeof raw.available === 'boolean' ? raw.available : installed || commandConfigured;
    const status = deriveDetectionStatus({
        error,
        declaredStatus: DETECTION_STATUSES.includes(raw.status) ? raw.status : null,
        disabled: raw.disabled === true || context.disabled === true,
        available,
        installed,
        partial: raw.partial === true,
    });
    const source = DETECTION_SOURCES.includes(raw.source)
        ? raw.source
        : installed
          ? 'executable'
          : status === 'AVAILABLE'
            ? 'configuration'
            : 'none';
    return {
        contractVersion: DETECTION_CONTRACT_VERSION,
        agentId: isNonEmptyString(context.agentId)
            ? context.agentId
            : isNonEmptyString(raw.agentId)
              ? raw.agentId
              : null,
        detectorId: isNonEmptyString(context.detectorId)
            ? context.detectorId
            : isNonEmptyString(raw.detectorId)
              ? raw.detectorId
              : null,
        status,
        installed,
        available: status === 'AVAILABLE',
        executable: isNonEmptyString(raw.executable) ? raw.executable : null,
        version: isNonEmptyString(raw.version) ? raw.version : null,
        source,
        commandConfigured,
        checkedAt: isNonEmptyString(context.checkedAt) ? context.checkedAt : null,
        details: raw.details && typeof raw.details === 'object' ? raw.details : {},
        problems: error ? [error] : [],
    };
}
// ------------------------------------------------------------ detector registry

function createDetectorRegistry(detectors = []) {
    const entries = new Map();
    const registry = {
        detectionContractVersion: DETECTION_CONTRACT_VERSION,
        register(detector) {
            const validation = validateDetector(detector);
            if (validation.status !== 'PASS') {
                throw detectionError(
                    'DETECTOR_INVALID',
                    `detector ${detector && detector.detectorId ? detector.detectorId : '<unknown>'} failed validation: ${validation.problems.join(', ')}`,
                );
            }
            if (entries.has(detector.detectorId))
                throw detectionError(
                    'DETECTOR_DUPLICATE',
                    `detector is already registered: ${detector.detectorId}`,
                );
            entries.set(detector.detectorId, detector);
            return detector;
        },
        get(detectorId) {
            return entries.get(detectorId) || null;
        },
        has(detectorId) {
            return entries.has(detectorId);
        },
        ids() {
            return [...entries.keys()];
        },
        list() {
            return [...entries.values()].map((detector) => ({
                detectorId: detector.detectorId,
                agentId: detector.agentId,
                kind: detector.kind || 'custom',
                description: detector.description || '',
                candidates: stringList(detector.candidates),
                loaderEnv: detector.loaderEnv || null,
            }));
        },
        resolve(detectorId) {
            if (!isNonEmptyString(detectorId))
                throw detectionError('DETECTOR_ID_MISSING', 'detectorId is required');
            const registered = entries.get(detectorId);
            if (registered) return registered;
            // Provider-neutral convention used by agent-contract.js descriptors:
            // `executable:<name>` resolves to the generic shell-free executable detector.
            if (detectorId.startsWith(EXECUTABLE_DETECTOR_PREFIX)) {
                const name = detectorId.slice(EXECUTABLE_DETECTOR_PREFIX.length).trim();
                if (name) {
                    return createExecutableDetector({
                        detectorId,
                        candidates: [name],
                        description: `Generic shell-free executable detection for ${name}`,
                    });
                }
            }
            throw detectionError('DETECTOR_UNKNOWN', `unknown detector: ${detectorId}`);
        },
        // descriptor.detection.detectorId → detector implementation
        forDescriptor(descriptor) {
            const detectorId =
                descriptor && descriptor.detection ? descriptor.detection.detectorId : null;
            if (!isNonEmptyString(detectorId))
                throw detectionError(
                    'DETECTION_DETECTOR_ID_REQUIRED',
                    'descriptor.detection.detectorId is required',
                );
            return registry.resolve(detectorId);
        },
    };
    for (const detector of detectors) registry.register(detector);
    return registry;
}
// ------------------------------------------------------------- sanctioned entry

// The only supported way to run detection. It resolves the detector through the
// registry, validates it, hands it the host environment and returns the normalized
// result. It performs no selection, no fallback, no installation, no configuration
// change, no execution and no state write.
function detectDescriptor(descriptor, options = {}) {
    const detectorId = descriptor && descriptor.detection ? descriptor.detection.detectorId : null;
    if (!isNonEmptyString(detectorId))
        throw detectionError(
            'DETECTION_DETECTOR_ID_REQUIRED',
            'descriptor.detection.detectorId is required',
        );
    const registry = options.registry || require('./agent-detector-registry').createRegistry();
    const detector = registry.forDescriptor(descriptor);
    const validation = validateDetector(detector);
    if (validation.status !== 'PASS')
        throw detectionError(
            'DETECTOR_INVALID',
            `detector ${detectorId} failed validation: ${validation.problems.join(', ')}`,
        );
    const deps = options.deps || {};
    const now = typeof deps.now === 'function' ? deps.now : Date.now;
    const hints =
        options.hints ||
        (typeof registry.hintsFor === 'function' ? registry.hintsFor(descriptor) : {}) ||
        {};
    const context = {
        agentId: descriptor.identity ? descriptor.identity.id : null,
        detectorId,
        descriptor,
        project: isNonEmptyString(options.project) ? options.project : null,
        commandConfigured: options.commandConfigured === true,
        command: isNonEmptyString(options.command) ? options.command : null,
        hints,
        deps,
    };
    let raw;
    try {
        raw = detector.detect(context) || {};
    } catch (error) {
        raw = {
            installed: false,
            available: false,
            error: { code: error.code || 'DETECTOR_FAILURE', message: error.message },
        };
    }
    return normalizeDetectionResult(raw, {
        agentId: context.agentId,
        detectorId,
        commandConfigured: context.commandConfigured,
        disabled: Boolean(descriptor.detection && descriptor.detection.disabled === true),
        checkedAt: new Date(now()).toISOString(),
    });
}

module.exports = {
    DETECTION_CONTRACT_VERSION,
    SUPPORTED_DETECTION_CONTRACT_VERSIONS,
    DETECTION_STATUSES,
    DETECTION_SOURCES,
    EXECUTABLE_DETECTOR_PREFIX,
    detectionError,
    supportedDetectionContractVersion,
    pathEntries,
    executableSuffixes,
    candidateFiles,
    isFile,
    isExecutableFile,
    findExecutable,
    createExecutableDetector,
    validateDetector,
    deriveDetectionStatus,
    normalizeDetectionResult,
    createDetectorRegistry,
    detectDescriptor,
};

if (require.main === module) {
    const agentContract = require('./agent-contract');
    const agentRegistry = require('./agent-registry');
    const projectArg = process.argv.find((argument) => argument.startsWith('--project='));
    const agentArg = process.argv.find((argument) => argument.startsWith('--agent='));
    const project = projectArg
        ? path.resolve(projectArg.slice('--project='.length))
        : process.cwd();
    const requested = agentArg ? agentArg.slice('--agent='.length) : null;
    const registry = agentRegistry.build(project, []);
    const agents = agentContract
        .projectRegistry(registry)
        .agents.filter((descriptor) => !requested || descriptor.identity.id === requested);
    const results = agents.map((descriptor) => {
        const agent = registry.agents.find((entry) => entry.id === descriptor.identity.id) || null;
        return detectDescriptor(descriptor, {
            project,
            commandConfigured: Boolean(agent && agent.commandConfigured),
            command: agent ? agent.command : null,
        });
    });
    console.log(
        JSON.stringify(
            { detectionContractVersion: DETECTION_CONTRACT_VERSION, project, agents: results },
            null,
            2,
        ),
    );
    process.exitCode = results.some((result) => result.status === 'AVAILABLE') ? 0 : 2;
}
