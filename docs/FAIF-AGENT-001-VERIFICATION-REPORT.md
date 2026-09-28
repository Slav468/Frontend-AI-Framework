# FAIF-AGENT-001 — Verification report

Date: 2026-09-28  
Input: `Frontend-AI-Framework(7).zip`; follow-up performed on the verification archive.

## Results by task

### 1. Global/project configuration and native projections

- Existing resolver and tests cover configuration precedence and merge behavior. This is code/test verification, not evidence that a vendor agent consumes the resulting files.
- Executed `scripts/install-agent.js <adapter> <isolated-target>` for `cline`, `cursor`, `codex`, `claude`, `gemini`, and `copilot`. All six commands exited successfully and produced adapter-specific files.
- This validates generated projections only; it does not validate vendor loading or instruction-following.

### 2. Canonical `.agent` layer

The archive has empty `.agent/{instructions,config,skills,runtime,agents,commands}` directories. The installer currently projects from the repository's existing canonical source directories into vendor layouts; it does not populate `.agent` as an authoritative source. Copying the same content into `.agent` without migrating readers/installers would create two sources of truth. Therefore this task remains open pending a deliberate source-of-truth migration, not a blind file copy.

### 3. Full test suite and manifest correction

The added report itself increased the `docs` count. The first full test run correctly caught stale generated inventory counts (`MANIFEST.json` and `README.md`: 158 vs 159). Ran `npm run manifest`, which synchronized both counts to 159.

A subsequent `npm test` was attempted with a 600-second limit. It reached the HTTP-server test after the early tests; no final TAP summary was produced before timeout. Earlier in the run, the count drift had caused two failures; those are addressed by the manifest sync. Full-suite status remains incomplete because the run did not finish. The relevant HTTP test starts `scripts/dev.js` detached and polls port 3000; process/port cleanup remains a candidate for isolated diagnosis.

### 4. Deferred cleanup audit

- `tmp-diag2.js` is absent from the supplied archive, so there is no file to remove in this snapshot.
- The nine files under `prompts/` are tracked by Git. They are not untracked debris. No in-repository references were found in the scanned README/docs/scripts/config paths, but absence of references alone does not prove they are obsolete; retained pending product/compatibility decision.
- The archive contains three pre-existing modified files: `config/evidence-event-schema-v1.json`, `docs/EVIDENCE-COHORT-AUDIT.md`, and `docs/LITE-HOST-INSTALL.md`. They were preserved and not included in this task's changes.

### 5. Real-agent E2E / CONFIG_CONSUMED

Not verified. Real Cline/Copilot/Cursor execution requires installed/authenticated CLIs and a usable model/provider in the user's environment. Installer success is not equivalent to real-agent E2E or a `CONFIG_CONSUMED` signal.

## Current status

| Task | Status |
|---|---|
| Six isolated adapter projections | PASS |
| Config resolver precedence (code/tests) | PASS; provider consumption unverified |
| Inventory count sync | PASS |
| Full `npm test` | INCOMPLETE; timeout before final summary |
| `.agent` as populated canonical source | OPEN; requires migration design |
| Real-agent E2E / `CONFIG_CONSUMED` | BLOCKED / not run |
| `FAIF-GIT-001` tmp diagnostic cleanup | N/A in this archive; file absent |
| `FAIF-DEAD-001` orphan prompts | NOT PROVEN dead; tracked, retained |

## Scope

All work was performed on an extracted archive copy. No changes were made to the user's local repository and no commits or pushes were created.

### 6. Follow-up: canonical-layer migration guard

Added `.agent/README.md` to make the current source-of-truth boundary explicit and prevent accidental duplicate authoring. This does **not** claim the `.agent` migration is complete: the repository-level layer directories remain authoritative. The README defines migration exit criteria covering schema/precedence, one mapping registry, all readers/installers/validators, six isolated projections, idempotence/user-file preservation, full tests, and a rollback path.

This is a documentation guard, not runtime behavior. It reduces ambiguity while the actual migration remains a separate implementation task.


## Follow-up: test-server isolation fix (2026-09-28)

### Change
- `scripts/dev.js` now accepts `PORT` from the environment (default remains `3000`).
- Browser auto-open can be disabled with `FAIF_NO_OPEN_BROWSER=1`; normal interactive behavior is unchanged by default.
- The HTTP smoke test now uses a process-derived high port and disables browser launch, avoiding fixed-port collisions and desktop opener side effects.

### Verification
- `node --check scripts/dev.js` — PASS.
- `node --check scripts/test/run-tests.js` — PASS.
- Focused `dev.js starts an HTTP server` test — 1/1 PASS.
- Full `npm test` — NOT PASS / NOT COMPLETE: timed out after test 34 output, before TAP reported the HTTP test result. The isolated test passes, so the full-suite interaction remains unresolved.

### Scope limitations
- No real Cline/Copilot/Cursor process was invoked; `CONFIG_CONSUMED` remains unverified.
- `.agent` remains a documented scaffold, not yet the single canonical source. A safe migration requires converting producers, installers, validators, and references together; duplicating existing source files was intentionally avoided.
