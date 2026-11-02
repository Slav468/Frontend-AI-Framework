// project-content.js — the three-state reconciliation between the canonical root
// and an adapter's native projection.
//
// The rule this module exists to enforce, stated once:
//
//   A file the framework wrote and nobody touched may be regenerated freely.
//   A file somebody changed is THEIRS. It is never overwritten, in either
//   direction, and the change is carried back to the canonical root so a single
//   edit is enough no matter which side the author was looking at.
//
// "Somebody changed it" is decided by comparing the file against the ownership
// manifest, never by timestamps and never by assuming. See ownership.js for why
// that distinction has to be made from content hashes.
const fs = require('fs');
const path = require('path');
const ownership = require('./ownership');

/**
 * Where the CANONICAL manifest lives.
 *
 * It is deliberately per-PROJECT, not per-adapter, and that is the whole reason
 * this path is not inside the adapter root. The canonical root is shared by every
 * adapter in the project: when a rule is adopted as project-owned, the next
 * adapter installed must see that fact, or it treats the file as unknown content
 * and reverts it on the next install. A per-adapter manifest made each adapter
 * blind to the others' decisions.
 */
function manifestPath(stampDir) {
    const projectRoot = path.dirname(path.resolve(stampDir));
    return path.join(projectRoot, 'agent-ownership.json');
}

function loadManifest(stampDir) {
    return (
        ownership.readManifest(manifestPath(stampDir)) || {
            canonical: {},
            projection: {},
            projectOwned: {},
        }
    );
}

/**
 * Reconcile one layer between the canonical root and its projection.
 *
 * @param {object}   o
 * @param {string}   o.canonicalFile  absolute path of the file in `.agent/<layer>`
 * @param {string}   o.projectionFile absolute path of the same layer under the adapter
 * @param {string}   o.sourceFile     absolute path of the framework's own copy
 * @param {string[]} o.canonicalHash  the manifest hash for the canonical side
 * @param {string[]} o.projectionHash the manifest hash for the projection side
 * @returns {{action: string, reason: string}} what an install should do
 */
function reconcileLayer({
    canonicalFile,
    projectionFile,
    sourceFile,
    canonicalHash,
    projectionHash,
}) {
    const canonicalState = stateOf(canonicalFile, canonicalHash);
    const projectionState = stateOf(projectionFile, projectionHash);
    const source = fs.existsSync(sourceFile) ? fs.readFileSync(sourceFile, 'utf8') : null;

    // Both sides changed since the install. Nothing here can know which one the
    // author meant, so this is the one case that must stop and be reported.
    if (
        canonicalState === ownership.STATES.MODIFIED &&
        projectionState === ownership.STATES.MODIFIED
    ) {
        return {
            action: 'CONFLICT',
            reason: 'changed in both the canonical root and the projection',
        };
    }

    // The projection was edited and the canonical root was not. This is the case
    // that motivates the whole module: the author edited what their agent reads,
    // and the edit belongs in the canonical root so every other agent gets it too.
    if (projectionState === ownership.STATES.MODIFIED) {
        return { action: 'ADOPT_TO_CANONICAL', reason: 'edited in the projection' };
    }

    // The canonical root was edited and the projection was not: the ordinary
    // direction, the projection is simply behind.
    if (canonicalState === ownership.STATES.MODIFIED) {
        return { action: 'REFRESH_PROJECTION', reason: 'edited in the canonical root' };
    }

    // A new file in the projection that the framework also ships: a human edited
    // framework-owned content into a shape the install would flatten. Adopt it,
    // otherwise the next install would overwrite it with `source`.
    if (projectionState === ownership.STATES.UNKNOWN && projectionHash === undefined) {
        return { action: 'ADOPT_TO_CANONICAL', reason: 'new in the projection' };
    }

    // Untouched on both sides (or a canonical-only addition): regenerate.
    if (source !== null) {
        return { action: 'REGENERATE', reason: 'untouched since the install' };
    }
    return { action: 'SKIP', reason: 'no framework copy to write' };
}

// "MISSING" and "UNKNOWN" are deliberately distinct, and the difference matters:
// a missing file is ours to write, while a file that exists but was never
// stamped belongs to a human. Conflating them once made a fresh install skip
// every file, because on a first install nothing is in the manifest.
function stateOf(file, expectedHash) {
    if (fs.existsSync(file) === false) return 'MISSING';
    if (expectedHash === undefined) return ownership.STATES.UNKNOWN;
    return ownership.hashFile(file) === expectedHash
        ? ownership.STATES.UNCHANGED
        : ownership.STATES.MODIFIED;
}

/**
 * Run the reconciliation for every layer of an install and return a plan.
 * Nothing is written here — the caller applies it, so a dry run is free.
 */
function planReconcile({ canonicalRoot, projectionRoot, layers, manifest, readSource }) {
    const plan = [];
    for (const layer of layers) {
        const canonicalDir = path.join(canonicalRoot, layer);
        const projectionDir = path.join(projectionRoot, layer);
        const rels = new Set([
            ...ownership.listFiles(canonicalDir),
            ...ownership.listFiles(projectionDir),
        ]);
        for (const rel of [...rels].sort()) {
            const decision = reconcileLayer({
                canonicalFile: path.join(canonicalDir, rel),
                projectionFile: path.join(projectionDir, rel),
                sourceFile: readSource(layer, rel),
                canonicalHash: manifest.canonical?.[layer]?.[rel],
                projectionHash: manifest.projection?.[layer]?.[rel],
            });
            if (decision.action === 'SKIP' || decision.action === 'REGENERATE') continue;
            plan.push({ layer, rel, ...decision });
        }
    }
    return plan;
}

module.exports = {
    manifestPath,
    loadManifest,
    reconcileLayer,
    planReconcile,
    stateOf,
};
