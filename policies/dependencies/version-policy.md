---
name: Dependency Version Policy
description: Preserve the project's installed dependency versions by default; never upgrade or swap a dependency unless the user asked for it; resolve a compatible set for new projects and re-detect what actually landed.
tier: core
tags:
  - dependencies
  - versions
---

# Dependency Version Policy

Binding for every task that touches dependencies, a lockfile or a toolchain.
This policy is always loaded, so it must be sufficient on its own; the expanded
hierarchy in `rules/general/tech-versions.md` is detail, not a substitute.

## Existing project

**Existing dependency versions are preserved.** The installed state — manifest
plus lockfile — is the source of truth, not what a library "typically ships".

The agent does not, on its own initiative:

- upgrade or downgrade React, Next.js, TypeScript, Vitest, ESLint, Sass, the
  package manager, or any other dependency;
- change a major, minor or patch level for the sake of being "modern";
- add a new major of a dependency that is already present;
- swap a package for an alternative one the task did not ask for;
- regenerate or "clean up" a lockfile beyond what the task requires.

A version change is legitimate only when:

1. the user's task explicitly requires it;
2. the user explicitly approved the upgrade in this task; or
3. it is required to fix a specific compatibility or build failure **and** that
   failure and the chosen version are written down (task state / decision).

Otherwise: leave the version alone. If the agent believes an upgrade is needed,
surface it as a question with the concrete failure it would fix — do not act.

## New project (greenfield)

No version is written down in this policy, and the agent does not pick version
numbers from memory. The process is:

1. determine the stack and any hard constraints (runtime, deployment target,
   existing sibling services);
2. use the official scaffold or the project's package manager — the toolchain
   resolves the current stable set;
3. choose dependencies that are compatible **with each other**, not merely
   latest;
4. after installation, re-read the resolved versions from the manifest and the
   lockfile and treat those — not the intent — as the project's versions.

## Recording

- Record the project's policy in the host context layer
  (`context/stack.md`, `Versions policy`): `follow package.json` /
  `pinned by user (<what>)` / `latest stable`.
- Record a rollback as a decision: the attempted version, the error it produced,
  the version that stayed.
- A version that is deliberately held back carries the reason (peer range,
  runtime floor) next to it.

## Boundaries

This policy governs agent behaviour. It does not implement version resolution:
picking a compatible version set automatically, detecting upgrades, or gating a
manifest diff is a separate capability and is not assumed here.

## Mechanical enforcement

`scripts/dependency-guardrail.js` enforces the "existing project" rule above
mechanically. It is **validation tooling, not runtime**.

**Where it runs** — as the final step of the canonical validation command, so one
path serves both callers:

```text
developer  →  npm run validate  →  … → dependency-guardrail.js  →  exit 0 / 1
CI         →  npm run validate  →  … → dependency-guardrail.js  →  exit 0 / 1
direct     →  npm run verify:dependencies
```

**What it checks** — the versions declared in `package.json`
(`dependencies` + `devDependencies` + `peerDependencies`) against a baseline:
`.faif/dependency-baseline.json`, or `git:HEAD:package.json` when no snapshot was
recorded. It reads only the manifest, never installs or repairs anything, and
ordinary source-code changes are invisible to it.

**What PASS means**

| status                        | exit | meaning                                                                                 |
| ----------------------------- | :--: | --------------------------------------------------------------------------------------- |
| `CLEAN`                       |  0   | no declared version changed                                                             |
| `ALLOWED`                     |  0   | changed **with** explicit authorisation (`--allow` or `FAIF_ALLOW_DEPENDENCY_CHANGE=1`) |
| `UNAUTHORIZED`                |  1   | changed **without** authorisation — a violation                                         |
| `NO-BASELINE` / `NO-MANIFEST` |  0   | nothing to compare; the gate does not block                                             |
| usage error                   |  2   | bad invocation                                                                          |

**What FAIL means** — `exit 1` with `UNAUTHORIZED`, and each offending change is
reported as `package: from -> to [kind, major]`. Either fix the intent (revert the
version) or authorise it explicitly.

**Why it is not in the runtime payload** — a host project owns its own manifest and
its own dependency policy. The guardrail is operator tooling for the framework
repository, so it ships to no host profile: it is absent from the core closure, the
full payload and the lite payload (`scripts/dependency-guardrail.test.js`, DG6).
`runtime.js` never invokes it.

**Known finding (not a blocker)** — `classify()` compares the current and requested
major with `!==`, and the `--classify` CLI passes a string current version against a
`Number()` requested version, so it always reports `explicit-upgrade-required`. The
direction is conservative: that status demands _more_ (`compatibility-check`,
`re-detect-and-route`), never less, so it cannot authorise anything the policy
forbids. Left unchanged deliberately; pinned in DG8.
