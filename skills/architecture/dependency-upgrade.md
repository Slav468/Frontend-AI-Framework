---
name: Dependency Upgrade
description: Upgrade dependencies in groups with peer-conflict triage — never blind latest, never force-masked resolution.
tier: core
tags:
    - dependencies
    - workflow
---

# Dependency Upgrade

Upgrading everything to `latest` in one command breaks peer resolution and
hides behind `--legacy-peer-deps`. Upgrade in groups, understand the real
constraint, record the decision.

Apply this delta on top of `skills/CONTRACT.md` whenever the task upgrades,
adds or re-resolves dependencies. Guardrails live in
`policies/dependencies/dependency-policy.md` and
`policies/dependencies/version-policy.md` — this skill is the hands-on
sequence that applies them.

## When To Use

- The task asks to upgrade dependencies (one package, a group, or "update all").
- `npm install` fails with `ERESOLVE` / peer-conflict errors.
- `npm outdated` and `package.json` disagree (caret ranges mask installed state).

## Method

1. **Survey before touching.** Run `npm outdated --depth=100` and read the
   peer-constraint chain: which package requires which range of which peer.
   Caret ranges (`^8.0.0`) mask reality — the lockfile, not the manifest,
   says what is installed.
2. **Upgrade in groups, with gates.** One concern per group (lint stack,
   framework, types), `npm run validate`-scoped checks after each group —
   never a single blind `latest` sweep across the manifest.
3. **Triage a peer conflict, don't force it.** When `ERESOLVE` hits:
    - read the conflicting peer range (e.g. `typescript-eslint` wants
      `typescript` 4.8–6.x while 7.x is installed);
    - fork: wait for a compatible release / temporarily pin the blocker /
      conscious `--legacy-peer-deps` with the cause recorded.
    - `--legacy-peer-deps` without a recorded reason is masking, not fixing.
4. **Record the decision.** Held-back version + blocker + reason go to
   `context/decisions.md` (or the host version-policy line) per
   `policies/dependencies/version-policy.md` — an undocumented pin reads as
   neglect and the next task will "fix" it.

## Checkpoints

- No blind `latest` sweep; groups are small and gated.
- Every `--legacy-peer-deps` carries a recorded cause.
- Manifest, lockfile and installed tree agree at the end.

## Done-when

- The upgrade set is installed, gates are green, peer conflicts are resolved
  or explicitly pinned-with-reason, and the decision record names the
  versions that stayed behind and why.
