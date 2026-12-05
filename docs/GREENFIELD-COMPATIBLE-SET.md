# Greenfield Compatible Set

**Status:** defined · verified end to end on 2026-09-27 · no baseline entry was added to reach it
**Scope:** the smallest set for which a _new_ project can run the full FAIF lifecycle, and the
honest boundary around everything else.

This document does not claim FAIF works with the frontend ecosystem. It claims a
specific, reproducible set, and marks everything else `DECLARED` or `UNKNOWN`.

---

## 1. Definition

A project is **Greenfield-compatible** when FAIF can, on a project that did not exist
when FAIF was installed:

1. **install** — `install-agent.js <agent> --cwd=<project>` exits 0 (full or lite profile);
2. **detect** — the package manager and every declared/resolved technology are detected;
3. **resolve** — each detected technology is resolved against `config/technology-baseline.json`
   and reported with an honest status, never with a guessed major;
4. **execute** — the lifecycle reaches Context → Router → Agent → Verification (→ Rework
   on failure) to completion;
5. **account for itself** — the installed host ships a complete, resolvable runtime with
   no foreign module and no missing script.

The definition is operational: step 1 is `install-agent.js`, steps 2–3 are
`version-resolver.js --json`, step 4 is `runtime.js`, step 5 is `runtime-payload.js`.
Each step is executed by `scripts/test/greenfield-compatible-set.test.js`.

## 2. Compatibility levels

A single word "supported" would hide the difference between _proved_ and _claimed_, so
this document uses five levels:

| Level          | Meaning                                                                    |
| -------------- | -------------------------------------------------------------------------- |
| **VERIFIED**   | an automated test or a reproduced run exercises it end to end              |
| **COMPATIBLE** | a sound technical basis exists; a full greenfield run is not on record yet |
| **DECLARED**   | listed in a baseline/config, but compatibility is not demonstrated         |
| **BLOCKED**    | a known conflict means the combination must not be treated as compatible   |
| **UNKNOWN**    | not enough data — never silently upgraded to a better level                |

**Two signals must not be confused.** `routing.status` reports which _rule family_ was
selected, not whether a version is supported: a technology whose family is generic-only
stays `generic` even on an unsupported major. The compatibility verdict is
`technologies.<name>.supportedMajor` together with `conflicts[].status`. Reading
`routing.status` as a compatibility answer is a bug.

## 3. Compatibility matrix

Every row below was produced by running the named command on 2026-09-27. No value is
an assumption.

| Area                                                           | Level                 | Evidence                                                                                                                       |
| -------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Node.js `>=22.13.0`                                            | VERIFIED              | `package.json` `engines`; floor asserted by `scripts/test/greenfield-compatible-set.test.js` (G9); CI runs the floor's major line (Node 22 on ubuntu) plus Node 24 on ubuntu and windows |
| npm (package-lock)                                             | VERIFIED              | greenfield E2E + VR 10: `packageManager=npm`, `overall=RESOLVED`                                                               |
| pnpm (pnpm-lock)                                               | VERIFIED              | lock detection probe: `packageManager=pnpm`, `overall=RESOLVED`                                                                |
| yarn (yarn.lock)                                               | COMPATIBLE            | probe: detected as `yarn` and routes correctly, but `resolved` is empty → `DECLARED-ONLY`                                      |
| no lockfile                                                    | COMPATIBLE            | probe: `DECLARED-ONLY`, major still derived from the declared range                                                            |
| React 18                                                       | VERIFIED              | VR 1–5, VR 10 (`frontend/react-18`), greenfield E2E lifecycle PASS                                                             |
| React 19                                                       | COMPATIBLE            | VR 2 (a 19 in the baseline does not override an 18 project); `examples/` runs on 19.2.8; no lifecycle E2E on 19                |
| Next.js 14/15/16                                               | COMPATIBLE            | VR 10 resolves next 15 and routes; no lifecycle E2E                                                                            |
| TypeScript 5                                                   | VERIFIED (resolution) | greenfield E2E: `resolved major=5 supported=true`                                                                              |
| TypeScript 7                                                   | BLOCKED               | `knownConflicts/typescript-7-typescript-eslint`; probe → `conflicts: blocked`                                                  |
| ESLint, Sass, Vite, Vitest, `@tanstack/react-query`, `zustand` | DECLARED              | `supportedMajors` only; no resolution run, no E2E                                                                              |
| Cline host                                                     | VERIFIED              | install E2E, `e2e-runtime-flow` 5/5, `lite-host` 6/6                                                                           |
| Claude / Cursor / Codex / Gemini hosts                         | COMPATIBLE            | `agent-paths.AGENTS` supports all four; only Cline has a runnable install E2E                                                  |
| Copilot host                                                   | UNKNOWN               | adapter and config exist, but the installer does not accept the id — see §7                                                    |

## 4. Greenfield Guaranteed Set

The combinations below are `VERIFIED` end to end (new project → install → detect →
resolve → lifecycle PASS). They are the official baseline for the next stage.

```text
Runtime     Node.js >= 22.13.0 (declared floor; floor asserted by test G9; CI runs Node 22 and Node 24)
Toolchain   npm or pnpm with a lockfile  (yarn works, but reports declared-only)
Framework   React 18
Language    TypeScript 5
Host        Cline, any install profile (full or lite)
```

The Node.js floor is enforced by `package.json` `engines` and by the G9 regression
test in `scripts/test/greenfield-compatible-set.test.js`; the CI matrix in
`.github/workflows/validate.yml` executes the floor's major line itself (Node 22 on
ubuntu) alongside Node 24 on ubuntu and windows, so the contract is run, not just
declared.

For that set the following are established, not assumed:

- the installed host resolves `react → 18`, `typescript → 5`, both `supportedMajor: true`;
- routing selects `frontend/react-18` from the installed copy, with no framework checkout involved;
- the lifecycle reaches `status: PASS` with the verification gate actually running;
- evidence (runtime state, integrity, decision trace) is persisted in the host.

## 5. Known Compatible

Detected and routed correctly, but without a recorded end-to-end lifecycle run:
React 19, Next.js 14/15/16, yarn projects, projects without a lockfile, and the
Claude / Cursor / Codex / Gemini install targets. Treat these as _expected_ to work;
do not report them as verified without running the greenfield E2E first.

## 6. Known Blocked

- **TypeScript 7** — blocked by `typescript-7-typescript-eslint` (evidence:
  `feedback/inbox/GAP-20260927-005.json`). The resolver reports
  `supportedMajor: false` and `conflicts[].status: "blocked"`, and still refuses to
  guess a different version. This is the reference implementation of _blocked stays
  blocked_.

The baseline was **not** widened to make anything pass. A technology with no
supporting evidence stays `DECLARED` or `UNKNOWN`.

## 7. Agent compatibility

Host-side compatibility is separate from technology compatibility and is decided by
three independent surfaces: `agent-registry-v1.json` (runtime agent selection),
`agent-installation-v1.json` (install contract), and `agent-paths.AGENTS` (what the
installer actually accepts).

They now agree on every id.

> **Copilot installation contract: RESOLVED.** An adapter (`agent-adapter-copilot.js`), a
> detector and a config file already existed, and `agent-installation-v1.json` listed
> `copilot` as an installable agent — but `agent-paths.AGENTS` had no `copilot` entry, so
> `install-agent.js copilot` exited 1. Copilot is now installable at both the global and
> project level through the evidence-based
> [Copilot Installation Contract](COPILOT-INSTALLATION.md)
> (`scripts/agent-install-copilot.js`), and `doctor` / readiness verify the same artifact
> list. Copilot's install plan declares `nativeConfig: true` with empty layer lists,
> because Copilot does not consume FAIF layer directories.

Copilot is still **not** claimed greenfield-compatible end to end: the contract covers
installation, configuration and verification, while real-agent execution keeps its own
host-owned command boundary and a real-agent smoke test that reports `SKIP` when the CLI
is absent.

## 8. Where compatibility is decided

**Automatically** (no human in the loop):

| Decision                                  | Decided by                                        |
| ----------------------------------------- | ------------------------------------------------- |
| is the project managed by npm/pnpm/yarn   | `dependency-intel.lockVersions`                   |
| is a technology resolved or only declared | lockfile presence → `resolved` vs `declared-only` |
| is the detected major supported           | `supportedMajors` in `technology-baseline.json`   |
| which rule family applies                 | version-gated `byMajor` map, else `generic`       |
| is a known combination blocked            | `knownConflicts[].blockedMajors`                  |
| is a version change authorised            | `dependency-guardrail.js`                         |
| what a host may execute                   | `runtime-payload.js` closure                      |

**Manually** (a human or the agent must decide):

- which stack a _new_ project should use — `version-policy.md` deliberately pins no
  version numbers; the scaffold/toolchain picks the current set and FAIF then re-reads
  what actually landed;
- whether an unsupported major should be adopted anyway;
- whether a blocked combination should be unblocked (needs the conflict evidence retired);
- whether a `DECLARED` technology should be promoted to `VERIFIED` — that requires a
  greenfield E2E run, not an edit to this table.

The dependency guardrail is a **separate** axis: it governs whether a version change is
authorised, not whether a version is compatible with FAIF. A project can be authorised
to change a version and still land on a `BLOCKED` or `UNVERIFIED` combination.

## 9. Unverified

- ESLint, Sass, Vite, Vitest, `@tanstack/react-query`, `zustand` — `DECLARED` only.
- The React 19 lifecycle path — resolvable, never run end to end.
- Any package manager other than npm/pnpm reaching `RESOLVED` (yarn does not).
- Every non-Cline install target under a full greenfield lifecycle.

## 10. Out of Scope

- Claiming compatibility with the frontend ecosystem at large.
- Version recommendations for greenfield: the policy pins none by design.
- Agent _quality_ (which model produces better edits). That is the next task,
  **Real Baseline vs FAIF Benchmark**, and it is a benchmark, not a compatibility claim.
- Fixing the Copilot installation mismatch (§7).

## 11. Regression protection

`scripts/test/greenfield-compatible-set.test.js` runs the scenarios rather than
restating this table, and pins the non-collapse properties:

- a compatible case must not become blocked, and a blocked case must not become compatible;
- an unknown version must not become `resolved`/`verified`;
- a declared-only major must not be reported as supported evidence;
- the guaranteed set must survive an actual install → detect → resolve → lifecycle run;
- every row in §3 must name an evidence source that exists on disk.

Because the test executes the resolver and the runtime, editing a number in this
document alone cannot make it pass.
