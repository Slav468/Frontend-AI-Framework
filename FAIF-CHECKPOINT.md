# FAIF Checkpoint вЂ” Diff Audit & Commit Preparation

**Nature of this document:** read/analyze/organize only. No feature was added, no
finding was fixed, no code was refactored, nothing was staged and nothing was
committed. The single new file in this task is this report.

Generated: 2026-09-28, on Windows/PowerShell, Node v24.18.0.

---

## 1. Repository state

```text
Branch:        main
HEAD:          f505126  fix(copilot): align installation with the real Copilot contract
               (the two Windows-spawn commits 1c8d696 and 8a45918 are its
                direct ancestors)
Working tree:  DIRTY вЂ” 15 modified, 6 untracked
Staged:        NONE  (git diff --cached --stat is empty)
Untracked:     6 files (see section 3)
```

Nothing is staged. No commit was created by this task.

---

## 2. Current task inventory

| Task                                              |                 Files | Status         | Verification                                   |
| ------------------------------------------------- | --------------------: | -------------- | ---------------------------------------------- |
| GROUP A вЂ” FAIF-SEC-001 shell injection          |          4 + 2 shared | COMPLETE       | 11-test security suite green; npm test 236/236 |
| GROUP B вЂ” agent-agnostic E2E + provider refusal |          6 + 3 shared | COMPLETE       | 16-test E2E suite green (foreignModules = 0)   |
| GROUP C вЂ” FAIF-ARCH-001 canonical registry      |                     8 | COMPLETE       | 7-test registry suite green                    |
| GROUP D вЂ” FAIF-CFG-001 Cline commands           |         folded into C | COMPLETE       | isolated install writes all 21 commands        |
| GROUP E вЂ” FAIF-ARCH-002 experiment payload      |        1 new + shared | NOT APPLICABLE | 5-test boundary suite green                    |
| GROUP F вЂ” FAIF-CFG-002 env docs                 |                     2 | COMPLETE       | usage-sync-check RU 54 / EN 54                 |
| GROUP G вЂ” FAIF-ARCH-003 copilot dir             |            audit only | NOT APPLICABLE | copilot-installation 39/39                     |
| GROUP H вЂ” audit artifact                        | 1 new (spans A/E/F/G) | COMPLETE       | internally consistent                          |

---

## 3. File ownership matrix

`+`/`-` are added/removed lines versus HEAD. "Shared" means one file carries
changes from more than one task; the owning hunks are named.

| File                                            |   + |   - | Owning task                                                                                                                | Type           | Depends on                               |
| ----------------------------------------------- | --: | --: | -------------------------------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------- |
| `scripts/agent-fallback.js`                     |  29 |   3 | **A**                                                                                                                      | production     | `secure-command.js` (unchanged)          |
| `scripts/runtime.js`                            |   1 |   1 | **A** вЂ” call-site `(file,args,options)`                                                                                  | production     | `agent-fallback.js`                      |
| `scripts/test/agent-fallback-security.test.js`  | 273 |   0 | **A** NEW                                                                                                                  | test           | `agent-fallback.js`, `secure-command.js` |
| `scripts/test/e2e-real-agent.js`                | 407 |  49 | **B** (harness refactor, ~380 ln) + **C** (hunk 1 only, ~27 ln: `readAdapterSpecsFromRegistry`) SHARED                     | test           | C hunk needs `adapter-registry.js`       |
| `scripts/test/e2e-real-agent.test.js`           | 377 |   0 | **B** NEW                                                                                                                  | test           | `e2e-real-agent.js`                      |
| `docs/REAL-AGENT-READINESS.md`                  |  49 |   1 | **B**                                                                                                                      | docs           | вЂ”                                      |
| `commands/doctor.md`                            |   1 |   1 | **B** вЂ” adds copilot to the install hint                                                                                 | docs           | вЂ”                                      |
| `scripts/doctor.js`                             |   6 |   2 | **C** (hunk 1: `ADAPTER_ROOTS` derived) + **B** (hunk 2: copilot in install message) SHARED                                | production     | C hunk needs `adapter-registry.js`       |
| `scripts/install-agent.js`                      |  16 |  10 | **B** (hunk 1: usage comment) + **C** (hunks 2-4: registry require, `ADAPTER_OVERRIDES`, `SKIP_LAYERS_PER_PROJECT`) SHARED | production     | C hunks need `adapter-registry.js`       |
| `scripts/adapter-registry.js`                   | 263 |   0 | **C** NEW (canonical; `layers.cline.commands` is also D)                                                                   | production     | вЂ”                                      |
| `scripts/agent-paths.js`                        |   8 |  93 | **C** вЂ” `AGENTS` table deleted, now `agentsView()`                                                                       | production     | `adapter-registry.js`                    |
| `scripts/adapter-runtime.js`                    |   9 |  17 | **C** вЂ” `LABELS`/`DEFAULT_ROOTS`/`SPECS` now derived                                                                     | production     | `adapter-registry.js`                    |
| `scripts/test/adapter-registry.test.js`         | 176 |   0 | **C** NEW                                                                                                                  | test           | registry + all 4 consumers               |
| `scripts/test/run-tests.js`                     |  10 |   2 | **A** (1 line) + **B** (1 line) + **C** (5 lines) + **E** (1 line) SHARED                                                  | test           | C part needs `adapter-registry.js`       |
| `USAGE.md`                                      |  22 |   0 | **F**                                                                                                                      | docs           | вЂ”                                      |
| `USAGE.en.md`                                   |  21 |   0 | **F**                                                                                                                      | docs           | вЂ”                                      |
| `docs/LITE-HOST-INSTALL.md`                     |   4 |   4 | **C** вЂ” payload counts 61 to 62, 55 to 56                                                                                | docs           | C payload growth                         |
| `docs/EVIDENCE-COHORT-AUDIT.md`                 |   1 |   1 | **C** вЂ” payload count 61 to 62                                                                                           | docs           | C payload growth                         |
| `scripts/test/runtime-payload-boundary.test.js` |  98 |   0 | **E** NEW                                                                                                                  | test           | `runtime.js`, `runtime-payload.js`       |
| `CHANGELOG.md`                                  | 188 |   1 | **A** + **B** + **C** + **D** + **E** + **F** + **G** вЂ” six `###` sections SHARED (7-way)                                | docs           | all groups                               |
| `ARCHITECTURE-FULL-AUDIT.md`                    | 798 |   0 | **H** NEW; contains A's status update, E/F/G resolutions, C's batch log SHARED (4-way)                                     | audit artifact | all groups                               |

### Untracked file inventory (all intentional)

| File                                            | Lines | Verdict                                               |
| ----------------------------------------------- | ----: | ----------------------------------------------------- |
| `scripts/adapter-registry.js`                   |   263 | Legitimate new production module (canonical registry) |
| `scripts/test/adapter-registry.test.js`         |   176 | Legitimate new test                                   |
| `scripts/test/agent-fallback-security.test.js`  |   273 | Legitimate new test                                   |
| `scripts/test/e2e-real-agent.test.js`           |   377 | Legitimate new test                                   |
| `scripts/test/runtime-payload-boundary.test.js` |    98 | Legitimate new test                                   |
| `ARCHITECTURE-FULL-AUDIT.md`                    |   798 | Legitimate new audit artifact                         |

---

## 4. Accidental / unrelated changes

**NONE FOUND** in the changed set.

Evidence: an automated scan of all **2757 added lines** (diff additions plus the
complete content of the 6 untracked files) against seven accident classes found
**0 hits**:

| Check                                                                        | Hits |
| ---------------------------------------------------------------------------- | ---: |
| hardcoded temp / absolute machine path (`C:\Users\`, `mkdtempSync("C:...")`) |    0 |
| POSIX home path (`/Users/x/`, `/home/x/`)                                    |    0 |
| secret-shaped literals (`sk-...`, `ghp_...`, `BEGIN PRIVATE KEY`)            |    0 |
| API-key literals                                                             |    0 |
| debug leftovers (`debugger`, `console.debug`, `FIXME:`, `XXX`)               |    0 |
| merge-conflict markers                                                       |    0 |
| stray `console.log` added to a library module                                |    0 |

A whole-file scan (not just additions) matched only **pre-existing** lines: CLI
output in `doctor.js` / `install-agent.js` / `adapter-runtime.js`, test-fixture
string literals in `run-tests.js`, and Russian prose in `CHANGELOG.md`.

### `tmp-diag2.js` вЂ” reported, not touched

```text
Present in working tree : YES
Tracked by git          : NO   (git ls-files returns nothing)
Reported by git status  : NO   (git does not track empty directories)
Ignored by .gitignore   : NO
Actual filesystem type  : DIRECTORY (Mode=d-----, Attributes=Directory), 0 files
```

It is an **empty directory wearing a `.js` name**, a Windows artifact from an
earlier diagnostic run. It predates all work in this checkpoint and is unrelated
to every task here. Because it is empty, git can never commit it, so it does not
pollute any proposed commit вЂ” but it is real filesystem litter that `.gitignore`

---

## 5. Proposed commit plan

Ordering rationale: **security first**, then the foundational architecture that
other work builds on, then configuration, then pure documentation, then the audit
artifact last вЂ” because the audit report _describes_ every other commit and
should not claim resolutions that are not yet in history.

Six entangled files require **hunk-level staging** (see section 6). No file is
proposed twice.

---

**Commit 1 вЂ” security: eliminate shell injection in the agent fallback**

```text
Purpose:  FAIF-SEC-001. The fallback built one command string and spawned it with
          { shell: true }, so task/handoff metacharacters became commands.
Files:    scripts/agent-fallback.js                    (29+/3-)
          scripts/runtime.js                           (1+/1-)
          scripts/test/agent-fallback-security.test.js  (new, 273)
          scripts/test/run-tests.js                    (1 line вЂ” registration only)
          CHANGELOG.md                                ("Security вЂ” the agent fallback..." section)
Depends on: nothing (secure-command.js already exports tokenize/resolveSpawn at HEAD)
Verification: agent-fallback-security suite 11/11; full npm test 236/236
```

**Commit 2 вЂ” test: agent-agnostic real-agent E2E harness + provider refusal**

```text
Purpose:  Run the E2E lifecycle from an installed host instead of the checkout;
          classify provider quota refusals as REAL_AGENT_UNAVAILABLE.
Files:    scripts/test/e2e-real-agent.js               (~380 ln of the 407 added)
          scripts/test/e2e-real-agent.test.js          (new, 377)
          scripts/test/run-tests.js                    (1 line вЂ” registration only)
          docs/REAL-AGENT-READINESS.md                 (49+/1-)
          commands/doctor.md                           (1+/1-)
          scripts/doctor.js                            (1 hunk вЂ” "install first: ...copilot")
          scripts/install-agent.js                     (1 hunk вЂ” usage comment)
          CHANGELOG.md                                (2 sections)
Depends on: Commit 1 (none functionally; ordered for narrative coherence)
Verification: e2e-real-agent suite 16/16, asserts foreignModules = 0
NOTE:      at this commit e2e-real-agent.js still holds its own ADAPTER_SPECS
           table вЂ” that is the pre-ARCH-001 state and it is correct here.
```

**Commit 3 вЂ” refactor: one canonical adapter registry**

```text
Purpose:  FAIF-ARCH-001. Adapter identity was declared in four places and had
          already drifted (Codex "Codex" vs "Codex CLI").
Files:    scripts/adapter-registry.js                  (new, 263)
          scripts/agent-paths.js                        (8+/93-)
          scripts/adapter-runtime.js                    (9+/17-)
          scripts/doctor.js                             (1 hunk вЂ” ADAPTER_ROOTS derived)
          scripts/install-agent.js                      (3 hunks вЂ” registry-backed overrides)
          scripts/test/e2e-real-agent.js                (1 hunk вЂ” child-process registry read)
          scripts/test/adapter-registry.test.js         (new, 176)
          scripts/test/run-tests.js                     (5 lines вЂ” fixtureExport + 2 registrations)
          docs/LITE-HOST-INSTALL.md                     (4+/4-)
          docs/EVIDENCE-COHORT-AUDIT.md                 (1+/1-)
          CHANGELOG.md                                 ("Adapter identity..." section)
Depends on: Commit 2 (the E2E harness hunk replaces the table Commit 2 kept)
Verification: adapter-registry suite 7/7; e2e-real-agent 16/16;
              example-baseline-consistency 6/6 (the 61 to 62 payload counts)
```

**Commit 4 вЂ” fix: Cline installs the canonical commands layer**

**Commit 5 вЂ” test: record that experiment.js is a runtime dependency**

```text
Purpose:  FAIF-ARCH-002. The audit finding was wrong; lock the refutation so a
          later reader cannot "fix" it by deleting a module the runtime needs.
Files:    scripts/test/runtime-payload-boundary.test.js  (new, 98)
          scripts/test/run-tests.js                      (1 line вЂ” registration)
          CHANGELOG.md                                  (bullet)
Depends on: nothing
Verification: runtime-payload-boundary suite 5/5
```

**Commit 6 вЂ” docs: document user-facing environment variables**

```text
Purpose:  FAIF-CFG-002.
Files:    USAGE.md                                      (22)
          USAGE.en.md                                   (21)
          CHANGELOG.md                                 (bullet)
Depends on: nothing
Verification: usage-sync-check RU 54 / EN 54; linkcheck clean
```

**Commit 7 вЂ” docs: publish the architecture audit and its resolutions**

```text
Purpose:  Publish ARCHITECTURE-FULL-AUDIT.md with the verified status of every
          finding, including the two determined NOT APPLICABLE.
Files:    ARCHITECTURE-FULL-AUDIT.md                    (new, 798)
          CHANGELOG.md                                 (2 bullets: ARCH-002, ARCH-003)
Depends on: Commits 1, 3, 5, 6 вЂ” it reports their outcomes, so it must come last
Verification: markdown/link/stylecheck via npm run validate
```

---

## 6. Dependencies

### Files that legitimately belong to more than one commit

| File                             | Commits             | Split required                          | Mechanism                                                                           |
| -------------------------------- | ------------------- | --------------------------------------- | ----------------------------------------------------------------------------------- |
| `CHANGELOG.md`                   | 1,2,3,4,5,6,7       | **Yes** вЂ” 7 contiguous `###` sections | Each section is self-contained under `1.5.2 (unreleased)`; stage section by section |
| `scripts/test/run-tests.js`      | 1,2,3,5             | **Yes** вЂ” 4 discrete line groups      | Separate hunks already: L1554/L1557 (C), L3097 (B), L3099 (A), L3101-3103 (C + E)   |
| `scripts/test/e2e-real-agent.js` | 2,3                 | **Yes** вЂ” 2 groups                    | Hunk 1 (registry reader, C) vs the rest (B)                                         |
| `scripts/doctor.js`              | 2,3                 | **Yes** вЂ” 2 hunks                     | Hunk 1 `ADAPTER_ROOTS` (C), hunk 2 copilot message (B)                              |
| `scripts/install-agent.js`       | 2,3,4               | **Yes** вЂ” 4 hunks                     | Hunk 1 usage comment (B), hunks 2-4 registry (C, and C+D)                           |
| `ARCHITECTURE-FULL-AUDIT.md`     | 7 (reports 1,3,5,6) | No                                      | Committed whole, last                                                               |

### Ordering constraints (hard)

1. **Commit 2 before Commit 3.** Commit 3 deletes the E2E harness's private
   `ADAPTER_SPECS` table. Commit 2 must land first, while that table is still the
   harness's source of truth, or the intermediate state has a harness reading a
   registry it does not yet have.
2. **Commit 3 before Commit 4.** `cline.layers.commands` only exists once the
   registry exists.
3. **Commit 7 last.** It asserts SEC-001 / ARCH-001 / ARCH-002 / CFG-001 /
   CFG-002 / ARCH-003 are resolved. Committing it earlier would put claims in
   history that the code did not yet support.
4. **Commits 1, 5, 6** are order-independent of each other and of 2/3/4.

### Self-containment risk

Commit 2 is the only commit that is not trivially self-contained: it must be
staged with the `ADAPTER_SPECS` table **retained**. Every other commit is a
superset-adjacent change to files that already exist at HEAD.

```text
Purpose:  FAIF-CFG-001. The override pointed at prompts/commands, a directory
          that exists nowhere, so the Cline install produced no command files.
Files:    scripts/install-agent.js                     (inside Commit 3's override hunk)
          scripts/adapter-registry.js                   (cline.layers.commands = 'commands')
          scripts/test/adapter-registry.test.js         (R5 assertions)
          CHANGELOG.md                                 ("Cline install wrote no command files")
Depends on: Commit 3 (the value now lives in the registry)
Verification: adapter-registry R5; isolated install writes 21 commands to
              <project>/.cline/commands/
DECISION REQUIRED: this change is one hunk inside a Commit-3 hunk. Either
              (a) fold it into Commit 3, or (b) split that hunk so the registry
              row lands in Commit 4. Option (a) is recommended вЂ” same code path,
              and splitting would be cosmetic.
```

does not cover (tracked as **FAIF-GIT-001**). **Not deleted, not modified.**

### Security changes verified intact

```text
scripts/agent-fallback.js:21  const { tokenize, resolveSpawn } = require('./secure-command');
scripts/agent-fallback.js:41  const [program, ...args] = tokenize(command);
scripts/agent-fallback.js:42  const { file, args: spawnArgs } = resolveSpawn(program, args);
scripts/agent-fallback.js:52  const result = spawn(file, args, { cwd, encoding, maxBuffer });
scripts/runtime.js:317         agentFallback.execute(..., (file, args, options) => spawnSync(file, args, ...))
scripts/test/agent-fallback-security.test.js  present (273 lines)
```

No `shell: true` on any executable line in production code. The provider-refusal
classifier is intact in `scripts/test/e2e-real-agent.js`
(`PROVIDER_REFUSAL_PATTERNS` at line 226, `REAL_AGENT_UNAVAILABLE` at line 213).

---

## 7. Test status

```text
npm test:              236 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo
                       duration 412.0 s
npm run validate:      exit 0
                         OK: no structural markdown problems
                         OK: all trigger includes and persona bindings resolve
                         OK: no stubs, lazy frontmatter, boilerplate or duplicates
                         OK: no broken internal links
                         stylecheck: 173 file(s), 6 rule(s) вЂ” OK
                         OK: every skill is reachable by a trigger
                         OK: every playbook is reachable by a trigger
                         count check: README and MANIFEST in sync with disk
                         OK: USAGE.md and USAGE.en.md heading hierarchy synchronized
                         dependency-guardrail вЂ” CLEAN
```

Focused suites, run individually, all green:

| Suite                      | Result                                                  |
| -------------------------- | ------------------------------------------------------- |
| `agent-fallback-security`  | pass                                                    |
| `adapter-registry`         | pass                                                    |
| `runtime-payload-boundary` | pass                                                    |
| вЂ” subtotal, new suites   | **48 pass / 0 fail**                                    |
| `e2e-real-agent`           | pass                                                    |
| `agent-contract`           | pass                                                    |
| `windows-bare-command`     | pass                                                    |
| вЂ” subtotal               | **36 pass / 0 fail**                                    |
| `copilot-installation`     | **39 pass / 0 fail**                                    |
| `agent-installation`       | **41 pass / 0 fail** (with `agent-detection-readiness`) |

**No failures. Nothing was modified to make a test pass** вЂ” this task changed no
functional code at all.

---

## 8. Audit status

From `ARCHITECTURE-FULL-AUDIT.md` (section 24 findings list, verified by reading
the file back):

| Finding                                    | Severity | Status                                       |
| ------------------------------------------ | -------- | -------------------------------------------- |
| FAIF-SEC-001 command injection             | HIGH     | **RESOLVED** (1.5.2)                         |
| FAIF-ARCH-001 adapter identity duplication | HIGH     | **RESOLVED** (cleanup batch)                 |
| FAIF-ARCH-002 experiment.js in payload     | MEDIUM   | **NOT APPLICABLE** вЂ” finding was incorrect |
| FAIF-CFG-001 Cline prompts/commands        | MEDIUM   | **RESOLVED**                                 |
| FAIF-CFG-002 undocumented env vars         | LOW      | **RESOLVED**                                 |
| FAIF-ARCH-003 missing adapters/copilot/    | LOW      | **NOT APPLICABLE** вЂ” not required          |

Tally in the report: **13 findings вЂ” 5 open, 6 resolved, 2 not applicable**;
0 CRITICAL, 0 open HIGH, 0 open MEDIUM.

### Unresolved (5 open + 2 INFO)

| ID                            | Severity | Summary                                                                    |
| ----------------------------- | -------- | -------------------------------------------------------------------------- |
| FAIF-CROSS-001 / FAIF-SEC-005 | LOW      | `knowledge-depth-metrics.js` uses POSIX `grep` вЂ” will not run on Windows |
| FAIF-SEC-004                  | LOW      | `scripts/dev.js` uses `exec(cmd)` (shell) вЂ” developer-local              |
| FAIF-GIT-001                  | LOW      | `tmp-diag2.js` empty directory, not covered by `.gitignore`                |

---

## 9. No unintended architectural drift (Phase 9)

Verified unchanged versus HEAD:

```text
scripts/route-task.js          UNCHANGED   (router)
scripts/context-engine.js      UNCHANGED   (context)
scripts/verification.js        UNCHANGED   (verification)
scripts/verification-judge.js  UNCHANGED   (verification)
scripts/rework-loop.js         UNCHANGED   (rework)
scripts/secure-command.js      UNCHANGED   (Windows spawn implementation)
scripts/benchmark.js           UNCHANGED   (benchmark)
scripts/benchmark-matrix.js    UNCHANGED   (benchmark)
scripts/evidence.js            UNCHANGED   (observability)
scripts/experiment.js          UNCHANGED   (ARCH-002 subject вЂ” untouched, as required)
```

`scripts/agent-fallback.js` **is** changed versus HEAD вЂ” intentionally, by GROUP A.
Its Windows-spawn behaviour, provider-refusal classification and real-agent
lifecycle semantics were not altered: the only delta is the execution path being
shell-free plus a comment block.

---

## 10. Commit-size check (Phase 7)

```text
Total changed files: 21  (15 modified + 6 untracked)
Total added lines  : 2757 (of which 1985 are new files, 772 are edits)
```

| Proposed commit              | Files | Added | Assessment                                                                                                                                                                                            |
| ---------------------------- | ----: | ----: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 вЂ” security (SEC-001)     |     5 |  ~304 | Reasonable: 1 production file, 1 call site, 1 new test, 2 partial                                                                                                                                     |
| 2 вЂ” E2E + provider refusal |     8 |  ~429 | **Largest.** Justified: one inseparable harness rewrite + its test + 3 consumer touch-ups. Splitting the harness from its test would leave the suite unregistered                                     |
| 3 вЂ” canonical registry     |    11 |  ~283 | Large by file count but coherent: 1 new module + 5 migrated consumers + 1 test + 2 doc count fixes. Separating the doc counts from the module that changed them would leave docs wrong at that commit |
| 4 вЂ” Cline commands         |     4 |   ~15 | Tiny. Only meaningful if split out from Commit 3 (see decision)                                                                                                                                       |
| 5 вЂ” payload boundary test  |     3 |   ~99 | Small and self-contained                                                                                                                                                                              |
| 6 вЂ” env docs               |     3 |   ~44 | Small, pure docs                                                                                                                                                                                      |
| 7 вЂ” audit artifact         |     2 |  ~800 | Large but it is a single report; not splittable without corrupting it                                                                                                                                 |

**Conclusion:** no proposed commit is gratuitously large. Commits 2 and 3 are the
two biggest and both are inseparable changes. The 21-file total is inflated by
`CHANGELOG.md` appearing in 7 commits and `run-tests.js` in 4 вЂ” that is the price
of honest per-task history, not bloat.

---

## 11. Next recommended task

**Execute the commit plan in section 5** (7 commits, in order, with hunk-level
staging for the six shared files), then re-run `npm test` and `npm run validate`
at the new HEAD. Nothing should be implemented until the tree is checkpointed,
because every remaining finding is LOW or INFO and none is blocking.

If one decision is needed first: **Commit 4** вЂ” whether to fold the Cline
`commands` fix into Commit 3 (recommended) or split the shared hunk. This is the
only point in the plan where two defensible answers exist.

| FAIF-DEAD-001 | LOW | 2 orphaned `prompts/*.md` (`accessibility-check`, `security-check`) |
| FAIF-DEAD-002 | LOW | `scripts/cleanup-standards.js` вЂ” completed one-off migration helper |
| FAIF-ARCH-004 | INFO | `cursor` adapter id vs `cursor-agent` executable asymmetry |
| FAIF-DOC-001 | INFO | USAGE command-slash naming needs a manual pass |

### Standing limitation (not a finding, a caveat)

A **real-agent lifecycle PASS remains unproven**. The last real Copilot run ended
at the provider boundary (`HTTP 402 / quota_exceeded`) and `cursor-agent` is not
installed. All E2E evidence in the tree is **simulated**. This must not be
reported as real-agent validation.

### Report-consistency check (observational)

`ARCHITECTURE-FULL-AUDIT.md` is internally consistent with the repository: it
states the post-registry payload closure as 62 scripts / 56 core, which matches
what `runtime-payload.js` computes and what `docs/LITE-HOST-INSTALL.md` and
`docs/EVIDENCE-COHORT-AUDIT.md` now state. **No inconsistency found; nothing was
edited in this task.**
