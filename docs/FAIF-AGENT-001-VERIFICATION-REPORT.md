# FAIF-AGENT-001 — Verification report

Date: 2026-09-28  
Input: `Frontend-AI-Framework(7).zip`; follow-up performed on the verification archive.

## Results by task

### 1. Global/project configuration and native projections

- Existing resolver and tests cover configuration precedence and merge behavior. This is code/test verification, not evidence that a vendor agent consumes the resulting
  files.
- Executed `scripts/install-agent.js <adapter> <isolated-target>` for `cline`, `cursor`, `codex`, `claude`, `gemini`, and `copilot`. All six commands exited successfully
  and produced adapter-specific files.
- This validates generated projections only; it does not validate vendor loading or instruction-following.

### 2. Canonical `.agent` layer

The archive has empty `.agent/{instructions,config,skills,runtime,agents,commands}` directories. The installer currently projects from the repository's existing canonical
source directories into vendor layouts; it does not populate `.agent` as an authoritative source. Copying the same content into `.agent` without migrating
readers/installers would create two sources of truth. Therefore this task remains open pending a deliberate source-of-truth migration, not a blind file copy.

### 3. Full test suite and manifest correction

The added report itself increased the `docs` count. The first full test run correctly caught stale generated inventory counts (`MANIFEST.json` and `README.md`: 158 vs
159). Ran `npm run manifest`, which synchronized both counts to 159.

A subsequent `npm test` was attempted with a 600-second limit. It reached the HTTP-server test after the early tests; no final TAP summary was produced before timeout.
Earlier in the run, the count drift had caused two failures; those are addressed by the manifest sync. Full-suite status remains incomplete because the run did not
finish. The relevant HTTP test starts `scripts/dev.js` detached and polls port 3000; process/port cleanup remains a candidate for isolated diagnosis.

### 4. Deferred cleanup audit

- `tmp-diag2.js` is absent from the supplied archive, so there is no file to remove in this snapshot.
- The nine files under `prompts/` are tracked by Git. They are not untracked debris. No in-repository references were found in the scanned README/docs/scripts/config
  paths, but absence of references alone does not prove they are obsolete; retained pending product/compatibility decision.
- The archive contains three pre-existing modified files: `config/evidence-event-schema-v1.json`, `docs/EVIDENCE-COHORT-AUDIT.md`, and `docs/LITE-HOST-INSTALL.md`. They
  were preserved and not included in this task's changes.

### 5. Real-agent E2E / CONFIG_CONSUMED

Not verified. Real Cline/Copilot/Cursor execution requires installed/authenticated CLIs and a usable model/provider in the user's environment. Installer success is not
equivalent to real-agent E2E or a `CONFIG_CONSUMED` signal.

## Current status

| Task                                    | Status                                            |
| --------------------------------------- | ------------------------------------------------- |
| Six isolated adapter projections        | PASS                                              |
| Config resolver precedence (code/tests) | PASS; provider consumption unverified             |
| Inventory count sync                    | PASS                                              |
| Full `npm test`                         | INCOMPLETE; timeout before final summary          |
| `.agent` as canonical host layer        | IN PROGRESS; scaffold removed, migration underway |
| Real-agent E2E / `CONFIG_CONSUMED`      | BLOCKED / not run                                 |
| `FAIF-GIT-001` tmp diagnostic cleanup   | N/A in this archive; file absent                  |
| `FAIF-DEAD-001` orphan prompts          | NOT PROVEN dead; tracked, retained                |

## Scope

All work was performed on an extracted archive copy. No changes were made to the user's local repository and no commits or pushes were created.

### 6. Follow-up: canonical-layer migration guard (superseded)

An `.agent/README.md` scaffold was written locally to make the current source-of-truth
boundary explicit. It was never committed (`.agent` is gitignored), so it existed on one
working copy only and could not act as the guard it was written to be. It is now
removed, and its exit criteria are preserved below — this report is the task tracker,
so the criteria belong here rather than in an unversioned folder.

The scaffold also became actively wrong once the migration started: it instructed readers
_not_ to author content in `.agent`, which is the opposite of the target model. Its
placeholder layout (`instructions/`, `agents/`, `runtime/`) also did not match the
designed layout (`config/`, `feedback/`, `state/`, `docs/`).

`.agent` is a **host-side** concept. In this repository the layer directories at the root
are the source for every host; an `.agent/` copy here would be a second copy of the
framework's own content.

#### Migration exit criteria (preserved from the scaffold)

The scaffold may be called authoritative only after all of the following are true:

1. A schema defines ownership and merge precedence for global, project, agent-specific, and task-level data.
2. One registry maps canonical `.agent` paths to supported native projection paths.
3. Install, sync, runtime, validation, and packaging tools read from the same canonical source (no fallback that silently prefers legacy duplicate content).
4. Migration tests prove precedence, preservation of user-owned files, idempotence, and all six adapter projections in isolated directories.
5. Existing content is migrated once, with duplicate-source detection and a documented rollback path.
6. `npm run validate` and the complete test suite pass; live provider consumption is reported separately from file-generation tests.

Criterion 1 is already satisfied by `scopePrecedence: ["global", "project", "project-agent", "task"]`
in `config/agent-installation-v1.json`. Criterion 2 is to be derived from
`adapter-registry.js` rather than duplicated into a second table. Criterion 6 can only be
satisfied in part: no agent CLI is installed in this environment, so live provider
consumption stays unverifiable (`CONFIG_CONSUMED` BLOCKED) and is reported as such.

## Follow-up: test-server isolation fix (2026-09-28)

### Change

- `scripts/dev.js` now accepts `PORT` from the environment (default remains `3000`).
- Browser auto-open can be disabled with `FAIF_NO_OPEN_BROWSER=1`; normal interactive behavior is unchanged by default.
- The HTTP smoke test now uses a process-derived high port and disables browser launch, avoiding fixed-port collisions and desktop opener side effects.

### Verification

- `node --check scripts/dev.js` — PASS.
- `node --check scripts/test/run-tests.js` — PASS.
- Focused `dev.js starts an HTTP server` test — 1/1 PASS.
- Full `npm test` — NOT PASS / NOT COMPLETE: timed out after test 34 output, before TAP reported the HTTP test result. The isolated test passes, so the full-suite
  interaction remains unresolved.

### Scope limitations

- No real Cline/Copilot/Cursor process was invoked; `CONFIG_CONSUMED` remains unverified.
- `.agent` remains a documented scaffold, not yet the single canonical source. A safe migration requires converting producers, installers, validators, and references
  together; duplicating existing source files was intentionally avoided.
