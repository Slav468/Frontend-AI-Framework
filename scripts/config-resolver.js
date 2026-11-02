#!/usr/bin/env node
// Config Resolver v1 — the provider-neutral Configuration Layer.
//
// FAIF composes an agent's effective configuration from five ordered layers:
//
//   framework        (this repo)        config/agents/global.config.json
//   agent-defaults    (this repo)        config/agents/<agentId>.config.json
//   project           (consumer project) <project>/.faif/config/project.config.json
//   project-agent     (consumer project) <project>/.faif/config/agents/<agentId>.config.json
//   task              (runtime call)     task.config (in-memory, no file)
//
// Precedence is fixed and never depends on filesystem traversal order:
//   framework < agent-defaults < project < project-agent < task
//
// A missing layer is not an error — it is an empty layer. An unreadable or
// malformed layer IS an error, and it is reported, never silently guessed at
// or treated as "configured". This module only reads files; it never writes
// project state and it never knows about a specific agent's native format —
// that translation is the job of a Config Adapter (scripts/config-adapter-*.js).
//
// Merge semantics (documented because "merge" is otherwise ambiguous):
//   - arrays are concatenated in layer order, then de-duplicated by `id` (for
//     objects that declare one) or by deep value equality; on a duplicate the
//     LATER layer's value wins but the EARLIER position is kept, so merge
//     order never depends on which layer happened to load first;
//   - plain objects are deep-merged key by key, later layer wins on scalars;
//   - a scalar (string/number/boolean/null) is replaced outright by the later
//     layer;
//   - this rule applies uniformly to every top-level key, including keys this
//     module has never heard of, so the Configuration Layer is not limited to
//     a fixed field list (rules/skills/workflows/policies/commands/
//     verification/agentSettings/runtimeSettings are the documented ones, but
//     a project may add others and they still merge deterministically).
const fs = require('fs');
const path = require('path');

const CONFIG_LAYER_VERSION = 1;
const LAYER_NAMES = Object.freeze([
    'framework',
    'agent-defaults',
    'project',
    'project-agent',
    'task',
]);

function configError(code, message) {
    const error = new Error(`${code}: ${message}`);
    error.code = code;
    return error;
}

function isPlainObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

// -------------------------------------------------------------- layer loading

// Reads one JSON layer from disk. Never throws: a missing file is a present:false
// layer, a malformed file is a present:true, valid:false layer with a recorded
// error — the resolver keeps going with an empty object for that layer rather
// than aborting the whole resolution, but the error is never dropped.
function readFileLayer(layer, filePath) {
    if (!filePath || !fs.existsSync(filePath)) {
        return {
            layer,
            path: filePath || null,
            present: false,
            valid: true,
            value: {},
            errors: [],
        };
    }
    let raw;
    try {
        raw = fs.readFileSync(filePath, 'utf8');
    } catch (error) {
        return {
            layer,
            path: filePath,
            present: true,
            valid: false,
            value: {},
            errors: [{ layer, path: filePath, code: 'LAYER_UNREADABLE', message: error.message }],
        };
    }
    let parsed;
    try {
        parsed = JSON.parse(raw);
    } catch (error) {
        return {
            layer,
            path: filePath,
            present: true,
            valid: false,
            value: {},
            errors: [{ layer, path: filePath, code: 'LAYER_INVALID_JSON', message: error.message }],
        };
    }
    if (!isPlainObject(parsed)) {
        return {
            layer,
            path: filePath,
            present: true,
            valid: false,
            value: {},
            errors: [
                {
                    layer,
                    path: filePath,
                    code: 'LAYER_MUST_BE_OBJECT',
                    message: 'a configuration layer must be a JSON object',
                },
            ],
        };
    }
    return { layer, path: filePath, present: true, valid: true, value: parsed, errors: [] };
}

// Task/runtime layer is in-memory only: there is no file, so "present" means
// "the caller passed a non-empty config object for this task", not "a file
// exists". This is the one layer the resolver does not read from disk.
function readTaskLayer(task) {
    const value = task && isPlainObject(task.config) ? task.config : {};
    return {
        layer: 'task',
        path: null,
        present: Object.keys(value).length > 0,
        valid: true,
        value,
        errors: [],
    };
}

// -------------------------------------------------------------- canonical paths

function frameworkGlobalConfigPath(frameworkRoot) {
    return path.join(frameworkRoot, 'config', 'agents', 'global.config.json');
}
function agentDefaultsConfigPath(frameworkRoot, agentId) {
    return path.join(frameworkRoot, 'config', 'agents', `${agentId}.config.json`);
}
function projectConfigPath(project) {
    return path.join(project, '.faif', 'config', 'project.config.json');
}
function projectAgentConfigPath(project, agentId) {
    return path.join(project, '.faif', 'config', 'agents', `${agentId}.config.json`);
}

// -------------------------------------------------------------- merge engine

function dedupeKey(item) {
    if (isPlainObject(item) && typeof item.id === 'string' && item.id) return `id:${item.id}`;
    return `value:${JSON.stringify(item)}`;
}

// Concatenate arrays across layers, keep first-seen position, let the later
// layer's value win on a duplicate key. Deterministic regardless of which
// layer happened to load first, because layer order here is always the fixed
// LAYER_NAMES order, never directory-listing order.
function mergeArrays(base, addition) {
    const order = [];
    const byKey = new Map();
    for (const item of base) {
        const key = dedupeKey(item);
        if (!byKey.has(key)) order.push(key);
        byKey.set(key, item);
    }
    for (const item of addition) {
        const key = dedupeKey(item);
        if (!byKey.has(key)) order.push(key);
        byKey.set(key, item);
    }
    return order.map((key) => byKey.get(key));
}

function mergeValue(base, addition, keyPath, provenance, layerName) {
    if (Array.isArray(base) && Array.isArray(addition)) {
        provenance.add(keyPath, layerName);
        return mergeArrays(base, addition);
    }
    if (isPlainObject(base) && isPlainObject(addition)) {
        return mergeObjects(base, addition, keyPath, provenance, layerName);
    }
    // scalar, mixed-type, or one side undefined: later layer replaces outright.
    provenance.add(keyPath, layerName);
    return addition;
}

function mergeObjects(base, addition, keyPath, provenance, layerName) {
    const result = { ...base };
    for (const [key, value] of Object.entries(addition)) {
        const childPath = keyPath ? `${keyPath}.${key}` : key;
        if (!(key in result)) {
            provenance.add(childPath, layerName);
            result[key] = value;
        } else {
            result[key] = mergeValue(result[key], value, childPath, provenance, layerName);
        }
    }
    return result;
}

function createProvenanceTracker() {
    const map = new Map();
    return {
        add(keyPath, layerName) {
            const topKey = keyPath.split('.')[0];
            if (!map.has(topKey)) map.set(topKey, []);
            const list = map.get(topKey);
            if (!list.includes(layerName)) list.push(layerName);
        },
        toObject() {
            return Object.fromEntries(map.entries());
        },
    };
}

// -------------------------------------------------------------- resolve()

// The single sanctioned entry point. Loads the five layers in fixed order,
// validates each independently, merges them deterministically and returns the
// EffectiveConfiguration. It never writes anything and never knows the shape
// of any one agent's native configuration format.
function resolve(input = {}, deps = {}) {
    if (!input || typeof input !== 'object')
        throw configError('CONFIG_RESOLVE_INPUT_INVALID', 'resolve() requires an options object');
    const project = path.resolve(input.project || process.cwd());
    const agentId =
        typeof input.agentId === 'string' && input.agentId.trim() ? input.agentId.trim() : null;
    const frameworkRoot = path.resolve(
        input.frameworkRoot || deps.frameworkRoot || path.join(__dirname, '..'),
    );
    const task = input.task && typeof input.task === 'object' ? input.task : null;

    const layers = [
        readFileLayer('framework', frameworkGlobalConfigPath(frameworkRoot)),
        agentId
            ? readFileLayer('agent-defaults', agentDefaultsConfigPath(frameworkRoot, agentId))
            : {
                  layer: 'agent-defaults',
                  path: null,
                  present: false,
                  valid: true,
                  value: {},
                  errors: [],
              },
        readFileLayer('project', projectConfigPath(project)),
        agentId
            ? readFileLayer('project-agent', projectAgentConfigPath(project, agentId))
            : {
                  layer: 'project-agent',
                  path: null,
                  present: false,
                  valid: true,
                  value: {},
                  errors: [],
              },
        readTaskLayer(task),
    ];

    const provenance = createProvenanceTracker();
    let effective = {};
    for (const entry of layers) {
        if (!entry.valid) continue; // an invalid layer contributes nothing, but is still reported
        effective = mergeObjects(effective, entry.value, '', provenance, entry.layer);
    }

    const errors = layers.flatMap((entry) => entry.errors);
    return {
        configLayerVersion: CONFIG_LAYER_VERSION,
        project,
        agentId,
        frameworkRoot,
        layers: layers.map(({ layer, path: layerPath, present, valid, errors: layerErrors }) => ({
            layer,
            path: layerPath,
            present,
            valid,
            errors: layerErrors,
        })),
        effective,
        provenance: provenance.toObject(),
        errors,
        status: errors.length ? 'INVALID' : 'OK',
    };
}

function layerByName(result, layerName) {
    return result.layers.find((entry) => entry.layer === layerName) || null;
}

module.exports = {
    CONFIG_LAYER_VERSION,
    LAYER_NAMES,
    configError,
    frameworkGlobalConfigPath,
    agentDefaultsConfigPath,
    projectConfigPath,
    projectAgentConfigPath,
    mergeArrays,
    mergeObjects,
    resolve,
    layerByName,
};

if (require.main === module) {
    const projectArg = process.argv.find((argument) => argument.startsWith('--project='));
    const agentArg = process.argv.find((argument) => argument.startsWith('--agent='));
    const project = projectArg
        ? path.resolve(projectArg.slice('--project='.length))
        : process.cwd();
    const agentId = agentArg ? agentArg.slice('--agent='.length) : null;
    console.log(JSON.stringify(resolve({ project, agentId }), null, 2));
}
