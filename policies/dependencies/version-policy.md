---
name: Dependency Version Policy — core
description: Preserve installed dependency versions; never upgrade or swap unless the user asked. Resolve compatible sets for new projects.
tier: core
tags:
  - dependencies
  - versions
---

# Dependency Version Policy (core)

**Binding for every task touching dependencies, lockfiles or toolchains.**

## Existing project — versions are preserved

The installed state (manifest + lockfile) is the source of truth. The agent does **not**, on its own initiative:

1. Upgrade or downgrade any dependency (React, Next.js, TypeScript, Vitest, ESLint, Sass, package manager, etc.).
2. Change a major/minor/patch level "just to be modern".
3. Add a new major of an already-present dependency.
4. Swap a package for an alternative the task did not ask for.
5. Regenerate or "clean up" a lockfile beyond what the task requires.

A version change is legitimate **only** when:

1. the user's task explicitly requires it, or
2. the user explicitly approved the upgrade in this task, or
3. it is required to fix a specific compatibility/build failure, **and** the failure plus the chosen version are written down.

Otherwise: leave the version alone. If an upgrade seems needed, surface it as a question with the concrete failure it would fix — do not act.

## New project (greenfield)

No versions are pinned in this policy. The process:

1. Determine the stack and hard constraints (runtime, deployment target, sibling services).
2. Use the official scaffold or the project's package manager — it resolves the current stable set.
3. Choose dependencies compatible **with each other**, not merely latest.
4. After installation, re-read resolved versions from manifest + lockfile — treat those, not the intent, as the project's versions.

## Version discipline

Never upgrade on your own initiative — but **notice the drift**. After a task that changes dependencies, run `npm outdated` and report anything several majors behind as a fact (with concrete cost), not as a suggestion to upgrade. An unmentioned drift is indistinguishable from a finding never made.

A deliberately held-back version carries its reason (peer range, runtime floor, blocking bug) next to it — in an ADR or the host context's version-policy line. An undocumented pin is neglect.

Detailed rules: `rules/general/tech-versions.md`.

## Boundaries

This policy governs choices; it does not implement version resolution — the resolver (`scripts/version-resolver.js`) does, deterministically from manifest and lockfile. The policy tells the agent what to prefer; the resolver tells it what is installed.
