#!/usr/bin/env node
// Copilot readiness provider. GitHub Copilot CLI is a process-mode agent: readiness
// requires a host-owned non-interactive command (readiness never invents flags).
// The Copilot loader path is a detection concern (FAIF_COPILOT_LOADER_PATH, see
// scripts/agent-detector-copilot.js); this provider only surfaces the loader
// diagnostics that detection already produced.
//
// Authentication and policy are reported, never performed: readiness does not log
// in, does not store tokens and does not retry a denied execution.
//
// Configuration is checked against the SAME contract the installer writes
// (scripts/agent-install-copilot.js → inspect()), so readiness can never report a
// configuration the installer would not have produced. The four install states are
// kept distinct on purpose:
//   NOT_INSTALLED      — nothing installed            → FAIL (no false READY)
//   PARTIAL            — some artifacts missing       → FAIL
//   FOREIGN_CONTENT   — files exist but are human's → FAIL (FAIF did not write them)
//   INSTALLED          — all artifacts FAIF-managed   → PASS
// and only the auto-loaded subset can be "confirmed discoverable", because Copilot
// discovers those automatically while a custom agent needs an explicit
// `copilot --agent faif`.
const generic = require('./agent-readiness-provider-generic');
const copilotInstall = require('./agent-install-copilot');

const projectConfiguration = {
    id: 'copilot-configuration',
    evaluate(context) {
        const project = context.project;
        if (!project)
            return generic.skip('copilot-configuration', { reason: 'no project was provided' });

        const report = copilotInstall.inspect('project', { base: project });
        const detail = {
            root: report.root,
            status: report.status,
            statusMeaning: report.statusMeaning,
            counts: report.counts,
            autoLoadedConfirmed: report.autoLoadedConfirmed,
            missing: report.artifacts
                .filter((entry) => !entry.exists)
                .map((entry) => entry.relativePath),
            foreign: report.artifacts
                .filter((entry) => entry.exists && !entry.managed)
                .map((entry) => entry.relativePath),
            artifacts: report.artifacts.map((entry) => ({
                id: entry.id,
                relativePath: entry.relativePath,
                autoLoaded: entry.autoLoaded,
                discovery: entry.discovery,
            })),
        };

        if (report.status === 'INSTALLED') {
            return report.autoLoadedConfirmed
                ? generic.pass('copilot-configuration', detail)
                : generic.warn(
                      'copilot-configuration',
                      'COPILOT_CONFIGURATION_NOT_CONFIRMED',
                      'the FAIF Copilot configuration is installed, but the auto-loaded instruction files are empty or incomplete, so Copilot discovery is not confirmed',
                      'agent:copilot',
                      detail,
                  );
        }
        if (report.status === 'NOT_INSTALLED') {
            return generic.fail(
                'copilot-configuration',
                'COPILOT_CONFIGURATION_MISSING',
                `no FAIF Copilot configuration is installed for this project (expected ${path_hint(report)}); install it with: node scripts/install-agent.js copilot`,
                'agent:copilot',
                'NOT_READY',
                detail,
            );
        }
        if (report.status === 'PARTIAL') {
            return generic.fail(
                'copilot-configuration',
                'COPILOT_CONFIGURATION_PARTIAL',
                `the FAIF Copilot configuration for this project is incomplete; missing: ${detail.missing.join(', ')} (reinstall with: node scripts/install-agent.js copilot)`,
                'agent:copilot',
                'NOT_READY',
                detail,
            );
        }
        return generic.fail(
            'copilot-configuration',
            'COPILOT_CONFIGURATION_FOREIGN',
            `the Copilot configuration files for this project exist but are not FAIF-managed: ${detail.foreign.join(', ')}; FAIF did not write them and cannot confirm them as discoverable`,
            'agent:copilot',
            'NOT_READY',
            detail,
        );
    },
};

function path_hint(report) {
    return report.artifacts
        .map((entry) => entry.relativePath)
        .slice(0, 3)
        .join(', ');
}

module.exports = generic.createGenericReadinessProvider({
    readinessId: 'copilot-readiness',
    agentId: 'copilot',
    description:
        'GitHub Copilot CLI readiness: a host-owned command is required and the FAIF Copilot configuration must be installed',
    notes: [
        'Copilot runs in process mode: configure FAIF_HOST_AGENT_COMMAND or FAIF_COPILOT_COMMAND.',
        'The CLI loader path is detected by the Copilot detector and only reported here.',
        'Configuration is verified against the same contract the installer writes: scripts/agent-install-copilot.js.',
        'A missing or partial configuration is a blocker — readiness never reports READY for a project that has no Copilot configuration.',
    ],
    extraChecks: [
        {
            id: 'copilot-loader',
            evaluate(context) {
                const loader =
                    context.detection && context.detection.details
                        ? context.detection.details.loader
                        : null;
                if (!loader || !loader.configured)
                    return generic.skip('copilot-loader', { loader: loader || null });
                if (!loader.present) {
                    return generic.fail(
                        'copilot-loader',
                        'LOADER_PATH_MISSING',
                        `${loader.environmentVariable} points to a loader file that does not exist`,
                        'agent:copilot',
                        'BLOCKER',
                        { environmentVariable: loader.environmentVariable },
                    );
                }
                return generic.pass('copilot-loader', {
                    environmentVariable: loader.environmentVariable,
                    present: true,
                });
            },
        },
        projectConfiguration,
    ],
});
